/** Services et réservation de tables sur une vraie base (voir integration.db.test.ts pour TEST_DATABASE_URL). */
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;

run("services et réservation de tables", () => {
  const tag = Date.now().toString(36); const slug = `resto-${tag}`;
  let admin: any; let other: any; let guest: any; let businessId = 0;
  const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);

  beforeAll(async () => {
    const { tableRouter } = await import("./tableBooking"); const s = await import("../drizzle/schema"); const db = (await (await import("./db")).getDb())!;
    businessId = (await db.insert(s.businesses).values({ externalId: tag, slug, name: "Resto", category: "Restauration" }))[0].insertId;
    const as = (user: unknown) => tableRouter.createCaller({ user, req: {}, res: {} } as any);
    admin = as({ id: 1, role: "admin" }); other = as({ id: 999999, role: "user" }); guest = as(null);
  });
  const book = (tableId: number, time: string, people = 2) => guest.book({ slug, tableId, date: day, time, people, name: "Client", phone: "22123456" });

  it("enregistre les services et refuse un tiers", async () => {
    expect((await guest.page({ slug })).config.reservation).toBe(0);
    const input = { businessId, reservation: true, delivery: false, dineIn: true, takeaway: false, slots: ["19:00", "20:00", "21:00"], pickupSlots: ["ASAP", "20:00"], tables: [1, 2, 3, 4, 5].map(n => ({ label: `T${n}`, zone: "Salle", seats: 4 })) };
    await expect(other.save(input)).rejects.toThrow();
    await admin.save(input);
    const page = await guest.page({ slug });
    expect(page.tables).toHaveLength(5);
    expect(page.config).toMatchObject({ reservation: 1, delivery: 0, dineIn: 1, takeaway: 0 });
    await admin.setServices({ businessId, reservation: false, delivery: true, dineIn: false, takeaway: true });
    const updated = await guest.page({ slug });
    expect(updated.config).toMatchObject({ reservation: 0, delivery: 1, dineIn: 0, takeaway: 1 });
    expect(updated.tables).toHaveLength(5);
    await expect(other.setServices({ businessId, reservation: true, delivery: false, dineIn: false, takeaway: false })).rejects.toThrow();
  });

  it("empêche la double réservation et respecte la capacité", async () => {
    const [t] = (await guest.page({ slug })).tables;
    await expect(book(t.id, "19:00", 6)).rejects.toThrow("trop petite");
    const results = await Promise.allSettled([book(t.id, "19:00"), book(t.id, "20:00")]);
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect(await guest.taken({ slug, date: day, time: "19:00" })).toEqual([t.id]);
  });
});
