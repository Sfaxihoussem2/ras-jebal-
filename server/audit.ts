import { and, desc, eq, gte, inArray, lt } from "drizzle-orm";
import type { MySqlColumn, MySqlTable } from "drizzle-orm/mysql-core";
import { auditLog, businesses, categories, directoryEntries, directoryReports, entryReviews, listings, merchantRegistrations, newsSubmissions, offers, products, projects, reports, reservations, serviceRequests, transportDrivers, users } from "../drizzle/schema";
import { getDb } from "./db";

/** Journal des opérations (08.19) : chaque modification faite par l'équipe, gardée 12 mois. */
const KEEP_MS = 365 * 86_400_000;
type Lookup = [table: MySqlTable, id: MySqlColumn, name: MySqlColumn, input?: string];
const LOOKUP: Record<string, Lookup> = {
  "directory.moderate": [directoryEntries, directoryEntries.id, directoryEntries.title], "directory.setPremium": [directoryEntries, directoryEntries.id, directoryEntries.title],
  "directory.resolveReport": [directoryReports, directoryReports.id, directoryReports.reason], "immobilier.resolveReport": [reports, reports.id, reports.reason],
  "immobilier.moderate": [listings, listings.id, listings.title], "immobilier.withdraw": [listings, listings.id, listings.title],
  "catalog.moderateNews": [newsSubmissions, newsSubmissions.id, newsSubmissions.title], "projects.moderate": [projects, projects.id, projects.title],
  "reservations.moderate": [reservations, reservations.id, reservations.reservationReference], "requests.setStatus": [serviceRequests, serviceRequests.id, serviceRequests.reference],
  "reviews.moderate": [entryReviews, entryReviews.id, entryReviews.authorName], "transport.setDriverStatus": [transportDrivers, transportDrivers.id, transportDrivers.name],
  "users.setRole": [users, users.id, users.name, "userId"], "names.reset": [businesses, businesses.id, businesses.name],
  "merchants.approve": [merchantRegistrations, merchantRegistrations.id, merchantRegistrations.businessName], "merchants.reject": [merchantRegistrations, merchantRegistrations.id, merchantRegistrations.businessName],
  "merchants.link": [businesses, businesses.id, businesses.name, "businessId"], "merchants.unlink": [businesses, businesses.id, businesses.name, "businessId"],
  "admin.setBusinesses": [businesses, businesses.id, businesses.name, "ids"], "admin.setProducts": [products, products.id, products.name, "ids"], "admin.saveProduct": [products, products.id, products.name],
  "admin.setOffer": [offers, offers.id, offers.title], "admin.setCategory": [categories, categories.id, categories.name], "admin.deleteCategory": [categories, categories.id, categories.name],
};
type Input = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" && v ? v : undefined);

/** Nom lisible de l'élément concerné, lu avant l'opération (il peut être supprimé par elle). */
export async function auditTarget(path: string, input: Input): Promise<string | null> {
  const direct = text(input.title) ?? text(input.name) ?? text(input.labelFr) ?? text(input.reference) ?? text(input.email) ?? text(input.key);
  const lookup = LOOKUP[path];
  if (!lookup) return direct ?? null;
  const [table, id, name, key = "id"] = lookup;
  const ids = [input[key]].flat().filter((v): v is number => typeof v === "number");
  const db = await getDb();
  if (!db || !ids.length) return direct ?? null;
  const rows = await db.select({ name }).from(table).where(inArray(id, ids)).limit(3);
  const names = rows.map(r => String(r.name ?? "")).filter(Boolean).join(", ");
  return (ids.length > 3 ? `${names}… (${ids.length})` : names) || direct || null;
}

/** Valeur appliquée (état, rôle…) et motif, sans le contenu complet ni les coordonnées. */
export function auditDetail(input: Input): string | null {
  const value = text(input.action) ?? text(input.status) ?? text(input.role) ?? (typeof input.hidden === "boolean" ? (input.hidden ? "hidden" : "visible") : undefined) ?? text(input.category);
  return [value, text(input.reason) ?? text(input.rejectionReason)].filter(Boolean).join(" · ").slice(0, 255) || null;
}

export async function writeAudit(user: { id: number; name: string | null; role: string }, action: string, target: string | null, detail: string | null) {
  const db = await getDb();
  if (!db) return;
  await db.insert(auditLog).values({ userId: user.id, userName: user.name?.slice(0, 160) ?? null, role: user.role, action, target: target?.slice(0, 255) ?? null, detail });
  await db.delete(auditLog).where(lt(auditLog.createdAt, new Date(Date.now() - KEEP_MS)));
}

export async function readAudit(input: { days: number; userId?: number }) {
  const db = await getDb();
  if (!db) return { items: [], members: [] };
  const since = gte(auditLog.createdAt, new Date(Date.now() - input.days * 86_400_000));
  const [items, members] = await Promise.all([
    db.select().from(auditLog).where(and(since, input.userId ? eq(auditLog.userId, input.userId) : undefined)).orderBy(desc(auditLog.id)).limit(1000),
    db.selectDistinct({ id: auditLog.userId, name: auditLog.userName }).from(auditLog),
  ]);
  return { items, members: Array.from(new Map(members.map(m => [m.id, m])).values()) };
}
