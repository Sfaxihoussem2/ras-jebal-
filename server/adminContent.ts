import { and, asc, count, desc, eq, gte, inArray, ne, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { businessEvents, businessOwners, businesses, categories, directoryEntries, listings, offers, orders, products, serviceRequests, users } from "../drizzle/schema";
import { discountOf, isHealth, priceNumber, type SiteSettings } from "../shared/siteSettings";
import { getDb } from "./db";
import { slugify } from "./modules";
import { fireAndForget, notifyUsers } from "./notify";
import { bucketize, change } from "./proStats";
import { getSettings } from "./siteSettings";

/* Administration des contenus (08.02, 08.05 à 08.08, 08.12). */
const fail = (code: "NOT_FOUND" | "BAD_REQUEST" | "CONFLICT", message: string) => new TRPCError({ code, message });
async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  return db;
}
const uniqueSlug = (name: string, max = 200) => `${slugify(name).slice(0, max) || "fiche"}-${randomBytes(3).toString("hex")}`;
const orNull = <T extends Record<string, unknown>>(o: T) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === "" ? null : v])) as T;
async function tellOwners(businessIds: number[], notice: { title: string; body: string; url: string }) {
  const db = await database();
  const owners = await db.select({ userId: businessOwners.userId }).from(businessOwners).where(inArray(businessOwners.businessId, businessIds));
  if (owners.length) await notifyUsers(owners.map(o => o.userId), { ...notice, kind: "moderation" });
}

/* ------------------------------ Professionnels ------------------------------ */
export type BusinessInput = { id?: number; name?: string; category: string; subcategory: string; description: string; address: string; phone: string; whatsapp: string; hours: string; website: string; facebook: string; instagram: string; gps: string };
export async function listBusinesses() {
  const db = await database();
  const [items, owners] = await Promise.all([
    db.select({ id: businesses.id, slug: businesses.slug, name: businesses.name, category: businesses.category, subcategory: businesses.subcategory, description: businesses.description, address: businesses.address, phone: businesses.phone, whatsapp: businesses.whatsapp, hours: businesses.hours, website: businesses.website, facebook: businesses.facebook, instagram: businesses.instagram, logoUrl: businesses.logoUrl, verification: businesses.verification, gps: businesses.gps, hiddenAt: businesses.hiddenAt, pausedAt: businesses.pausedAt, createdAt: businesses.createdAt }).from(businesses).orderBy(asc(businesses.name)),
    db.selectDistinct({ id: businessOwners.businessId }).from(businessOwners),
  ]);
  const owned = new Set(owners.map(o => o.id));
  return items.map(b => ({ ...b, owned: owned.has(b.id) }));
}
async function assertCategory(name: string) {
  const db = await database();
  if (!(await db.select({ id: categories.id }).from(categories).where(eq(categories.name, name)).limit(1))[0]) throw fail("BAD_REQUEST", "Cette catégorie n'existe pas.");
}
export async function saveBusiness({ id, name, ...input }: BusinessInput) {
  const db = await database();
  const data = orNull(input);
  if (id) {
    const current = (await db.select({ category: businesses.category }).from(businesses).where(eq(businesses.id, id)).limit(1))[0];
    if (!current) throw fail("NOT_FOUND", "Commerce introuvable.");
    if (current.category !== input.category) await assertCategory(input.category);
    // Le nom sert de lien avec les produits et les offres : il se corrige dans « Noms des commerces ».
    await db.update(businesses).set(data).where(eq(businesses.id, id));
    return { id };
  }
  if (!name) throw fail("BAD_REQUEST", "Indiquez le nom du commerce.");
  await assertCategory(input.category);
  if ((await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.name, name)).limit(1))[0]) throw fail("CONFLICT", "Un commerce porte déjà ce nom.");
  const [created] = await db.insert(businesses).values({ ...data, name, externalId: `adm-${randomBytes(8).toString("hex")}`, slug: uniqueSlug(name), source: "Administration", verification: "Non vérifié" });
  return { id: created.insertId };
}
export async function setBusinesses(input: { ids: number[]; hidden?: boolean; category?: string; reason?: string }) {
  const db = await database();
  if (input.category !== undefined) { await assertCategory(input.category); await db.update(businesses).set({ category: input.category }).where(inArray(businesses.id, input.ids)); }
  if (input.hidden !== undefined) {
    if (input.hidden && !input.reason) throw fail("BAD_REQUEST", "Indiquez le motif de la suspension.");
    await db.update(businesses).set({ hiddenAt: input.hidden ? new Date() : null }).where(inArray(businesses.id, input.ids));
    fireAndForget(tellOwners(input.ids, input.hidden
      ? { title: "Votre page est suspendue", body: `Elle n'est plus visible sur le site, ni ses produits et offres. Motif : ${input.reason}`, url: "/contact" }
      : { title: "Votre page est de nouveau en ligne", body: "Votre page, vos produits et vos offres sont de nouveau visibles.", url: "/pro" }), "owner: visibility");
  }
  return { ok: true as const };
}

/* --------------------------------- Catégories --------------------------------- */
export async function listCategories() {
  const db = await database();
  const [items, used] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.position), desc(categories.count), asc(categories.name)),
    db.select({ name: businesses.category, n: count() }).from(businesses).groupBy(businesses.category),
  ]);
  const counts = new Map(used.map(u => [u.name, Number(u.n)]));
  return items.map(c => ({ ...c, businesses: counts.get(c.name) ?? 0 }));
}
export async function setCategory({ id, hidden, ...labels }: { id: number; labelFr: string; labelAr: string; labelEn: string; hidden: boolean }) {
  const db = await database();
  const current = (await db.select().from(categories).where(eq(categories.id, id)).limit(1))[0];
  if (!current) throw fail("NOT_FOUND", "Catégorie introuvable.");
  await db.update(categories).set({ ...orNull(labels), hiddenAt: hidden ? current.hiddenAt ?? new Date() : null }).where(eq(categories.id, id));
  return { ok: true as const };
}
export async function addCategory(input: { labelFr: string; labelAr: string; labelEn: string }) {
  const db = await database();
  if ((await db.select({ id: categories.id }).from(categories).where(eq(categories.name, input.labelFr)).limit(1))[0]) throw fail("CONFLICT", "Cette catégorie existe déjà.");
  const last = (await db.select({ p: sql<number>`coalesce(max(${categories.position}), 0)` }).from(categories))[0];
  const [created] = await db.insert(categories).values({ name: input.labelFr, slug: uniqueSlug(input.labelFr, 140), ...orNull(input), position: Number(last?.p ?? 0) + 1 });
  return { id: created.insertId };
}
export async function orderCategories(ids: number[]) {
  const db = await database();
  await db.transaction(async tx => { for (let i = 0; i < ids.length; i++) await tx.update(categories).set({ position: i + 1 }).where(eq(categories.id, ids[i])); });
  return { ok: true as const };
}
export async function deleteCategory(id: number) {
  const db = await database();
  return db.transaction(async tx => {
    const category = (await tx.select().from(categories).where(eq(categories.id, id)).limit(1).for("update"))[0];
    if (!category) throw fail("NOT_FOUND", "Catégorie introuvable.");
    const used = Number((await tx.select({ n: count() }).from(businesses).where(eq(businesses.category, category.name)))[0]?.n ?? 0);
    if (used) throw fail("CONFLICT", `Cette catégorie contient ${used} commerce(s) : déplacez-les d'abord, ou masquez la catégorie.`);
    await tx.delete(categories).where(eq(categories.id, id));
    return { ok: true as const };
  });
}

/* ---------------------------------- Produits ---------------------------------- */
export async function listProducts() {
  const db = await database();
  const [items, hiddenShops] = await Promise.all([
    db.select({ id: products.id, slug: products.slug, name: products.name, storeName: products.storeName, category: products.category, price: products.price, oldPrice: products.oldPrice, promotion: products.promotion, availability: products.availability, stock: products.stock, image: products.image, description: products.description, hiddenAt: products.hiddenAt }).from(products).orderBy(asc(products.name)),
    db.select({ name: businesses.name }).from(businesses).where(sql`${businesses.hiddenAt} is not null or ${businesses.pausedAt} is not null`),
  ]);
  const hidden = new Set(hiddenShops.map(s => s.name));
  return items.map(p => ({ ...p, shopHidden: hidden.has(p.storeName) }));
}
export type ProductInput = { id: number; category: string; price: string; oldPrice: string; promotion: string; availability: string; description: string; image: string; stock: number | null };
export async function saveProduct({ id, ...input }: ProductInput) {
  const db = await database();
  if (!(await db.select({ id: products.id }).from(products).where(eq(products.id, id)).limit(1))[0]) throw fail("NOT_FOUND", "Produit introuvable.");
  if (input.stock !== null && priceNumber(input.price) === null) throw fail("BAD_REQUEST", "Un produit en vente doit avoir un prix.");
  await db.update(products).set(orNull(input)).where(eq(products.id, id));
  return { ok: true as const };
}
export async function setProducts(ids: number[], hidden: boolean) {
  const db = await database();
  await db.update(products).set({ hiddenAt: hidden ? new Date() : null }).where(inArray(products.id, ids));
  return { ok: true as const };
}

/* ----------------------------------- Offres ----------------------------------- */
const DAY = 86_400_000;
export type OfferInput = { id?: number; requestId?: number; businessId: number; title: string; description: string; category: string; image: string; originalPrice: string; discountedPrice: string; from: string; to: string };
/** Règles de publication (réglages de la plateforme). Renvoie le premier problème, ou null. */
export function offerProblem(input: Pick<OfferInput, "from" | "to" | "originalPrice" | "discountedPrice">, businessCategory: string, rules: Pick<SiteSettings, "offerMaxDays" | "offerMaxDiscount" | "blockHealthOffers">): string | null {
  const days = Math.round((Date.parse(input.to) - Date.parse(input.from)) / DAY) + 1;
  if (!(days >= 1)) return "La date de fin est avant la date de début.";
  if (days > rules.offerMaxDays) return `Une offre dure ${rules.offerMaxDays} jours au maximum.`;
  if (rules.blockHealthOffers && isHealth(businessCategory)) return "Les offres ne sont pas autorisées dans le secteur de la santé.";
  if (input.originalPrice && input.discountedPrice) {
    const discount = discountOf(input.originalPrice, input.discountedPrice);
    if (discount === null) return "Le prix réduit doit être inférieur au prix normal.";
    if (discount > rules.offerMaxDiscount) return `La réduction dépasse le maximum autorisé (${rules.offerMaxDiscount} %).`;
  }
  return null;
}
/** Jours entiers à l'heure de Tunis (UTC+1 toute l'année). */
const dayStart = (d: string) => new Date(`${d}T00:00:00+01:00`);
const dayEnd = (d: string) => new Date(`${d}T23:59:59+01:00`);
export async function listOffers() {
  const db = await database();
  const [items, proposals] = await Promise.all([
    db.select().from(offers).orderBy(desc(offers.createdAt)).limit(1000),
    db.select().from(serviceRequests).where(and(eq(serviceRequests.kind, "offer_publication"), inArray(serviceRequests.status, ["pending", "contacted"]))).orderBy(desc(serviceRequests.createdAt)).limit(200),
  ]);
  return { items, proposals: proposals.map(p => ({ id: p.id, reference: p.reference, name: p.name, phone: p.phone, message: p.message, createdAt: p.createdAt, payload: JSON.parse(p.payload || "{}") as Record<string, string> })) };
}
export async function saveOffer(input: OfferInput) {
  const db = await database();
  const business = (await db.select({ id: businesses.id, name: businesses.name, category: businesses.category, hiddenAt: businesses.hiddenAt }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1))[0];
  if (!business) throw fail("NOT_FOUND", "Commerce introuvable.");
  if (business.hiddenAt) throw fail("BAD_REQUEST", "Ce commerce est suspendu : réactivez-le avant de publier une offre.");
  const problem = offerProblem(input, business.category, await getSettings());
  if (problem) throw fail("BAD_REQUEST", problem);
  const data = { merchantName: business.name, title: input.title, description: input.description, category: input.category, image: input.image || null, originalPrice: input.originalPrice || null, discountedPrice: input.discountedPrice || null, discountPercentage: discountOf(input.originalPrice, input.discountedPrice), startsAt: dayStart(input.from), expiresAt: dayEnd(input.to), status: "approved" as const };
  let id = input.id;
  if (id) {
    if (!(await db.select({ id: offers.id }).from(offers).where(eq(offers.id, id)).limit(1))[0]) throw fail("NOT_FOUND", "Offre introuvable.");
    await db.update(offers).set(data).where(eq(offers.id, id));
    return { id };
  }
  const slug = uniqueSlug(input.title);
  id = await db.transaction(async tx => {
    if (input.requestId) {
      // Une proposition ne donne qu'une offre, même si deux personnes la valident ensemble.
      const [taken] = await tx.update(serviceRequests).set({ status: "confirmed" }).where(and(eq(serviceRequests.id, input.requestId), eq(serviceRequests.kind, "offer_publication"), inArray(serviceRequests.status, ["pending", "contacted"])));
      if (!taken.affectedRows) throw fail("CONFLICT", "Cette proposition a déjà été traitée.");
    }
    return (await tx.insert(offers).values({ ...data, slug }))[0].insertId;
  });
  fireAndForget(tellOwners([business.id], { title: "Votre offre est publiée", body: `« ${input.title} », jusqu'au ${input.to.split("-").reverse().join("/")}.`, url: `/offres/${slug}` }), "owner: offer");
  return { id };
}
export async function setOffer(id: number, status: "approved" | "unavailable") {
  const db = await database();
  const offer = (await db.select().from(offers).where(eq(offers.id, id)).limit(1))[0];
  if (!offer) throw fail("NOT_FOUND", "Offre introuvable.");
  await db.update(offers).set({ status }).where(eq(offers.id, id));
  return { ok: true as const };
}
export async function refuseProposal(id: number, reason: string) {
  const db = await database();
  const open = and(eq(serviceRequests.id, id), eq(serviceRequests.kind, "offer_publication"), inArray(serviceRequests.status, ["pending", "contacted"]));
  const request = (await db.select().from(serviceRequests).where(open).limit(1))[0];
  const [closed] = await db.update(serviceRequests).set({ status: "closed" }).where(open);
  if (!request || !closed.affectedRows) throw fail("CONFLICT", "Cette proposition a déjà été traitée.");
  if (request.userId) fireAndForget(notifyUsers([request.userId], { title: "Offre refusée", body: `Votre offre (${request.reference}) n'a pas été publiée : ${reason}`, url: "/pro/offres", kind: "moderation" }), "owner: offer refused");
  return { ok: true as const };
}

/* --------------------------------- Statistiques --------------------------------- */
export async function platformStats(days: 7 | 30 | 90) {
  const db = await database();
  const since = new Date(Date.now() - 2 * days * DAY); const current = new Date(Date.now() - days * DAY);
  const day = sql<string>`date_format(${businessEvents.createdAt}, '%Y-%m-%d')`;
  const recent = gte(businessEvents.createdAt, current);
  const views = sql<number>`sum(${businessEvents.type} = 'view')`; const calls = sql<number>`sum(${businessEvents.type} = 'call')`; const whatsapp = sql<number>`sum(${businessEvents.type} = 'whatsapp')`;
  const split = (at: any) => ({ now: sql<number>`coalesce(sum(${at} >= ${current}), 0)`, before: sql<number>`coalesce(sum(${at} < ${current}), 0)` });
  const [rows, byBusiness, byCategory, accounts, sales] = await Promise.all([
    db.select({ day, type: businessEvents.type, n: count() }).from(businessEvents).where(gte(businessEvents.createdAt, since)).groupBy(day, businessEvents.type),
    db.select({ id: businesses.id, name: businesses.name, slug: businesses.slug, category: businesses.category, views, calls, whatsapp }).from(businessEvents).innerJoin(businesses, eq(businesses.id, businessEvents.businessId)).where(recent).groupBy(businesses.id, businesses.name, businesses.slug, businesses.category).orderBy(desc(sql`sum(${businessEvents.type} <> 'view')`), desc(views)).limit(10),
    db.select({ name: businesses.category, views }).from(businessEvents).innerJoin(businesses, eq(businesses.id, businessEvents.businessId)).where(recent).groupBy(businesses.category).orderBy(desc(views)).limit(6),
    db.select(split(users.createdAt)).from(users).where(gte(users.createdAt, since)),
    db.select(split(orders.createdAt)).from(orders).where(and(gte(orders.createdAt, since), ne(orders.status, "cancelled"))),
  ]);
  const cut = current.toISOString().slice(0, 10);
  const total = (type: "view" | "call" | "whatsapp") => { const sum = (now: boolean) => rows.filter(r => r.type === type && (r.day > cut) === now).reduce((s, r) => s + Number(r.n), 0); return { value: sum(true), change: change(sum(true), sum(false)) }; };
  const pair = (r: { now: number; before: number }[]) => ({ value: Number(r[0]?.now ?? 0), change: change(Number(r[0]?.now ?? 0), Number(r[0]?.before ?? 0)) });
  return {
    totals: { views: total("view"), calls: total("call"), whatsapp: total("whatsapp"), accounts: pair(accounts), orders: pair(sales) },
    series: bucketize(rows, days).map(s => ({ from: s.from, views: s.view, contacts: s.call + s.whatsapp })),
    businesses: byBusiness.map(b => ({ ...b, views: Number(b.views), calls: Number(b.calls), whatsapp: Number(b.whatsapp) })),
    categories: byCategory.map(c => ({ name: c.name, views: Number(c.views) })).filter(c => c.views > 0),
  };
}

/** Nombre d'annonces et de fiches par ville. */
export async function townCounts() {
  const db = await database();
  const [a, b] = await Promise.all([db.select({ city: listings.city, n: count() }).from(listings).groupBy(listings.city), db.select({ city: directoryEntries.city, n: count() }).from(directoryEntries).groupBy(directoryEntries.city)]);
  const out: Record<string, number> = {};
  for (const r of [...a, ...b]) { const k = (r.city ?? "").trim().toLowerCase(); if (k) out[k] = (out[k] ?? 0) + Number(r.n); }
  return out;
}
