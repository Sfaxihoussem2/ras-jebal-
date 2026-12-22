import { and, eq, gte, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { businessEvents, businesses, offers, products } from "../drizzle/schema";
import { getDb } from "./db";
import { assertBusinessOwner } from "./modules";

const DAY = 86_400_000;
type Kind = "view" | "call" | "whatsapp";

/** Regroupe les événements en barres : par jour jusqu'à 30 jours, par semaine au-delà. */
export function bucketize(rows: { day: string; type: Kind; n: number }[], days: number, today = new Date()) {
  const step = days <= 30 ? 1 : 7;
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) - (days - 1) * DAY;
  const buckets = Array.from({ length: Math.ceil(days / step) }, (_, i) => ({ from: new Date(start + i * step * DAY).toISOString().slice(0, 10), view: 0, call: 0, whatsapp: 0 }));
  for (const r of rows) {
    const i = Math.floor((Date.parse(`${r.day}T00:00:00Z`) - start) / DAY / step);
    if (i >= 0 && i < buckets.length) buckets[i][r.type] += Number(r.n);
  }
  return buckets;
}
export const change = (now: number, before: number) => (before ? Math.round(((now - before) / before) * 100) : null);

/** Statistiques d'un commerce pour son gérant : période choisie et période précédente de même durée. */
export async function businessStats(user: { id: number; role: string }, businessId: number, days: 7 | 30 | 90 | 365) {
  await assertBusinessOwner(user.id, user.role, businessId);
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const business = (await db.select({ name: businesses.name }).from(businesses).where(eq(businesses.id, businessId)).limit(1))[0];
  if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "Commerce introuvable" });
  const since = new Date(Date.now() - 2 * days * DAY);
  const day = sql<string>`date_format(${businessEvents.createdAt}, '%Y-%m-%d')`;
  const rows = await db.select({ day, type: businessEvents.type, n: sql<number>`count(*)` }).from(businessEvents)
    .where(and(eq(businessEvents.businessId, businessId), gte(businessEvents.createdAt, since))).groupBy(day, businessEvents.type);
  const cut = new Date(Date.now() - days * DAY).toISOString().slice(0, 10);
  const sum = (type: Kind, current: boolean) => rows.filter(r => r.type === type && (current ? r.day > cut : r.day <= cut)).reduce((n, r) => n + Number(r.n), 0);
  const totals = (["view", "call", "whatsapp"] as Kind[]).map(type => ({ type, now: sum(type, true), change: change(sum(type, true), sum(type, false)) }));
  const now = new Date();
  const [productCount, liveOffers] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(products).where(eq(products.storeName, business.name)),
    db.select({ id: offers.id, title: offers.title, slug: offers.slug, expiresAt: offers.expiresAt }).from(offers).where(and(eq(offers.merchantName, business.name), eq(offers.status, "approved"), sql`${offers.startsAt} <= ${now}`, sql`${offers.expiresAt} >= ${now}`)),
  ]);
  return { totals, series: bucketize(rows, days), products: Number(productCount[0]?.n ?? 0), offers: liveOffers };
}
