import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { businessEvents, businesses, directoryEntries, directoryReports, entryReviews, listings, merchantRegistrations, offers, orders, reports as propertyReports, serviceRequests, users } from "../drizzle/schema";
import { getDb } from "./db";
import { bucketize } from "./proStats";

const DAY = 86_400_000;
const n = (rows: { n: number }[]) => Number(rows[0]?.n ?? 0);

/** Tableau de bord de l'administration (maquette 08.01) : chiffres, travail en attente, activité récente. */
export async function adminOverview() {
  const db = await getDb();
  if (!db) return null;
  const now = new Date(); const month = new Date(Date.now() - 30 * DAY); const week = new Date(Date.now() + 7 * DAY); const today = new Date(new Date().setHours(0, 0, 0, 0));
  const live = and(eq(offers.status, "approved"), sql`${offers.startsAt} <= ${now}`, sql`${offers.expiresAt} >= ${now}`);
  const [bizTotal, regPending, oldestReg, offersLive, offersEnding, usersTotal, usersNew, reportsOpen, reportsToday, entriesPending, reviewsPending, requestsPending, offersToday, propertiesPending, propReportsOpen, propReportsToday, ordersPending, offerProposals] = await Promise.all([
    db.select({ n: count() }).from(businesses),
    db.select({ n: count() }).from(merchantRegistrations).where(eq(merchantRegistrations.status, "pending")),
    db.select({ name: merchantRegistrations.businessName, at: merchantRegistrations.createdAt }).from(merchantRegistrations).where(eq(merchantRegistrations.status, "pending")).orderBy(merchantRegistrations.createdAt).limit(1),
    db.select({ n: count() }).from(offers).where(live),
    db.select({ n: count() }).from(offers).where(and(live, sql`${offers.expiresAt} <= ${week}`)),
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(users).where(gte(users.createdAt, month)),
    db.select({ n: count() }).from(directoryReports).where(eq(directoryReports.status, "open")),
    db.select({ n: count() }).from(directoryReports).where(and(eq(directoryReports.status, "open"), gte(directoryReports.createdAt, today))),
    db.select({ n: count() }).from(directoryEntries).where(eq(directoryEntries.status, "pending")),
    db.select({ n: count() }).from(entryReviews).where(eq(entryReviews.status, "pending")),
    db.select({ n: count() }).from(serviceRequests).where(and(eq(serviceRequests.status, "pending"), sql`${serviceRequests.businessId} is null and ${serviceRequests.entryId} is null`)),
    db.select({ n: count() }).from(offers).where(and(live, sql`${offers.expiresAt} < ${new Date(today.getTime() + DAY)}`)),
    db.select({ n: count() }).from(listings).where(eq(listings.status, "pending")),
    db.select({ n: count() }).from(propertyReports).where(eq(propertyReports.status, "open")),
    db.select({ n: count() }).from(propertyReports).where(and(eq(propertyReports.status, "open"), gte(propertyReports.createdAt, today))),
    db.select({ n: count() }).from(orders).where(eq(orders.status, "pending")),
    db.select({ n: count() }).from(serviceRequests).where(and(eq(serviceRequests.kind, "offer_publication"), sql`${serviceRequests.status} in ('pending', 'contacted')`)),
  ]);
  const day = sql<string>`date_format(${businessEvents.createdAt}, '%Y-%m-%d')`;
  const events = await db.select({ day, type: businessEvents.type, n: sql<number>`count(*)` }).from(businessEvents).where(gte(businessEvents.createdAt, month)).groupBy(day, businessEvents.type);
  const series = bucketize(events, 30);
  const [regs, entries, reports, propReports] = await Promise.all([
    db.select({ name: merchantRegistrations.businessName, at: merchantRegistrations.createdAt, status: merchantRegistrations.status }).from(merchantRegistrations).orderBy(desc(merchantRegistrations.createdAt)).limit(5),
    db.select({ name: directoryEntries.title, at: directoryEntries.createdAt, status: directoryEntries.status }).from(directoryEntries).orderBy(desc(directoryEntries.createdAt)).limit(5),
    db.select({ name: directoryEntries.title, at: directoryReports.createdAt, status: directoryReports.status }).from(directoryReports).leftJoin(directoryEntries, eq(directoryEntries.id, directoryReports.entryId)).orderBy(desc(directoryReports.createdAt)).limit(5),
    db.select({ name: listings.title, at: propertyReports.createdAt, status: propertyReports.status }).from(propertyReports).leftJoin(listings, eq(listings.id, propertyReports.listingId)).orderBy(desc(propertyReports.createdAt)).limit(5),
  ]);
  const activity = [
    ...regs.map(r => ({ kind: "registration" as const, name: r.name, at: r.at, status: r.status })),
    ...entries.map(r => ({ kind: "entry" as const, name: r.name, at: r.at, status: r.status })),
    ...[...reports, ...propReports].map(r => ({ kind: "report" as const, name: r.name ?? "—", at: r.at, status: r.status })),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 6);
  return {
    kpis: {
      businesses: n(bizTotal), registrations: n(regPending), offers: n(offersLive), offersEnding: n(offersEnding), users: n(usersTotal), usersNew: n(usersNew),
      calls: series.reduce((s, x) => s + x.call, 0), whatsapp: series.reduce((s, x) => s + x.whatsapp, 0), reports: n(reportsOpen) + n(propReportsOpen), reportsToday: n(reportsToday) + n(propReportsToday),
    },
    tasks: { registrations: n(regPending), oldest: oldestReg[0] ?? null, moderation: n(entriesPending) + n(reviewsPending) + n(propertiesPending), properties: n(propertiesPending), entries: n(entriesPending), reviews: n(reviewsPending), reports: n(reportsOpen) + n(propReportsOpen), requests: n(requestsPending), orders: n(ordersPending), offerProposals: n(offerProposals), offersToday: n(offersToday) },
    series: series.map(s => ({ from: s.from, views: s.view, contacts: s.call + s.whatsapp })),
    activity,
  };
}
