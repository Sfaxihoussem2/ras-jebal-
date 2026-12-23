/** Parcours complet d'une livraison sur une vraie base (voir integration.db.test.ts pour TEST_DATABASE_URL). */
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { DELIVERY_CENTER } from "../shared/delivery";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;

run("livraison : commande dans deux établissements", () => {
  let d: typeof import("./delivery"); let s: typeof import("../drizzle/schema"); let db: NonNullable<Awaited<ReturnType<(typeof import("./db"))["getDb"]>>>;
  const tag = Date.now().toString(36); const u = { client: 0, food: 0, cake: 0, rider: 0, rider2: 0 }; const as = (id: number, role = "user") => ({ id, role });
  let food = 0; let cake = 0; let pizza = 0; let gateau = 0;
  const allDay = JSON.stringify(Array.from({ length: 7 }, () => ["00:00", "23:59"])); const options = JSON.stringify([{ id: "x", name: "Suppléments", min: 0, max: 1, sections: [], choices: [{ id: "f", name: "Fromage", price: 1.5 }] }]);
  const order = (expectedTotal: number, lines = [{ itemId: pizza, quantity: 2, extras: ["x:f"], removed: ["Oignon", "Inconnu"] }, { itemId: gateau, quantity: 1, extras: [] as string[], removed: [] as string[] }]) => ({ customerName: "Client Essai", phone: "22111222", address: "Rue de la plage", ...DELIVERY_CENTER, expectedTotal, lines });
  const track = async (ref: string) => (await d.trackOrder(u.client, ref))!;
  const partOf = async (ref: string, store: number) => (await track(ref)).parts.find(p => p.storeId === store)!.id;

  beforeAll(async () => {
    d = await import("./delivery"); s = await import("../drizzle/schema"); db = (await (await import("./db")).getDb())!;
    for (const k of Object.keys(u) as (keyof typeof u)[]) u[k] = (await db.insert(s.users).values({ openId: `dl-${tag}-${k}`, name: k }))[0].insertId;
    const store = async (name: string, ownerId: number) => (await db.insert(s.deliveryStores).values({ slug: `${name}-${tag}`, name, ownerId, hours: allDay, options, status: "approved" }))[0].insertId;
    food = await store("food", u.food); cake = await store("cake", u.cake);
    pizza = (await db.insert(s.deliveryItems).values({ storeId: food, section: "Pizzas", name: "Pizza", price: "10.000", ingredients: '["Fromage","Oignon"]' }))[0].insertId;
    gateau = (await db.insert(s.deliveryItems).values({ storeId: cake, section: "Gâteaux", name: "Gâteau", price: "8.500", ingredients: "[]" }))[0].insertId;
    for (const r of [u.rider, u.rider2]) await d.applyCourier(r, { name: `R${r}`, phone: "22333444", vehicle: "scooter" });
  });

  it("bloque un livreur non validé, puis l'accepte", async () => {
    await expect(d.courierBoard(u.rider)).rejects.toThrow("pas validé");
    for (const r of [u.rider, u.rider2]) { await d.adminSetCourier((await d.myCourier(r))!.id, "approved"); await d.setCourierState(r, { online: true, ...DELIVERY_CENTER }); }
  });

  it("refuse un total faux, une adresse trop loin et un article indisponible", async () => {
    await expect(d.placeOrder(as(u.client), order(1))).rejects.toThrow("prix a changé");
    await expect(d.placeOrder(as(u.client), { ...order(35), lat: 36.8 })).rejects.toThrow("zone");
    await db.update(s.deliveryItems).set({ available: 0 }).where(eq(s.deliveryItems.id, gateau)); await expect(d.placeOrder(as(u.client), order(35))).rejects.toThrow("disponible"); await db.update(s.deliveryItems).set({ available: 1 }).where(eq(s.deliveryItems.id, gateau));
  });

  it("va de la commande à la remise en espèces", async () => {
    const { reference } = await d.placeOrder(as(u.client), order(35)); // 2 × 11,5 + 8,5 + 3,5 de livraison
    let o = await track(reference); expect([o.status, o.total, o.deliveryFee, o.parts.length]).toEqual(["placed", 35, 3.5, 2]);
    expect(o.parts[0].lines[0]).toMatchObject({ unitPrice: 11.5, extras: ["Fromage"], removed: ["Oignon"] });
    expect(await d.trackOrder(u.rider, reference)).toBeNull();
    const seen = (await d.courierBoard(u.rider)).open.find(x => x.reference === reference)!; expect(JSON.stringify(seen)).not.toMatch(/22111222|plage|Client/);
    const race = await Promise.allSettled([d.acceptDelivery(u.rider, reference), d.acceptDelivery(u.rider2, reference)]); expect(race.filter(r => r.status === "fulfilled")).toHaveLength(1);
    const rider = race[0].status === "fulfilled" ? u.rider : u.rider2; const other = rider === u.rider ? u.rider2 : u.rider;
    const a = await partOf(reference, food); const b = await partOf(reference, cake);
    await expect(d.setPart(as(u.cake), a, "accepted")).rejects.toThrow("rattaché"); await expect(d.collectPart(rider, a)).rejects.toThrow("prêt");
    await d.setPart(as(u.food), a, "accepted"); await expect(d.cancelMine(u.client, reference)).rejects.toThrow("préparation"); await d.setPart(as(u.food), a, "ready"); await d.collectPart(rider, a);
    expect((await track(reference)).status).toBe("assigned"); await expect(d.completeDelivery(rider, reference)).rejects.toThrow("Récupérez"); await expect(d.releaseDelivery(rider, reference)).rejects.toThrow("déjà récupéré");
    await d.setPart(as(u.cake), b, "accepted"); await d.setPart(as(u.cake), b, "ready"); await expect(d.collectPart(other, b)).rejects.toThrow("introuvable"); await d.collectPart(rider, b);
    expect((await track(reference)).status).toBe("delivering"); await expect(d.completeDelivery(other, reference)).rejects.toThrow(); await d.completeDelivery(rider, reference);
    o = await track(reference); expect(o.status).toBe("delivered"); expect(o.courier?.point).toBeNull();
    expect((await d.courierBoard(rider)).today).toMatchObject({ count: 1, fees: 3.5, cash: 35 });
    await d.rateOrder(u.client, reference, 5); await expect(d.rateOrder(u.client, reference, 1)).rejects.toThrow("déjà");
  });

  it("réduit le total si un établissement refuse, annule si tous refusent", async () => {
    const { reference } = await d.placeOrder(as(u.client), order(35));
    await d.setPart(as(u.cake), await partOf(reference, cake), "rejected", "Rupture"); let o = await track(reference); expect([o.status, o.subtotal, o.deliveryFee, o.total]).toEqual(["placed", 23, 2.5, 25.5]);
    await d.setPart(as(u.food), await partOf(reference, food), "rejected", "Fermé"); o = await track(reference); expect(o.status).toBe("cancelled"); expect(o.cancelReason).toContain("Fermé");
  });

  it("limite les commandes en cours, même envoyées ensemble, et laisse annuler", async () => {
    const sent = await Promise.allSettled(Array.from({ length: 5 }, () => d.placeOrder(as(u.client), order(35)))); const ok = sent.flatMap(r => (r.status === "fulfilled" ? [r.value.reference] : [])); expect(ok).toHaveLength(3);
    for (const r of ok) await d.cancelMine(u.client, r); expect((await track(ok[0])).status).toBe("cancelled");
  });
});
