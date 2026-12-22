import { and, desc, eq, isNull, like, sql } from "drizzle-orm";
import { businesses, categories, offers, products } from "../drizzle/schema";
import { parseGps } from "../shared/registration";
import { visibleBusiness, visibleMerchant, visibleProduct } from "./visibility";
import { getBusinesses, getDb, getProducts } from "./db";

/** Premier segment d'une sous-catégorie importée : « Pizzeria / fast-food » → « Pizzeria ». */
export const subtypeOf = (subcategory: string | null) => (subcategory ?? "").split(/[/,;]/)[0].replace(/\s+/g, " ").trim();

const activeOffers = () => and(eq(offers.status, "approved"), sql`${offers.startsAt} <= ${new Date()}`, sql`${offers.expiresAt} >= ${new Date()}`, visibleMerchant(offers.merchantName));
const contains = (text: string | null | undefined, q: string) => (text ?? "").toLocaleLowerCase("fr").includes(q.toLocaleLowerCase("fr"));

/** Page d'univers (maquette 04.02) : sous-types, offres liées, nouveaux commerces. */
export async function categoryLanding(slug: string) {
  const db = await getDb();
  if (!db) return null;
  const category = (await db.select().from(categories).where(and(eq(categories.slug, slug), isNull(categories.hiddenAt))).limit(1))[0];
  if (!category) return null;
  const rows = await db.select({ id: businesses.id, name: businesses.name, subcategory: businesses.subcategory }).from(businesses).where(and(eq(businesses.category, category.name), visibleBusiness()));
  const counts = new Map<string, number>();
  for (const r of rows) { const s = subtypeOf(r.subcategory); if (s && !/^non trouv/i.test(s)) counts.set(s, (counts.get(s) ?? 0) + 1); }
  const names = new Set(rows.map(r => r.name));
  const [latest, live] = await Promise.all([
    db.select().from(businesses).where(and(eq(businesses.category, category.name), visibleBusiness())).orderBy(desc(businesses.createdAt), desc(businesses.id)).limit(4),
    db.select().from(offers).where(activeOffers()).orderBy(offers.expiresAt).limit(60),
  ]);
  return {
    category: { slug: category.slug, name: category.name, count: rows.length },
    subtypes: Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count]) => ({ name, count })),
    offers: live.filter(o => names.has(o.merchantName) || contains(category.name, o.category) || contains(o.category, category.name.split(" ")[0])).slice(0, 4),
    latest,
  };
}

/** Position de chaque commerce localisé, avec les mêmes filtres que la liste (vue Carte, 04.03). */
export async function businessPins(input: { q?: string; category?: string; verified?: boolean }) {
  const { items, total } = await getBusinesses({ ...input, page: 1, pageSize: 2000 });
  return { total, items: items.flatMap(b => { const at = parseGps(b.gps); return at ? [{ ...b, ...at }] : []; }) };
}

/** Suggestions pendant la frappe (04.01) : activités et produits qui correspondent, puis commerces. */
export async function suggest(q: string) {
  const db = await getDb();
  if (!db) return { terms: [], businesses: [] };
  const term = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const [found, subs, goods] = await Promise.all([
    getBusinesses({ q, page: 1, pageSize: 5 }),
    db.selectDistinct({ v: businesses.subcategory }).from(businesses).where(and(visibleBusiness(), like(businesses.subcategory, term))).limit(60),
    db.selectDistinct({ v: products.name }).from(products).where(and(visibleProduct(), like(products.name, term))).orderBy(products.name).limit(4),
  ]);
  const terms = new Map<string, string>();
  for (const v of [...subs.map(s => subtypeOf(s.v)).filter(v => contains(v, q)).sort((a, b) => a.length - b.length).slice(0, 4), ...goods.map(g => g.v)]) if (!terms.has(v.toLowerCase())) terms.set(v.toLowerCase(), v);
  return { terms: Array.from(terms.values()).slice(0, 5), businesses: found.items.map(b => ({ slug: b.slug, name: b.name, subcategory: b.subcategory, category: b.category, address: b.address })) };
}

/** Recherche dans tout le site (maquette 04.01) : nombre de résultats et premiers éléments par type. */
export async function searchAll(q: string) {
  const db = await getDb();
  if (!db) return { available: false as const, businesses: { total: 0, items: [] }, products: { total: 0, items: [] }, offers: { total: 0, items: [] }, categories: [] };
  const [b, p, o] = await Promise.all([
    getBusinesses({ q, page: 1, pageSize: 6 }),
    getProducts({ q, page: 1, pageSize: 6 }),
    db.select().from(offers).where(activeOffers()).orderBy(offers.expiresAt),
  ]);
  const matching = o.filter(x => [x.title, x.description, x.merchantName, x.category].some(v => contains(v, q)));
  // Catégories où se trouvent les commerces trouvés, pour affiner.
  const facet = await db.select({ name: businesses.category, n: sql<number>`count(*)` }).from(businesses)
    .where(sql`${businesses.hiddenAt} is null and ${businesses.pausedAt} is null and (${businesses.name} like ${`%${q}%`} or ${businesses.subcategory} like ${`%${q}%`} or ${businesses.description} like ${`%${q}%`} or ${businesses.category} like ${`%${q}%`} or ${businesses.address} like ${`%${q}%`})`)
    .groupBy(businesses.category).orderBy(desc(sql`count(*)`)).limit(8);
  return {
    available: true as const,
    businesses: { total: b.total, items: b.items },
    products: { total: p.total, items: p.items },
    offers: { total: matching.length, items: matching.slice(0, 6) },
    categories: facet.map(f => ({ name: f.name, count: Number(f.n) })),
  };
}
