/** Validation des annonces immobilières sur une vraie base (voir integration.db.test.ts pour TEST_DATABASE_URL). */
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;

run("annonces immobilières : modération", () => {
  let m: typeof import("./propertyModeration");
  let db: typeof import("./db");
  let routers: typeof import("./routers");
  let owner = 0;
  const tag = Date.now().toString(36);
  const caller = (role: "user" | "moderator") => routers.appRouter.createCaller({ user: { id: owner, role, name: "Essai", email: null }, req: { headers: {}, protocol: "http" }, res: {} } as never);
  const add = async (title: string) => {
    await db.createProperty(owner, { title, description: "Appartement lumineux proche des commerces.", category: "immobilier", address: "12 rue Secrète", price: "1000", currency: "TND", city: "Ras Jebel", neighborhood: "Centre", propertyType: "Appartement", transactionType: "sale", sellerType: "individual", contactName: "Essai", contactPhone: "22111222", images: [], mainImageIndex: 0 });
    return (await m.pendingProperties()).items.find(x => x.title === title)!.id;
  };

  beforeAll(async () => {
    m = await import("./propertyModeration"); db = await import("./db"); routers = await import("./routers");
    const s = await import("../drizzle/schema");
    owner = (await (await db.getDb())!.insert(s.users).values({ openId: `prop-${tag}`, name: "Essai" }))[0].insertId;
  });

  it("publie une annonce approuvée, une seule fois, sans son adresse exacte", async () => {
    const id = await add(`Appartement A ${tag}`);
    expect((await db.getPropertyDetail(id)).item).toBeNull();
    await caller("moderator").immobilier.moderate({ id, action: "approved" });
    const item = (await db.getPropertyDetail(id)).item!;
    expect(item.status).toBe("approved");
    expect(item).not.toHaveProperty("address");
    expect(item).not.toHaveProperty("ownerId");
    await expect(m.moderateProperty(id, "rejected", "Trop tard")).rejects.toThrow("déjà été traitée");
  });

  it("garde une annonce refusée invisible et demande un motif", async () => {
    const id = await add(`Appartement B ${tag}`);
    await expect(caller("moderator").immobilier.moderate({ id, action: "rejected" })).rejects.toThrow();
    await caller("moderator").immobilier.moderate({ id, action: "rejected", reason: "Prix manquant" });
    expect((await db.getPropertyDetail(id)).item).toBeNull();
    expect((await m.pendingProperties()).items.some(x => x.id === id)).toBe(false);
  });

  it("est interdite aux simples utilisateurs", async () => {
    const id = await add(`Appartement C ${tag}`);
    await expect(caller("user").immobilier.pending()).rejects.toThrow();
    await expect(caller("user").immobilier.moderate({ id, action: "approved" })).rejects.toThrow();
    expect((await db.getPropertyDetail(id)).item).toBeNull();
  });

  it("montre un signalement, puis retire l'annonce et classe tous ses signalements", async () => {
    const id = await add(`Appartement D ${tag}`);
    await m.moderateProperty(id, "approved");
    for (const reason of ["Numéro de téléphone faux", "Bien déjà vendu ailleurs"]) await db.reportProperty(id, undefined, reason);
    const mine = async () => (await caller("moderator").immobilier.reports()).items.filter(x => x.report.listingId === id);
    const [first] = await mine();
    expect((await mine()).length).toBe(2);
    await caller("moderator").immobilier.resolveReport({ id: first.report.id });
    expect((await mine()).length).toBe(1);
    expect((await db.getPropertyDetail(id)).item).not.toBeNull();
    await expect(caller("user").immobilier.withdraw({ id })).rejects.toThrow();
    await caller("moderator").immobilier.withdraw({ id });
    expect(await mine()).toEqual([]);
    expect((await db.getPropertyDetail(id)).item).toBeNull();
    await expect(caller("user").immobilier.reports()).rejects.toThrow();
  });
});
