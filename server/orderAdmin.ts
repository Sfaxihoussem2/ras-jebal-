import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { orderItems, orders, products, users } from "../drizzle/schema";
import { nextStatuses, type OrderStatus } from "../shared/orders";
import { getDb } from "./db";
import { fireAndForget, notifyAdmins, notifyUser, notifyUsers } from "./notify";

/** Commandes pour l'administration, avec leurs articles et le magasin de chaque produit. */
export async function listOrders(input: { status?: OrderStatus; q?: string; page: number; pageSize: number }) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [], total: 0 };
  const q = input.q && `%${input.q}%`;
  const where = and(input.status ? eq(orders.status, input.status) : undefined, q ? or(like(orders.reference, q), like(orders.customerName, q), like(orders.phone, q)) : undefined);
  const [rows, total] = await Promise.all([
    db.select().from(orders).where(where).orderBy(desc(orders.createdAt), desc(orders.id)).limit(input.pageSize).offset((input.page - 1) * input.pageSize),
    db.select({ n: count() }).from(orders).where(where),
  ]);
  const lines = rows.length ? await db.select({ line: orderItems, store: products.storeName }).from(orderItems).leftJoin(products, eq(products.id, orderItems.productId)).where(inArray(orderItems.orderId, rows.map(r => r.id))) : [];
  return { available: true as const, total: Number(total[0]?.n ?? 0), items: rows.map(o => ({ ...o, lines: lines.filter(l => l.line.orderId === o.id).map(l => ({ ...l.line, store: l.store })) })) };
}

const MESSAGE: Record<Exclude<OrderStatus, "pending">, [string, string]> = {
  confirmed: ["Commande confirmée", "est confirmée."], processing: ["Commande en préparation", "est en préparation."], shipped: ["Commande en livraison", "est en route."],
  delivered: ["Commande livrée", "est livrée. Merci !"], cancelled: ["Commande annulée", "a été annulée"],
};

/** Fait avancer une commande. L'annulation remet les articles en stock. */
export async function setOrderStatus(reference: string, status: OrderStatus, reason?: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const order = (await db.select().from(orders).where(eq(orders.reference, reference)).limit(1))[0];
  if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Commande introuvable" });
  if (status === "pending" || !nextStatuses(order.status).includes(status)) throw new TRPCError({ code: "CONFLICT", message: "Ce changement n'est plus possible : la commande a déjà avancé." });
  await db.transaction(async tx => {
    // Condition sur l'état lu : deux annulations simultanées ne remettent pas le stock deux fois.
    const [updated] = await tx.update(orders).set({ status }).where(and(eq(orders.id, order.id), eq(orders.status, order.status)));
    if (!updated.affectedRows) throw new TRPCError({ code: "CONFLICT", message: "Cette commande vient d'être modifiée. Rechargez la page." });
    if (status !== "cancelled") return;
    for (const line of await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id))) await tx.update(products).set({ stock: sql`${products.stock} + ${line.quantity}` }).where(eq(products.id, line.productId));
  });
  const [title, text] = MESSAGE[status];
  fireAndForget(notifyUser(order.userId, { title, body: `Votre commande ${reference} ${text}${status === "cancelled" ? (reason ? ` : ${reason}` : ".") : ""}`, url: `/commandes/${reference}`, kind: "order" }, { email: true }), "customer: order status");
  return { ok: true };
}

/** Prévient les super administrateurs qu'une commande vient d'arriver. */
export async function announceOrder(reference: string) {
  const db = await getDb();
  if (!db) return;
  const [order] = await db.select().from(orders).where(eq(orders.reference, reference)).limit(1);
  if (!order) return;
  const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
  const notice = { title: "Nouvelle commande", body: `${order.customerName} · ${Number(order.total)} DT · ${reference}`, url: "/admin/commandes", kind: "order" };
  await Promise.all([notifyUsers(admins.map(a => a.id), notice, { email: true }), notifyAdmins(notice.title, notice.body)]);
}
