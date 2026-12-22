/** Équipe pro, inscription complète, revue et carte sur une vraie base (voir integration.db.test.ts). */
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { hoursText, parseGps } from "../shared/registration";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;

describe("horaires et positions", () => {
  it("regroupe les jours identiques et lit les positions de la région", () => {
    const d = { open: "12:00", close: "23:00" };
    expect(hoursText([d, d, d, d, { ...d, close: "00:00" }, { ...d, close: "00:00" }, null])).toBe("Lundi – Jeudi : 12:00 – 23:00\nVendredi – Samedi : 12:00 – 00:00\nDimanche : Fermé");
    expect(hoursText(Array(7).fill(null))).toBe("");
    expect(parseGps("37.2138035, 10.1281178")).toEqual({ lat: 37.2138035, lng: 10.1281178 });
    expect([parseGps("Non trouvé"), parseGps("48.85,2.35"), parseGps(null)]).toEqual([null, null, null]);
  });
});

run("espace pro et revue", () => {
  let s: typeof import("../drizzle/schema"); let db: NonNullable<Awaited<ReturnType<typeof import("./db").getDb>>>; let t: typeof import("./proTeam");
  type Caller = ReturnType<typeof import("./routers").appRouter.createCaller>;
  let admin: Caller; let moderator: Caller; let owner: Caller; let guest: Caller; let other: Caller; let visitor: Caller;
  const tag = Date.now().toString(36); const shop = `Atelier ${tag}`; let business = 0; let ownerId = 0; let guestId = 0;
  const token = (path: string) => path.split("/").pop()!;

  beforeAll(async () => {
    s = await import("../drizzle/schema"); t = await import("./proTeam"); db = (await (await import("./db")).getDb())!; const { appRouter } = await import("./routers");
    const make = async (name: string, role: "admin" | "moderator" | "user") => { const email = `${name}-${tag}@example.test`; const id = (await db.insert(s.users).values({ openId: `${name}-${tag}`, name, email, role }))[0].insertId; return { id, call: appRouter.createCaller({ user: { id, role, name, email }, req: { headers: {} }, res: {} } as never) }; };
    admin = (await make("adm", "admin")).call; moderator = (await make("mod", "moderator")).call; other = (await make("autre", "user")).call;
    const o = await make("proprio", "user"); owner = o.call; ownerId = o.id; const g = await make("invite", "user"); guest = g.call; guestId = g.id;
    visitor = appRouter.createCaller({ user: null, req: { headers: {} }, res: {} } as never);
  });

  it("l'inscription complète remplit la page à l'approbation", async () => {
    const details = { subcategory: "Poterie", whatsapp: "22111222", facebook: "", instagram: "", website: "", gps: "37.21380,10.12811", hours: "Lundi – Samedi : 09:00 – 18:00", prices: "10 – 40 TND", photos: ["/manus-storage/a.jpg", "/manus-storage/b.jpg"] };
    await owner.catalog.registerMerchant({ businessName: shop, category: "Artisanat", contactName: "Essai", phone: "22111222", address: "Centre", details });
    await expect(owner.catalog.registerMerchant({ businessName: shop, category: "Artisanat", contactName: "Essai", phone: "22111222", address: "Centre", details: { ...details, photos: ["javascript:alert(1)"] } })).rejects.toThrow();
    const reg = (await admin.merchants.list({ status: "pending" })).items.find((r: any) => r.reg.businessName === shop)!;
    business = (await admin.merchants.approve({ id: (reg as any).reg.id })).businessId;
    const page = (await db.select().from(s.businesses).where(eq(s.businesses.id, business)))[0];
    expect(page).toMatchObject({ subcategory: "Poterie", hours: details.hours, prices: details.prices, website: null });
    expect(await db.select().from(s.businessPhotos).where(eq(s.businessPhotos.businessId, business))).toHaveLength(2);
    expect((await visitor.catalog.pins({ q: shop })).items).toMatchObject([{ id: business, lat: 37.2138, lng: 10.12811 }]);
    const found = await visitor.catalog.suggest({ q: shop });
    expect(found.businesses[0].name).toBe(shop);
    expect((await visitor.catalog.suggest({ q: "poter" })).terms).toContain("Poterie");
  });

  it("invite un membre : lien réservé à la bonne adresse, valable une fois", async () => {
    await expect(other.team.invite({ businessId: business, email: "x@example.test" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const first = await owner.team.invite({ businessId: business, email: `invite-${tag}@example.test` });
    const { path } = await owner.team.invite({ businessId: business, email: `invite-${tag}@example.test` });
    expect(await visitor.team.invitation({ token: token(first.path) })).toBeNull();
    expect(await visitor.team.invitation({ token: token(path) })).toMatchObject({ business: shop });
    await expect(other.team.accept({ token: token(path) })).rejects.toThrow("autre adresse");
    await guest.team.accept({ token: token(path) });
    await expect(guest.team.accept({ token: token(path) })).rejects.toThrow("expiré");
    expect((await db.select().from(s.users).where(eq(s.users.id, guestId)))[0].role).toBe("pro");
  });

  it("un éditeur modifie la page, mais pas l'équipe ni la visibilité", async () => {
    await guest.pro.updateProfile({ businessId: business, description: "Nouvelle description" });
    expect((await guest.team.get({ businessId: business })).mine).toBe("editor");
    for (const call of [() => guest.team.pause({ businessId: business, paused: true }), () => guest.team.remove({ businessId: business, userId: ownerId }), () => guest.team.invite({ businessId: business, email: "y@example.test" }), () => other.team.get({ businessId: business })]) await expect(call()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(owner.team.remove({ businessId: business, userId: ownerId })).rejects.toThrow("propriétaire");
    await owner.team.remove({ businessId: business, userId: guestId });
    await expect(guest.pro.updateProfile({ businessId: business, description: "Encore" })).rejects.toThrow("rattachée");
  });

  it("la pause cache la page sans lever une suspension de l'administration", async () => {
    const total = async () => (await visitor.catalog.businesses({ q: shop, page: 1, pageSize: 5 })).total;
    await owner.team.pause({ businessId: business, paused: true }); expect(await total()).toBe(0);
    await admin.admin.setBusinesses({ ids: [business], hidden: true, reason: "Vérification" });
    await owner.team.pause({ businessId: business, paused: false }); expect(await total()).toBe(0);
    await admin.admin.setBusinesses({ ids: [business], hidden: false }); expect(await total()).toBe(1);
  });

  it("rappelle la fin d'une offre une seule fois", async () => {
    const day = 86_400_000;
    await db.insert(s.offers).values({ slug: `fin-${tag}`, title: `Fin ${tag}`, description: "x", category: "x", merchantName: shop, startsAt: new Date(Date.now() - 5 * day), expiresAt: new Date(Date.now() + day), status: "approved" });
    await t.remindEndingOffers(); await t.remindEndingOffers();
    expect((await db.select().from(s.notifications).where(eq(s.notifications.userId, ownerId))).filter(n => n.title.includes("se termine bientôt"))).toHaveLength(1);
  });

  it("garde les préférences et une seule demande de suppression", async () => {
    expect(await owner.team.prefs()).toEqual({ requests: true, moderation: true, offerEnding: true });
    await owner.team.setPrefs({ requests: false, moderation: true, offerEnding: true });
    expect((await owner.team.prefs()).requests).toBe(false);
    expect(await owner.team.requestDeletion()).toEqual(await owner.team.requestDeletion());
  });

  it("montre au modérateur la file, puis le contenu tant qu'il n'est pas traité", async () => {
    const entry = (await db.insert(s.directoryEntries).values({ vertical: "events", slug: `e-${tag}`, title: `Fête ${tag}`, ownerId, contactPhone: "22111222", attributes: JSON.stringify({ date: "2027-01-10" }) }))[0].insertId;
    const queue = await moderator.admin.queue();
    expect(queue.items.find(i => i.kind === "entry" && i.id === entry)).toMatchObject({ title: `Fête ${tag}`, urgent: false });
    const item = await moderator.admin.reviewItem({ kind: "entry", id: entry });
    expect(item).toMatchObject({ attributes: [["date", "2027-01-10"]], history: { name: "proprio", rejected: 0 } });
    expect(item).not.toHaveProperty("ownerId");
    await expect(owner.admin.reviewItem({ kind: "entry", id: entry })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await moderator.directory.moderate({ id: entry, action: "approved" });
    expect(await moderator.admin.reviewItem({ kind: "entry", id: entry })).toBeNull();
    expect((await moderator.admin.queue()).doneToday).toBeGreaterThan(0);
  });
});
