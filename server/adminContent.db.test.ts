/** Administration des contenus sur une vraie base (voir integration.db.test.ts pour TEST_DATABASE_URL). */
import { desc, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { discountOf, moduleOf, settingsSchema } from "../shared/siteSettings";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;
const rules = settingsSchema.parse({});

describe("règles des offres et réglages", () => {
  it("calcule la réduction, reconnaît les rubriques", () => {
    expect(discountOf("20 TND", "14,000 TND")).toBe(30);
    expect(discountOf("14", "20")).toBeNull();
    expect(moduleOf("/immobilier/ajouter")).toBe("realestate");
    expect(moduleOf("/offres-speciales")).toBeUndefined();
  });
  it("refuse une offre trop longue, trop forte, ou dans la santé", async () => {
    const { offerProblem } = await import("./adminContent");
    const offer = { from: "2027-01-01", to: "2027-01-31", originalPrice: "20", discountedPrice: "14" };
    expect(offerProblem(offer, "Restaurants", rules)).toBeNull();
    expect(offerProblem({ ...offer, to: "2027-06-01" }, "Restaurants", rules)).toMatch("60 jours");
    expect(offerProblem({ ...offer, to: "2026-12-01" }, "Restaurants", rules)).toMatch("avant");
    expect(offerProblem({ ...offer, discountedPrice: "2" }, "Restaurants", rules)).toMatch("70 %");
    expect(offerProblem(offer, "Santé et services médicaux", rules)).toMatch("santé");
  }, 30_000); // le premier import du serveur est lent sur un PC chargé
});

run("administration des contenus", () => {
  let d: typeof import("./db"); let s: typeof import("../drizzle/schema"); let db: NonNullable<Awaited<ReturnType<typeof d.getDb>>>;
  let admin: ReturnType<typeof import("./routers").appRouter.createCaller>; let moderator: typeof admin; let visitor: typeof admin;
  const tag = Date.now().toString(36); const shop = `Boutique ${tag}`; const category = `Rayon ${tag}`;
  let business = 0; let product = 0; let boss = 0; let owner = 0;

  beforeAll(async () => {
    d = await import("./db"); s = await import("../drizzle/schema"); db = (await d.getDb())!; const { appRouter } = await import("./routers");
    const user = async (role: "admin" | "moderator" | "pro") => (await db.insert(s.users).values({ openId: `${role}-${tag}`, name: `${role} ${tag}`, email: `${role}-${tag}@example.test`, role }))[0].insertId;
    boss = await user("admin"); const mod = await user("moderator"); owner = await user("pro");
    const as = (id: number, role: string) => appRouter.createCaller({ user: { id, role, name: `${role} ${tag}`, email: null }, req: { headers: {} }, res: {} } as never);
    admin = as(boss, "admin"); moderator = as(mod, "moderator"); visitor = appRouter.createCaller({ user: null, req: { headers: {} }, res: {} } as never);
    await admin.admin.addCategory({ labelFr: category, labelAr: "", labelEn: "" });
    const empty = { subcategory: "", description: "", address: "", phone: "", whatsapp: "", hours: "", website: "", facebook: "", instagram: "", gps: "" };
    business = (await admin.admin.saveBusiness({ name: shop, category, ...empty })).id;
    await db.insert(s.businessOwners).values({ userId: owner, businessId: business });
    product = (await db.insert(s.products).values({ externalId: `p-${tag}`, slug: `p-${tag}`, name: `Savon ${tag}`, storeName: shop, price: "5 TND", stock: 4 }))[0].insertId;
  });
  const found = async () => { return { shops: (await d.getBusinesses({ q: shop, page: 1, pageSize: 5 })).total, products: (await d.getProducts({ q: `Savon ${tag}`, page: 1, pageSize: 5 })).total, offers: (await d.getActiveOffers()).items.filter(o => o.merchantName === shop).length }; };
  const today = new Date().toISOString().slice(0, 10);
  const offer = (over = {}) => ({ businessId: business, title: `Promo ${tag}`, description: "Une semaine seulement", category: "Boutique", image: "", originalPrice: "10 TND", discountedPrice: "8 TND", from: today, to: today, ...over });

  it("publie une offre à partir d'une proposition, une seule fois, et prévient le gérant", async () => {
    const { reference } = await visitor.requests.create({ kind: "offer_publication", name: shop, phone: "22111222", message: "Promo", payload: { businessId: String(business), title: "Promo" } });
    const proposal = (await moderator.admin.offers()).proposals.find(p => p.reference === reference)!;
    const both = await Promise.allSettled([moderator.admin.saveOffer(offer({ requestId: proposal.id })), admin.admin.saveOffer(offer({ requestId: proposal.id }))]);
    expect(both.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect((await found()).offers).toBe(1);
    expect((await moderator.admin.offers()).proposals.some(p => p.reference === reference)).toBe(false);
    await expect.poll(async () => (await db.select().from(s.notifications).where(eq(s.notifications.userId, owner))).map(n => n.title)).toContain("Votre offre est publiée");
  });

  it("suspendre un commerce cache sa page, ses produits et ses offres, et bloque l'achat", async () => {
    expect(await found()).toEqual({ shops: 1, products: 1, offers: 1 });
    await expect(admin.admin.setBusinesses({ ids: [business], hidden: true })).rejects.toThrow("motif");
    await d.syncCart(owner, [{ productId: product, quantity: 1 }]);
    await admin.admin.setBusinesses({ ids: [business], hidden: true, reason: "Doublon signalé" });
    expect(await found()).toEqual({ shops: 0, products: 0, offers: 0 });
    const slug = (await admin.admin.businesses()).find(b => b.id === business)!.slug;
    expect(await d.getBusinessBySlug(slug)).toBeUndefined();
    await expect(d.createOrder(owner, { customerName: "Essai", phone: "22111222", deliveryAddress: "Rue de la plage", paymentMethod: "cash_on_delivery" })).rejects.toThrow("plus disponible");
    await expect(admin.admin.saveOffer(offer())).rejects.toThrow("suspendu");
    await admin.admin.setBusinesses({ ids: [business], hidden: false });
    expect(await found()).toEqual({ shops: 1, products: 1, offers: 1 });
  });

  it("masque un produit seul", async () => {
    await admin.admin.setProducts({ ids: [product], hidden: true });
    expect(await found()).toMatchObject({ shops: 1, products: 0 });
    await admin.admin.setProducts({ ids: [product], hidden: false });
  });

  it("catégorie : nouveau nom, masquage, et suppression refusée tant qu'elle est utilisée", async () => {
    const id = (await admin.admin.categories()).find(c => c.name === category)!.id;
    await expect(admin.admin.deleteCategory({ id })).rejects.toThrow("1 commerce");
    await admin.admin.setCategory({ id, labelFr: "Nouveau nom", labelAr: "اسم", labelEn: "", hidden: true });
    expect((await visitor.catalog.categories()).items.some(c => c.id === id)).toBe(false);
    await admin.admin.setCategory({ id, labelFr: "Nouveau nom", labelAr: "اسم", labelEn: "", hidden: false });
    expect((await visitor.catalog.categories()).items.find(c => c.id === id)).toMatchObject({ labelFr: "Nouveau nom", labelEn: null });
  });

  it("ferme une rubrique et ne montre aux visiteurs que les réglages publics", async () => {
    await admin.admin.saveSettings({ ...rules, contactEmail: "contact@example.test", closed: ["realestate"] });
    const seen = await visitor.catalog.settings();
    expect(seen).toMatchObject({ contactEmail: "contact@example.test", closed: ["realestate"] });
    expect(seen).not.toHaveProperty("offerMaxDays");
    await admin.admin.saveSettings(rules);
    await expect(admin.admin.saveTowns({ towns: [{ fr: "Rafraf", ar: "", open: false, areas: [] }] })).rejects.toThrow("au moins une ville");
  });

  it("inscrit chaque opération réussie au journal, avec son auteur, et rien d'autre", async () => {
    const last = async () => (await db.select().from(s.auditLog).orderBy(desc(s.auditLog.id)).limit(1))[0];
    await admin.admin.setBusinesses({ ids: [business], hidden: true, reason: "Essai du journal" });
    expect(await last()).toMatchObject({ userId: boss, role: "admin", action: "admin.setBusinesses", target: shop, detail: "hidden · Essai du journal" });
    await admin.admin.setBusinesses({ ids: [business], hidden: false });
    const before = (await last()).id;
    await expect(admin.admin.setProducts({ ids: [], hidden: true })).rejects.toThrow();
    await admin.admin.audit({ days: 7 });
    expect((await last()).id).toBe(before);
  });

  it("réserve les réglages, les commerces et le journal au super administrateur", async () => {
    for (const call of [() => moderator.admin.businesses(), () => moderator.admin.settings(), () => moderator.admin.audit({ days: 7 }), () => moderator.admin.stats({ days: 7 }), () => visitor.admin.offers()]) await expect(call()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(admin.admin.addStaff({ email: "personne@example.test", role: "moderator" })).rejects.toThrow("Aucun compte");
    await admin.admin.addStaff({ email: `pro-${tag}@example.test`, role: "moderator" });
    expect((await db.select().from(s.users).where(eq(s.users.id, owner)))[0].role).toBe("moderator");
  });

  it("compte les visites et les contacts", async () => {
    const before = await admin.admin.stats({ days: 30 });
    await db.insert(s.businessEvents).values([{ businessId: business, type: "view" }, { businessId: business, type: "view" }, { businessId: business, type: "call" }]);
    const after = await admin.admin.stats({ days: 30 });
    expect(after.totals.views.value - before.totals.views.value).toBe(2);
    expect(after.businesses.find(b => b.id === business)).toMatchObject({ views: 2, calls: 1, whatsapp: 0 });
  });
});
