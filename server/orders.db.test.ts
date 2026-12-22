/** Commandes et réservations sur une vraie base (voir integration.db.test.ts pour TEST_DATABASE_URL). */
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;

run("commandes et réservations", () => {
  let d: typeof import("./db"); let s: typeof import("../drizzle/schema");
  let user = 0; let product = 0; let business = 0; const tag = Date.now().toString(36);
  const stock = async () => (await (await d.getDb())!.select({ stock: s.products.stock }).from(s.products).where(eq(s.products.id, product)))[0].stock;
  const delivery = { customerName: "Essai", phone: "22111222", deliveryAddress: "Rue de la plage", paymentMethod: "cash_on_delivery" as const };

  beforeAll(async () => {
    d = await import("./db"); s = await import("../drizzle/schema"); const db = (await d.getDb())!;
    user = (await db.insert(s.users).values({ openId: `ord-${tag}`, name: "Essai" }))[0].insertId;
    business = (await db.insert(s.businesses).values({ externalId: `ord-${tag}`, slug: `ord-${tag}`, name: `Resto ${tag}`, category: "Restaurant" }))[0].insertId;
    product = (await db.insert(s.products).values({ externalId: `ord-${tag}`, slug: `ord-${tag}`, name: "Savon", storeName: "Essai", price: "12.500 TND", stock: 3 }))[0].insertId;
  });

  it("enregistre la commande, ses articles, et retire le stock", async () => {
    await d.syncCart(user, [{ productId: product, quantity: 2 }]);
    const { reference } = await d.createOrder(user, delivery);
    const order = await d.getOrderByReference(user, reference);
    expect(Number(order?.order.total)).toBe(25);
    expect(order?.items).toMatchObject([{ productName: "Savon", quantity: 2 }]);
    expect(await stock()).toBe(1);
    expect(await d.getOrderByReference(user + 1, reference)).toBeUndefined();
  });

  it("refuse une quantité supérieure au stock sans rien retirer", async () => {
    await expect(d.syncCart(user, [{ productId: product, quantity: 2 }])).rejects.toThrow("plus disponible");
    expect(await stock()).toBe(1);
  });

  it("annule une réservation en attente, une seule fois", async () => {
    const id = (await (await d.getDb())!.insert(s.reservations).values({ reservationReference: `R-${tag}`, businessId: business, customerId: user, customerName: "Essai", customerPhone: "22111222", reservationDate: "2027-01-10", reservationTime: "20:00", numberOfPeople: 2 }))[0].insertId;
    await expect(d.cancelCustomerReservation(user, id)).resolves.toEqual({ cancelled: true });
    await expect(d.cancelCustomerReservation(user, id)).rejects.toThrow("en attente");
  });

  it("crée une réservation avec son numéro et prévient le client", async () => {
    const r = await d.createReservation({ businessId: business, customerId: user, customerName: "Essai", customerPhone: "22111222", reservationDate: "2027-02-01", reservationTime: "19:30", numberOfPeople: 3 });
    expect(r.id).toBeGreaterThan(0);
    expect((await d.getNotifications(user)).some(n => n.reservationId === r.id)).toBe(true);
    expect((await d.getCustomerReservations(user)).items.some(x => x.id === r.id && x.status === "pending")).toBe(true);
  });

  it("fait avancer la commande par étapes, et remet le stock une seule fois à l'annulation", async () => {
    const { listOrders, setOrderStatus } = await import("./orderAdmin");
    const before = (await stock())!;
    await d.syncCart(user, [{ productId: product, quantity: 1 }]);
    const { reference } = await d.createOrder(user, delivery);
    expect(await stock()).toBe(before - 1);
    expect((await listOrders({ q: reference, page: 1, pageSize: 20 })).items[0]).toMatchObject({ reference, status: "pending", lines: [{ productName: "Savon", store: "Essai" }] });
    await expect(setOrderStatus(reference, "delivered")).rejects.toThrow("plus possible");
    await setOrderStatus(reference, "confirmed");
    await Promise.allSettled([setOrderStatus(reference, "cancelled", "Rupture"), setOrderStatus(reference, "cancelled", "Rupture")]);
    expect(await stock()).toBe(before);
    expect((await d.getOrderByReference(user, reference))?.order.status).toBe("cancelled");
    await expect(setOrderStatus(reference, "processing")).rejects.toThrow("plus possible");
  });

  it("réserve la gestion des commandes aux administrateurs", async () => {
    const { appRouter } = await import("./routers");
    const as = (role: string) => appRouter.createCaller({ user: { id: user, role, name: "Essai", email: null }, req: { headers: {}, protocol: "http" }, res: {} } as never);
    await expect(as("user").commerce.adminOrders({})).rejects.toThrow();
    await expect(as("moderator").commerce.adminOrders({})).rejects.toThrow();
    expect((await as("admin").commerce.adminOrders({})).available).toBe(true);
  });
});
