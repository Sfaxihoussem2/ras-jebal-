import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { and, asc, count, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { businesses, businessOwners, businessServiceConfig, deliveryAddresses, deliveryCouriers, deliveryItems, deliveryLines, deliveryOrders, deliveryParts, deliveryStores, users } from "../drizzle/schema";
import { DELIVERY_CENTER, DELIVERY_RULES, deliveryFee, distanceKm, inZone, isOpenAt, resolveChoices, round3, type DeliveryStatus, type OptionChoice, type OptionGroup, type PartStatus, type PlaceKind, type StoreKind, type Vehicle, type WeekHours } from "../shared/delivery";
import { formatMinutes, tunisNow, weekdayOf } from "./booking";
import { affected, getDb } from "./db";
import { fireAndForget, notifyUser, notifyUsers } from "./notify";

/* Livraison : le client commande chez un ou plusieurs établissements, chacun prépare sa part, un livreur collecte tout et encaisse en espèces. */

type User = { id: number; role: string };
type Store = typeof deliveryStores.$inferSelect;
const fail = (code: "NOT_FOUND" | "CONFLICT" | "FORBIDDEN" | "BAD_REQUEST", message: string): never => { throw new TRPCError({ code, message }); };
const need = async () => (await getDb()) ?? (() => { throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" }); })();
const json = <T,>(value: string, fallback: T): T => { try { return JSON.parse(value) as T; } catch { return fallback; } };
const pointOf = (r: { latitude: string | null; longitude: string | null }) => (r.latitude && r.longitude ? { lat: Number(r.latitude), lng: Number(r.longitude) } : null);
const coords = (p: { lat: number; lng: number }) => ({ latitude: p.lat.toFixed(7), longitude: p.lng.toFixed(7) });
const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) || "etablissement";

const openNow = (store: Store) => { const n = tunisNow(); return store.status === "approved" && store.accepting === 1 && isOpenAt(json<WeekHours>(store.hours, []), weekdayOf(n.date), formatMinutes(n.minutes)); };
const publicStore = (s: Store) => ({ id: s.id, slug: s.slug, name: s.name, kind: s.kind, tagline: s.tagline, cover: s.cover, phone: s.phone, address: s.address, point: pointOf(s), prepMin: s.prepMin, prepMax: s.prepMax, hours: json<WeekHours>(s.hours, []), open: openNow(s) });
const publicItem = (i: typeof deliveryItems.$inferSelect) => ({ ...i, price: Number(i.price), ingredients: json<string[]>(i.ingredients, []) });

/* --------------------------------- Vitrine --------------------------------- */
export async function listStores() {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] };
  const stores = await db.select().from(deliveryStores).where(eq(deliveryStores.status, "approved")).orderBy(asc(deliveryStores.id));
  const sections = stores.length ? await db.selectDistinct({ storeId: deliveryItems.storeId, section: deliveryItems.section }).from(deliveryItems).where(eq(deliveryItems.available, 1)) : [];
  const businessIds = stores.flatMap(s => s.businessId ? [s.businessId] : []);
  const profiles = businessIds.length ? await db.select({ id: businesses.id, slug: businesses.slug }).from(businesses).where(inArray(businesses.id, businessIds)) : [];
  return { available: true as const, items: stores.map(s => ({ ...publicStore(s), businessSlug: profiles.find(b => b.id === s.businessId)?.slug ?? null, sections: sections.filter(x => x.storeId === s.id).map(x => x.section) })) };
}

export async function getStore(slug: string) {
  const db = await getDb();
  const store = db && (await db.select().from(deliveryStores).where(and(eq(deliveryStores.slug, slug), eq(deliveryStores.status, "approved"))).limit(1))[0];
  if (!db || !store) return null;
  const items = await db.select().from(deliveryItems).where(eq(deliveryItems.storeId, store.id)).orderBy(asc(deliveryItems.position), asc(deliveryItems.id));
  return { ...publicStore(store), options: json<OptionGroup[]>(store.options, []), items: items.map(publicItem) };
}

/* --------------------------------- Adresses --------------------------------- */
export type AddressInput = { kind: PlaceKind; address: string; details?: string; lat: number; lng: number };
export async function myAddresses(userId: number) {
  const db = await getDb();
  return db ? (await db.select().from(deliveryAddresses).where(eq(deliveryAddresses.userId, userId)).orderBy(desc(deliveryAddresses.id)).limit(10)).map(a => ({ id: a.id, kind: a.kind, address: a.address, details: a.details ?? "", lat: Number(a.latitude), lng: Number(a.longitude) })) : [];
}
export async function saveAddress(userId: number, a: AddressInput) {
  const db = await need();
  const mine = await db.select({ id: deliveryAddresses.id }).from(deliveryAddresses).where(eq(deliveryAddresses.userId, userId)).orderBy(asc(deliveryAddresses.id));
  if (mine.length >= 10) await db.delete(deliveryAddresses).where(eq(deliveryAddresses.id, mine[0].id));
  const [r] = await db.insert(deliveryAddresses).values({ userId, kind: a.kind, address: a.address, details: a.details || null, ...coords(a) });
  return { id: r.insertId };
}
export async function deleteAddress(userId: number, id: number) {
  await (await need()).delete(deliveryAddresses).where(and(eq(deliveryAddresses.id, id), eq(deliveryAddresses.userId, userId)));
  return { ok: true };
}

/* --------------------------------- Commande --------------------------------- */
export type LineInput = { itemId: number; quantity: number; extras: string[]; removed: string[]; note?: string };
export type OrderInput = { customerName: string; phone: string; address: string; addressDetails?: string; lat: number; lng: number; expectedTotal: number; lines: LineInput[] };

/** Tous les prix sont recalculés ici : le panier du navigateur n'est qu'une demande. */
export async function placeOrder(user: User, input: OrderInput) {
  const db = await need();
  if (!inZone(input)) fail("BAD_REQUEST", "Cette adresse est hors de la zone de livraison.");
  const items = await db.select().from(deliveryItems).where(inArray(deliveryItems.id, input.lines.map(l => l.itemId)));
  const stores = items.length ? await db.select().from(deliveryStores).where(inArray(deliveryStores.id, items.map(i => i.storeId))) : [];
  const linkedBusinessIds = stores.flatMap(s => s.businessId ? [s.businessId] : []);
  const serviceConfigs = linkedBusinessIds.length ? await db.select().from(businessServiceConfig).where(inArray(businessServiceConfig.businessId, linkedBusinessIds)) : [];
  for (const s of stores) {
    const config = s.businessId ? serviceConfigs.find(c => c.businessId === s.businessId) : undefined;
    if (s.businessId && config && !config.delivery) fail("BAD_REQUEST", `La livraison n'est pas activée pour « ${s.name} ».`);
  }
  if (stores.length > DELIVERY_RULES.maxStores) fail("BAD_REQUEST", `Une commande peut réunir ${DELIVERY_RULES.maxStores} établissements au maximum.`);
  for (const s of stores) if (!openNow(s)) fail("CONFLICT", `« ${s.name} » ne prend pas de commandes pour le moment.`);
  const lines = input.lines.map(l => {
    const item = items.find(i => i.id === l.itemId); const store = stores.find(s => s.id === item?.storeId);
    if (!item || !store || !item.available) return fail("CONFLICT", `« ${item?.name ?? "Un article"} » n'est plus disponible. Retirez-le du panier.`);
    let extras: OptionChoice[];
    try { extras = resolveChoices(json<OptionGroup[]>(store.options, []), item.section, l.extras); } catch (e) { return fail("BAD_REQUEST", `${item.name} : ${(e as Error).message}`); }
    const unit = round3(Number(item.price) + extras.reduce((sum, x) => sum + x.price, 0));
    return { storeId: store.id, total: round3(unit * l.quantity), row: { itemId: item.id, name: item.name, image: item.image, quantity: l.quantity, unitPrice: unit.toFixed(3), extras: JSON.stringify(extras), removed: JSON.stringify(json<string[]>(item.ingredients, []).filter(x => l.removed.includes(x))), note: l.note || null } };
  });
  const subtotal = round3(lines.reduce((sum, l) => sum + l.total, 0));
  const fee = deliveryFee(input, stores.map(pointOf));
  const total = round3(subtotal + fee);
  if (Math.abs(total - input.expectedTotal) > 0.0005) fail("CONFLICT", "Un prix a changé depuis l'ajout au panier. Vérifiez le nouveau total avant de confirmer.");
  const reference = `LV-${randomUUID().slice(0, 8).toUpperCase()}`;
  await db.transaction(async tx => {
    // Verrou sur le compte : deux envois simultanés ne dépassent pas la limite.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for("update");
    const [active] = await tx.select({ n: count() }).from(deliveryOrders).where(and(eq(deliveryOrders.userId, user.id), inArray(deliveryOrders.status, ["placed", "assigned", "delivering"])));
    if (Number(active.n) >= DELIVERY_RULES.maxActiveOrders) fail("CONFLICT", "Vous avez déjà plusieurs commandes en cours. Attendez une livraison avant d'en passer une autre.");
    const [order] = await tx.insert(deliveryOrders).values({ reference, userId: user.id, customerName: input.customerName, phone: input.phone, address: input.address, addressDetails: input.addressDetails || null, ...coords(input), subtotal: subtotal.toFixed(3), deliveryFee: fee.toFixed(3), total: total.toFixed(3), createdAt: new Date() /* pas l'heure locale de la base */ });
    for (const s of stores) {
      const mine = lines.filter(l => l.storeId === s.id);
      const [part] = await tx.insert(deliveryParts).values({ orderId: order.insertId, storeId: s.id, subtotal: round3(mine.reduce((sum, l) => sum + l.total, 0)).toFixed(3) });
      await tx.insert(deliveryLines).values(mine.map(l => ({ partId: part.insertId, ...l.row })));
    }
  });
  fireAndForget(announce(reference, stores), "delivery: new order");
  return { reference };
}

async function managersOf(stores: Store[]) {
  const db = await need(); const ids = stores.flatMap(s => (s.businessId ? [s.businessId] : []));
  const links = ids.length ? await db.select().from(businessOwners).where(inArray(businessOwners.businessId, ids)) : [];
  return (s: Store) => [...links.filter(l => l.businessId === s.businessId).map(l => l.userId), ...(s.ownerId ? [s.ownerId] : [])];
}
async function announce(reference: string, stores: Store[]) {
  const db = await need(); const managers = await managersOf(stores);
  const couriers = await db.select({ userId: deliveryCouriers.userId }).from(deliveryCouriers).where(and(eq(deliveryCouriers.status, "approved"), eq(deliveryCouriers.online, 1)));
  const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
  await Promise.all([
    ...stores.map(s => notifyUsers(managers(s), { title: "Nouvelle commande à préparer", body: `${s.name} · ${reference}`, url: "/livraison/etablissement", kind: "delivery" })),
    notifyUsers(couriers.map(c => c.userId), { title: "Nouvelle livraison disponible", body: `${stores.map(s => s.name).join(" + ")} · ${reference}`, url: "/livraison/livreur", kind: "delivery" }),
    notifyUsers(admins.map(a => a.id), { title: "Nouvelle livraison", body: `${stores.map(s => s.name).join(" + ")} · ${reference}`, url: "/admin/livraison", kind: "delivery" }),
  ]);
}
const tellCustomer = (order: { userId: number; reference: string }, title: string, body: string) => fireAndForget(notifyUser(order.userId, { title, body, url: `/livraison/suivi/${order.reference}`, kind: "delivery" }), "delivery: customer");

/** Détail complet des commandes : parts, articles, livreur. */
async function hydrate(orders: (typeof deliveryOrders.$inferSelect)[]) {
  if (!orders.length) return [];
  const db = await need();
  const parts = await db.select({ part: deliveryParts, store: deliveryStores }).from(deliveryParts).innerJoin(deliveryStores, eq(deliveryStores.id, deliveryParts.storeId)).where(inArray(deliveryParts.orderId, orders.map(o => o.id))).orderBy(asc(deliveryParts.id));
  const lines = parts.length ? await db.select().from(deliveryLines).where(inArray(deliveryLines.partId, parts.map(p => p.part.id))) : [];
  const courierIds = orders.flatMap(o => (o.courierId ? [o.courierId] : []));
  const couriers = courierIds.length ? await db.select().from(deliveryCouriers).where(inArray(deliveryCouriers.id, courierIds)) : [];
  return orders.map(o => {
    const c = couriers.find(x => x.id === o.courierId); const live = o.status === "assigned" || o.status === "delivering";
    return {
      id: o.id, reference: o.reference, status: o.status, customerName: o.customerName, phone: o.phone, address: o.address, addressDetails: o.addressDetails, lat: Number(o.latitude), lng: Number(o.longitude),
      subtotal: Number(o.subtotal), deliveryFee: Number(o.deliveryFee), total: Number(o.total), cancelReason: o.cancelReason, rating: o.rating, createdAt: o.createdAt, assignedAt: o.assignedAt, deliveredAt: o.deliveredAt,
      courier: c ? { id: c.id, name: c.name, phone: c.phone, vehicle: c.vehicle, plate: c.plate, point: live ? pointOf(c) : null, seenAt: live ? c.locationUpdatedAt : null } : null,
      parts: parts.filter(p => p.part.orderId === o.id).map(({ part, store }) => ({ id: part.id, storeId: store.id, storeName: store.name, storeSlug: store.slug, kind: store.kind, storePhone: store.phone, storeAddress: store.address, point: pointOf(store), prepMax: store.prepMax, status: part.status, subtotal: Number(part.subtotal), lines: lines.filter(l => l.partId === part.id).map(l => ({ id: l.id, name: l.name, image: l.image, quantity: l.quantity, unitPrice: Number(l.unitPrice), extras: json<OptionChoice[]>(l.extras, []).map(x => x.name), removed: json<string[]>(l.removed, []), note: l.note })) })),
    };
  });
}
export type DeliveryOrder = Awaited<ReturnType<typeof hydrate>>[number];

export async function myOrders(userId: number) {
  const db = await need();
  return hydrate(await db.select().from(deliveryOrders).where(eq(deliveryOrders.userId, userId)).orderBy(desc(deliveryOrders.id)).limit(30));
}
export async function trackOrder(userId: number, reference: string) {
  const db = await need();
  return (await hydrate(await db.select().from(deliveryOrders).where(and(eq(deliveryOrders.reference, reference), eq(deliveryOrders.userId, userId))).limit(1)))[0] ?? null;
}
async function orderBy(reference: string) {
  return (await (await need()).select().from(deliveryOrders).where(eq(deliveryOrders.reference, reference)).limit(1))[0] ?? fail("NOT_FOUND", "Commande introuvable");
}

async function cancel(order: typeof deliveryOrders.$inferSelect, reason: string, from: DeliveryStatus[]) {
  const db = await need();
  const r = await db.update(deliveryOrders).set({ status: "cancelled", cancelReason: reason }).where(and(eq(deliveryOrders.id, order.id), inArray(deliveryOrders.status, from)));
  if (!affected(r)) fail("CONFLICT", "Cette commande a déjà avancé et ne peut plus être annulée ici.");
  const stores = (await db.select({ store: deliveryStores }).from(deliveryParts).innerJoin(deliveryStores, eq(deliveryStores.id, deliveryParts.storeId)).where(and(eq(deliveryParts.orderId, order.id), ne(deliveryParts.status, "rejected")))).map(x => x.store);
  const managers = await managersOf(stores);
  const courier = order.courierId ? (await db.select().from(deliveryCouriers).where(eq(deliveryCouriers.id, order.courierId)).limit(1))[0] : undefined;
  fireAndForget(notifyUsers([...stores.flatMap(managers), ...(courier ? [courier.userId] : [])], { title: "Commande annulée", body: `${order.reference} : ${reason}`, url: "/compte/notifications", kind: "delivery" }), "delivery: cancelled");
}
/** Le client peut annuler tant que rien n'est commencé. */
export async function cancelMine(userId: number, reference: string) {
  const db = await need(); const order = await orderBy(reference);
  if (order.userId !== userId) fail("NOT_FOUND", "Commande introuvable");
  const started = await db.select({ id: deliveryParts.id }).from(deliveryParts).where(and(eq(deliveryParts.orderId, order.id), inArray(deliveryParts.status, ["accepted", "ready", "collected"]))).limit(1);
  if (started.length) fail("CONFLICT", "La préparation a commencé. Appelez l'établissement pour annuler.");
  await cancel(order, "Annulée par le client", ["placed", "assigned"]);
  return { ok: true };
}
export async function rateOrder(userId: number, reference: string, rating: number) {
  const r = await (await need()).update(deliveryOrders).set({ rating }).where(and(eq(deliveryOrders.reference, reference), eq(deliveryOrders.userId, userId), eq(deliveryOrders.status, "delivered"), isNull(deliveryOrders.rating)));
  if (!affected(r)) fail("CONFLICT", "Cette commande a déjà été notée ou n'est pas encore livrée.");
  return { ok: true };
}

/* ---------------------------------- Livreur ---------------------------------- */
export async function myCourier(userId: number) {
  const db = await getDb();
  return (db && (await db.select().from(deliveryCouriers).where(eq(deliveryCouriers.userId, userId)).limit(1))[0]) || null;
}
export async function applyCourier(userId: number, input: { name: string; phone: string; vehicle: Vehicle; plate?: string }) {
  const db = await need();
  if (await myCourier(userId)) fail("CONFLICT", "Votre dossier de livreur existe déjà.");
  await db.insert(deliveryCouriers).values({ userId, ...input, plate: input.plate || null });
  fireAndForget(tellAdmins("Nouveau livreur à valider", `${input.name} · ${input.phone}`), "delivery: courier");
  return { ok: true };
}
async function tellAdmins(title: string, body: string) {
  const admins = await (await need()).select({ id: users.id }).from(users).where(eq(users.role, "admin"));
  await notifyUsers(admins.map(a => a.id), { title, body, url: "/admin/livraison", kind: "delivery" });
}
const approvedCourier = async (userId: number) => { const c = await myCourier(userId); return c?.status === "approved" ? c : fail("FORBIDDEN", "Votre compte livreur n'est pas validé."); };

export async function setCourierState(userId: number, input: { online: boolean; lat?: number; lng?: number }) {
  const c = await approvedCourier(userId); const here = input.lat !== undefined && input.lng !== undefined ? { ...coords({ lat: input.lat, lng: input.lng }), locationUpdatedAt: new Date() } : {};
  await (await need()).update(deliveryCouriers).set({ online: input.online ? 1 : 0, ...here }).where(eq(deliveryCouriers.id, c.id));
  return { ok: true };
}
/** Avant d'accepter, le livreur ne voit ni le nom, ni le téléphone, ni l'adresse exacte du client. */
export async function courierBoard(userId: number) {
  const db = await need(); const c = await approvedCourier(userId);
  const [open, mine, done] = await Promise.all([
    c.online ? db.select().from(deliveryOrders).where(eq(deliveryOrders.status, "placed")).orderBy(asc(deliveryOrders.id)).limit(20).then(hydrate) : [],
    db.select().from(deliveryOrders).where(and(eq(deliveryOrders.courierId, c.id), inArray(deliveryOrders.status, ["assigned", "delivering"]))).orderBy(asc(deliveryOrders.id)).then(hydrate),
    db.select().from(deliveryOrders).where(and(eq(deliveryOrders.courierId, c.id), eq(deliveryOrders.status, "delivered"))).orderBy(desc(deliveryOrders.deliveredAt)).limit(100),
  ]);
  const today = tunisNow().date; const earned = done.filter(o => o.deliveredAt && tunisNow(o.deliveredAt).date === today);
  return {
    online: c.online === 1, mine,
    open: open.map(o => ({ reference: o.reference, createdAt: o.createdAt, total: o.total, deliveryFee: o.deliveryFee, distanceKm: Number(Math.max(...o.parts.map(p => distanceKm(o, p.point ?? DELIVERY_CENTER))).toFixed(1)), stores: o.parts.filter(p => p.status !== "rejected").map(p => ({ name: p.storeName, address: p.storeAddress, status: p.status, items: p.lines.reduce((n, l) => n + l.quantity, 0) })) })),
    today: { count: earned.length, fees: round3(earned.reduce((s, o) => s + Number(o.deliveryFee), 0)), cash: round3(earned.reduce((s, o) => s + Number(o.total), 0)) },
    history: done.slice(0, 15).map(o => ({ reference: o.reference, total: Number(o.total), deliveryFee: Number(o.deliveryFee), deliveredAt: o.deliveredAt })),
  };
}
export async function acceptDelivery(userId: number, reference: string) {
  const db = await need(); const c = await approvedCourier(userId); const order = await orderBy(reference);
  // L'état est vérifié dans la mise à jour : si deux livreurs acceptent, un seul l'obtient.
  const r = await db.update(deliveryOrders).set({ status: "assigned", courierId: c.id, assignedAt: new Date() }).where(and(eq(deliveryOrders.id, order.id), eq(deliveryOrders.status, "placed"), isNull(deliveryOrders.courierId)));
  if (!affected(r)) fail("CONFLICT", "Un autre livreur a déjà pris cette commande, ou elle a été annulée.");
  tellCustomer(order, "Livreur trouvé", `${c.name} s'occupe de votre commande.`);
  return { ok: true };
}
export async function releaseDelivery(userId: number, reference: string) {
  const db = await need(); const c = await approvedCourier(userId); const order = await orderBy(reference);
  if ((await db.select({ id: deliveryParts.id }).from(deliveryParts).where(and(eq(deliveryParts.orderId, order.id), eq(deliveryParts.status, "collected"))).limit(1)).length) fail("CONFLICT", "Vous avez déjà récupéré une partie de la commande. Contactez l'administration.");
  const r = await db.update(deliveryOrders).set({ status: "placed", courierId: null, assignedAt: null }).where(and(eq(deliveryOrders.id, order.id), eq(deliveryOrders.courierId, c.id), eq(deliveryOrders.status, "assigned")));
  if (!affected(r)) fail("CONFLICT", "Cette livraison ne peut plus être rendue.");
  tellCustomer(order, "Nouveau livreur recherché", "Le livreur s'est désisté. Nous en cherchons un autre.");
  return { ok: true };
}
/** Quand toutes les parts sont récupérées, la commande part chez le client. */
async function startIfCollected(order: typeof deliveryOrders.$inferSelect) {
  const db = await need();
  const left = await db.select({ status: deliveryParts.status }).from(deliveryParts).where(eq(deliveryParts.orderId, order.id));
  if (!left.some(p => p.status === "collected") || left.some(p => p.status !== "collected" && p.status !== "rejected")) return;
  const r = await db.update(deliveryOrders).set({ status: "delivering" }).where(and(eq(deliveryOrders.id, order.id), eq(deliveryOrders.status, "assigned")));
  if (affected(r)) tellCustomer(order, "Commande en route", `Préparez ${Number((await orderBy(order.reference)).total).toFixed(3).replace(".", ",")} DT en espèces.`);
}
export async function collectPart(userId: number, partId: number) {
  const db = await need(); const c = await approvedCourier(userId);
  const row = (await db.select({ part: deliveryParts, order: deliveryOrders }).from(deliveryParts).innerJoin(deliveryOrders, eq(deliveryOrders.id, deliveryParts.orderId)).where(eq(deliveryParts.id, partId)).limit(1))[0];
  if (!row || row.order.courierId !== c.id || row.order.status !== "assigned") return fail("NOT_FOUND", "Livraison introuvable");
  const r = await db.update(deliveryParts).set({ status: "collected" }).where(and(eq(deliveryParts.id, partId), eq(deliveryParts.status, "ready")));
  if (!affected(r)) fail("CONFLICT", "L'établissement n'a pas encore indiqué que c'est prêt.");
  await startIfCollected(row.order);
  return { ok: true };
}
export async function completeDelivery(userId: number, reference: string) {
  const db = await need(); const c = await approvedCourier(userId); const order = await orderBy(reference);
  const r = await db.update(deliveryOrders).set({ status: "delivered", deliveredAt: new Date() }).where(and(eq(deliveryOrders.id, order.id), eq(deliveryOrders.courierId, c.id), eq(deliveryOrders.status, "delivering")));
  if (!affected(r)) fail("CONFLICT", "Récupérez d'abord toutes les commandes auprès des établissements.");
  tellCustomer(order, "Commande livrée", "Bon appétit ! Donnez votre avis sur la livraison.");
  return { ok: true };
}

/* ------------------------------- Établissement ------------------------------- */
export async function myStores(user: User) {
  const db = await getDb(); if (!db) return [];
  const owned = user.role === "admin" ? undefined : or(eq(deliveryStores.ownerId, user.id), sql`${deliveryStores.businessId} in (select ${businessOwners.businessId} from ${businessOwners} where ${businessOwners.userId} = ${user.id})`);
  return (await db.select().from(deliveryStores).where(owned).orderBy(asc(deliveryStores.id))).map(s => ({ ...publicStore(s), status: s.status, accepting: s.accepting === 1, options: json<OptionGroup[]>(s.options, []) }));
}
async function managed(user: User, storeId: number) { return (await myStores(user)).find(s => s.id === storeId) ?? fail("FORBIDDEN", "Cet établissement n'est pas rattaché à votre compte."); }

export type StoreInput = { name: string; kind: StoreKind; tagline?: string; phone: string; address: string; lat?: number; lng?: number };
const EVERY_DAY = JSON.stringify(Array.from({ length: 7 }, () => ["11:00", "22:00"]));
export async function applyStore(userId: number, input: StoreInput) {
  const db = await need(); const { lat, lng, ...data } = input;
  const [pending] = await db.select({ n: count() }).from(deliveryStores).where(and(eq(deliveryStores.ownerId, userId), eq(deliveryStores.status, "pending")));
  if (Number(pending.n) >= 3) fail("CONFLICT", "Vous avez déjà des demandes en attente.");
  await db.insert(deliveryStores).values({ ...data, tagline: data.tagline || null, slug: `${slugify(input.name)}-${randomUUID().slice(0, 4)}`, ownerId: userId, hours: EVERY_DAY, options: "[]", ...(lat !== undefined && lng !== undefined ? coords({ lat, lng }) : {}) });
  fireAndForget(tellAdmins("Nouvel établissement à valider", `${input.name} · ${input.phone}`), "delivery: store");
  return { ok: true };
}
export async function storeBoard(user: User, storeId: number) {
  await managed(user, storeId); const db = await need(); const today = tunisNow().date;
  const rows = await db.select({ order: deliveryOrders }).from(deliveryParts).innerJoin(deliveryOrders, eq(deliveryOrders.id, deliveryParts.orderId)).where(eq(deliveryParts.storeId, storeId)).orderBy(desc(deliveryOrders.id)).limit(80);
  // L'établissement ne voit que sa part, et pas l'adresse du client.
  const orders = (await hydrate(rows.map(r => r.order))).map(o => { const part = o.parts.find(p => p.storeId === storeId)!; return { reference: o.reference, status: o.status, customer: o.customerName.split(" ")[0], createdAt: o.createdAt, courier: o.courier && { name: o.courier.name, phone: o.courier.phone }, others: o.parts.filter(p => p.storeId !== storeId).map(p => p.storeName), part }; });
  const active = orders.filter(o => o.status !== "delivered" && o.status !== "cancelled" && o.part.status !== "collected" && o.part.status !== "rejected");
  const day = orders.filter(o => o.status === "delivered" && tunisNow(o.createdAt).date === today && o.part.status === "collected");
  return { active, past: orders.filter(o => !active.includes(o)).slice(0, 20), today: { count: day.length, sales: round3(day.reduce((s, o) => s + o.part.subtotal, 0)) } };
}

const NEXT: Partial<Record<PartStatus, PartStatus[]>> = { new: ["accepted", "rejected"], accepted: ["ready", "rejected"] };
export async function setPart(user: User, partId: number, status: "accepted" | "ready" | "rejected", reason?: string) {
  const db = await need();
  const row = (await db.select({ part: deliveryParts, order: deliveryOrders }).from(deliveryParts).innerJoin(deliveryOrders, eq(deliveryOrders.id, deliveryParts.orderId)).where(eq(deliveryParts.id, partId)).limit(1))[0] ?? fail("NOT_FOUND", "Commande introuvable");
  const store = await managed(user, row.part.storeId);
  if (row.order.status === "cancelled" || row.order.status === "delivered" || !NEXT[row.part.status]?.includes(status)) fail("CONFLICT", "Cette commande a déjà avancé. Rechargez la page.");
  const allRejected = await db.transaction(async tx => {
    // Verrou sur la commande : deux refus simultanés recalculent le total l'un après l'autre.
    await tx.select({ id: deliveryOrders.id }).from(deliveryOrders).where(eq(deliveryOrders.id, row.order.id)).for("update");
    const r = await tx.update(deliveryParts).set({ status }).where(and(eq(deliveryParts.id, partId), eq(deliveryParts.status, row.part.status)));
    if (!affected(r)) fail("CONFLICT", "Cette commande a déjà avancé. Rechargez la page.");
    if (status !== "rejected") return false;
    const kept = await tx.select({ subtotal: deliveryParts.subtotal, store: deliveryStores }).from(deliveryParts).innerJoin(deliveryStores, eq(deliveryStores.id, deliveryParts.storeId)).where(and(eq(deliveryParts.orderId, row.order.id), ne(deliveryParts.status, "rejected")));
    if (!kept.length) return true;
    const subtotal = round3(kept.reduce((s, k) => s + Number(k.subtotal), 0)); const fee = Math.min(Number(row.order.deliveryFee), deliveryFee({ lat: Number(row.order.latitude), lng: Number(row.order.longitude) }, kept.map(k => pointOf(k.store))));
    await tx.update(deliveryOrders).set({ subtotal: subtotal.toFixed(3), deliveryFee: fee.toFixed(3), total: round3(subtotal + fee).toFixed(3) }).where(eq(deliveryOrders.id, row.order.id));
    return false;
  });
  if (status === "rejected") {
    const why = reason ? ` : ${reason}` : ".";
    if (allRejected) await cancel(await orderBy(row.order.reference), `Refusée par ${store.name}${why}`.slice(0, 300), ["placed", "assigned"]); else await startIfCollected(row.order);
    tellCustomer(row.order, allRejected ? "Commande annulée" : "Une partie de la commande est refusée", `${store.name} ne peut pas la préparer${why}${allRejected ? "" : " Le total a été réduit."}`);
  } else tellCustomer(row.order, status === "accepted" ? "Préparation commencée" : "Commande prête", `${store.name} · ${row.order.reference}`);
  if (status === "ready" && row.order.courierId) {
    const c = (await db.select().from(deliveryCouriers).where(eq(deliveryCouriers.id, row.order.courierId)).limit(1))[0];
    if (c) fireAndForget(notifyUser(c.userId, { title: "Commande prête à récupérer", body: `${store.name} · ${row.order.reference}`, url: "/livraison/livreur", kind: "delivery" }), "delivery: ready");
  }
  return { ok: true };
}

export async function storeItems(user: User, storeId: number) {
  await managed(user, storeId);
  return (await (await need()).select().from(deliveryItems).where(eq(deliveryItems.storeId, storeId)).orderBy(asc(deliveryItems.position), asc(deliveryItems.id))).map(publicItem);
}
export type ItemInput = { id?: number; section: string; name: string; ingredients: string[]; price: number; image?: string; popular: boolean; available: boolean };
export async function saveItem(user: User, storeId: number, input: ItemInput) {
  await managed(user, storeId); const db = await need(); const { id, ...data } = input;
  const values = { ...data, ingredients: JSON.stringify(data.ingredients), price: data.price.toFixed(3), image: data.image || null, popular: data.popular ? 1 : 0, available: data.available ? 1 : 0 };
  if (!id) { const [last] = await db.select({ p: sql<number>`coalesce(max(${deliveryItems.position}), 0)` }).from(deliveryItems).where(eq(deliveryItems.storeId, storeId)); await db.insert(deliveryItems).values({ ...values, storeId, position: Number(last.p) + 1 }); return { ok: true }; }
  const old = (await db.select().from(deliveryItems).where(and(eq(deliveryItems.id, id), eq(deliveryItems.storeId, storeId))).limit(1))[0] ?? fail("NOT_FOUND", "Article introuvable");
  await db.update(deliveryItems).set({ ...values, imageCredit: old.image === values.image ? old.imageCredit : null }).where(eq(deliveryItems.id, id));
  return { ok: true };
}
export async function deleteItem(user: User, storeId: number, id: number) {
  await managed(user, storeId);
  await (await need()).delete(deliveryItems).where(and(eq(deliveryItems.id, id), eq(deliveryItems.storeId, storeId)));
  return { ok: true };
}
export async function saveStore(user: User, storeId: number, input: { accepting?: boolean; phone?: string; address?: string; tagline?: string; prepMin?: number; prepMax?: number; hours?: WeekHours; options?: OptionGroup[]; lat?: number; lng?: number }) {
  const store = await managed(user, storeId); const { accepting, hours, options, lat, lng, ...plain } = input;
  if ((plain.prepMax ?? store.prepMax) < (plain.prepMin ?? store.prepMin)) fail("BAD_REQUEST", "Le délai maximum doit dépasser le délai minimum.");
  const patch = { ...plain, ...(accepting === undefined ? {} : { accepting: accepting ? 1 : 0 }), ...(hours ? { hours: JSON.stringify(hours) } : {}), ...(options ? { options: JSON.stringify(options) } : {}), ...(lat !== undefined && lng !== undefined ? coords({ lat, lng }) : {}) };
  if (Object.keys(patch).length) await (await need()).update(deliveryStores).set(patch).where(eq(deliveryStores.id, storeId));
  return { ok: true };
}

/* ------------------------------- Administration ------------------------------- */
export async function adminBoard(status?: DeliveryStatus) {
  const db = await need(); const today = tunisNow().date;
  const [orders, couriers, stores, recent] = await Promise.all([
    db.select().from(deliveryOrders).where(status ? eq(deliveryOrders.status, status) : undefined).orderBy(desc(deliveryOrders.id)).limit(60).then(hydrate),
    db.select({ courier: deliveryCouriers, email: users.email }).from(deliveryCouriers).leftJoin(users, eq(users.id, deliveryCouriers.userId)).orderBy(desc(deliveryCouriers.id)),
    db.select().from(deliveryStores).orderBy(asc(deliveryStores.id)),
    db.select().from(deliveryOrders).where(sql`${deliveryOrders.createdAt} >= now() - interval 2 day`),
  ]);
  const day = recent.filter(o => tunisNow(o.createdAt).date === today); const paid = day.filter(o => o.status === "delivered");
  return {
    orders, couriers: couriers.map(({ courier: c, email }) => ({ id: c.id, name: c.name, phone: c.phone, vehicle: c.vehicle, plate: c.plate, status: c.status, online: c.online === 1, point: c.online ? pointOf(c) : null, seenAt: c.locationUpdatedAt, email })),
    stores: stores.map(s => ({ ...publicStore(s), status: s.status, accepting: s.accepting === 1 })),
    today: { orders: day.length, active: day.filter(o => ["placed", "assigned", "delivering"].includes(o.status)).length, delivered: paid.length, sales: round3(paid.reduce((s, o) => s + Number(o.total), 0)), fees: round3(paid.reduce((s, o) => s + Number(o.deliveryFee), 0)) },
  };
}
export async function adminSetCourier(id: number, status: "approved" | "suspended") {
  const db = await need(); const c = (await db.select().from(deliveryCouriers).where(eq(deliveryCouriers.id, id)).limit(1))[0] ?? fail("NOT_FOUND", "Livreur introuvable");
  await db.update(deliveryCouriers).set({ status, ...(status === "suspended" ? { online: 0 } : {}) }).where(eq(deliveryCouriers.id, id));
  fireAndForget(notifyUser(c.userId, status === "approved" ? { title: "Compte livreur validé", body: "Passez en ligne pour recevoir des livraisons.", url: "/livraison/livreur", kind: "delivery" } : { title: "Compte livreur suspendu", body: "Contactez l'administration.", url: "/contact", kind: "delivery" }), "delivery: courier status");
  return { ok: true };
}
export async function adminSetStore(id: number, status: "approved" | "suspended") {
  const db = await need(); const s = (await db.select().from(deliveryStores).where(eq(deliveryStores.id, id)).limit(1))[0] ?? fail("NOT_FOUND", "Établissement introuvable");
  await db.update(deliveryStores).set({ status }).where(eq(deliveryStores.id, id));
  if (s.ownerId) fireAndForget(notifyUser(s.ownerId, status === "approved" ? { title: "Établissement validé", body: `${s.name} est en ligne.`, url: "/livraison/etablissement", kind: "delivery" } : { title: "Établissement suspendu", body: `${s.name} n'est plus visible.`, url: "/contact", kind: "delivery" }), "delivery: store status");
  return { ok: true };
}
export async function adminAssign(reference: string, courierId: number) {
  const db = await need(); const order = await orderBy(reference); const c = (await db.select().from(deliveryCouriers).where(and(eq(deliveryCouriers.id, courierId), eq(deliveryCouriers.status, "approved"))).limit(1))[0] ?? fail("NOT_FOUND", "Livreur introuvable");
  const r = await db.update(deliveryOrders).set({ courierId, assignedAt: new Date(), status: order.status === "placed" ? "assigned" : order.status }).where(and(eq(deliveryOrders.id, order.id), eq(deliveryOrders.status, order.status), inArray(deliveryOrders.status, ["placed", "assigned", "delivering"])));
  if (!affected(r)) fail("CONFLICT", "Cette commande a déjà avancé.");
  fireAndForget(notifyUser(c.userId, { title: "Livraison attribuée", body: reference, url: "/livraison/livreur", kind: "delivery" }), "delivery: assigned");
  tellCustomer(order, "Livreur trouvé", `${c.name} s'occupe de votre commande.`);
  return { ok: true };
}
export async function adminCancel(reference: string, reason: string) {
  const order = await orderBy(reference);
  await cancel(order, reason, ["placed", "assigned", "delivering"]);
  tellCustomer(order, "Commande annulée", `${reference} : ${reason}`);
  return { ok: true };
}

