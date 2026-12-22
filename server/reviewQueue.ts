import { and, count, desc, eq, gte, inArray, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { auditLog, directoryEntries, directoryReports, entryReviews, listings, newsSubmissions, projects, reports, serviceRequests, users } from "../drizzle/schema";
import { getDb } from "./db";
import { notifyUsers } from "./notify";

/* File de travail du modérateur (08.14) et revue d'un contenu (08.15). */
export const REVIEW_KINDS = ["entry", "property", "offer", "review", "news", "project"] as const;
export type ReviewKind = (typeof REVIEW_KINDS)[number];
const DAY = 86_400_000;
async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  return db;
}
const list = (json: string | null) => { try { const v = JSON.parse(json ?? "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x) : []; } catch { return []; } };
const dict = (json: string | null) => { try { const v = JSON.parse(json ?? "{}"); return v && typeof v === "object" ? (v as Record<string, string>) : {}; } catch { return {}; } };

/** Tout ce qui attend une décision, du plus ancien au plus récent. */
export async function reviewQueue(userId: number) {
  const db = await database(); const today = new Date(new Date().setHours(0, 0, 0, 0)); const yesterday = new Date(today.getTime() - DAY);
  const [entries, properties, offers, reviews, news, works, done, doneBefore, openA, openB] = await Promise.all([
    db.select({ id: directoryEntries.id, title: directoryEntries.title, type: directoryEntries.vertical, source: directoryEntries.contactName, at: directoryEntries.updatedAt }).from(directoryEntries).where(eq(directoryEntries.status, "pending")).limit(200),
    db.select({ id: listings.id, title: listings.title, source: listings.contactName, at: listings.createdAt }).from(listings).where(eq(listings.status, "pending")).limit(200),
    db.select({ id: serviceRequests.id, title: serviceRequests.message, source: serviceRequests.name, payload: serviceRequests.payload, at: serviceRequests.createdAt }).from(serviceRequests).where(and(eq(serviceRequests.kind, "offer_publication"), inArray(serviceRequests.status, ["pending", "contacted"]))).limit(200),
    db.select({ id: entryReviews.id, title: directoryEntries.title, source: entryReviews.authorName, at: entryReviews.createdAt }).from(entryReviews).leftJoin(directoryEntries, eq(directoryEntries.id, entryReviews.entryId)).where(eq(entryReviews.status, "pending")).limit(200),
    db.select({ id: newsSubmissions.id, title: newsSubmissions.title, source: newsSubmissions.sourceName, at: newsSubmissions.createdAt }).from(newsSubmissions).where(eq(newsSubmissions.status, "pending")).limit(200),
    db.select({ id: projects.id, title: projects.title, source: projects.contactName, at: projects.createdAt }).from(projects).where(eq(projects.moderationStatus, "pending")).limit(200),
    db.select({ n: count() }).from(auditLog).where(and(eq(auditLog.userId, userId), gte(auditLog.createdAt, today))),
    db.select({ n: count() }).from(auditLog).where(and(eq(auditLog.userId, userId), gte(auditLog.createdAt, yesterday))),
    db.select({ id: directoryReports.id, reason: directoryReports.reason, title: directoryEntries.title, at: directoryReports.createdAt }).from(directoryReports).leftJoin(directoryEntries, eq(directoryEntries.id, directoryReports.entryId)).where(eq(directoryReports.status, "open")).orderBy(desc(directoryReports.id)).limit(50),
    db.select({ id: reports.id, reason: reports.reason, title: listings.title, at: reports.createdAt }).from(reports).leftJoin(listings, eq(listings.id, reports.listingId)).where(eq(reports.status, "open")).orderBy(desc(reports.id)).limit(50),
  ]);
  const items = [
    ...entries.map(x => ({ kind: "entry" as ReviewKind, id: x.id, title: x.title, type: x.type as string | null, source: x.source, at: x.at })),
    ...properties.map(x => ({ kind: "property" as ReviewKind, id: x.id, title: x.title, type: null, source: x.source, at: x.at })),
    ...offers.map(x => ({ kind: "offer" as ReviewKind, id: x.id, title: dict(x.payload).title || x.source, type: null, source: x.source, at: x.at })),
    ...reviews.map(x => ({ kind: "review" as ReviewKind, id: x.id, title: x.title ?? "—", type: null, source: x.source, at: x.at })),
    ...news.map(x => ({ kind: "news" as ReviewKind, id: x.id, title: x.title, type: null, source: x.source, at: x.at })),
    ...works.map(x => ({ kind: "project" as ReviewKind, id: x.id, title: x.title, type: null, source: x.source, at: x.at })),
  ].sort((a, b) => +a.at - +b.at).map(x => ({ ...x, urgent: Date.now() - +x.at > DAY }));
  const open = [...openA, ...openB].sort((a, b) => +b.at - +a.at); const doneToday = Number(done[0]?.n ?? 0);
  return { items, doneToday, doneYesterday: Number(doneBefore[0]?.n ?? 0) - doneToday, reports: { open: open.length, latest: open.slice(0, 3).map((r, i) => ({ key: i, reason: r.reason, title: r.title })) } };
}

type Field = [key: string, value: string];
/** Un contenu à vérifier, sous la même forme quel que soit son type. `null` : déjà traité ou supprimé. */
export async function reviewItem(kind: Exclude<ReviewKind, "offer">, id: number) {
  const db = await database();
  const filled = (o: Record<string, unknown>): Field[] => Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => [k, String(v)]);
  let item: { title: string; type: string | null; text: string | null; images: string[]; fields: Field[]; attributes: Field[]; at: Date; ownerId: number | null; link?: string } | null = null;
  if (kind === "entry") {
    const x = (await db.select().from(directoryEntries).where(and(eq(directoryEntries.id, id), eq(directoryEntries.status, "pending"))).limit(1))[0];
    if (x) item = { title: x.title, type: x.vertical, text: [x.summary, x.description].filter(Boolean).join("\n\n"), images: list(x.imageUrls), at: x.updatedAt, ownerId: x.ownerId, fields: filled({ price: x.priceLabel, address: x.address, city: x.city, contact: x.contactName, phone: x.contactPhone, whatsapp: x.contactWhatsapp }), attributes: filled(dict(x.attributes)) };
  } else if (kind === "property") {
    const x = (await db.select().from(listings).where(and(eq(listings.id, id), eq(listings.status, "pending"))).limit(1))[0];
    if (x) item = { title: x.title, type: x.transactionType, text: x.description, images: list(x.imageUrls), at: x.createdAt, ownerId: x.ownerId, fields: filled({ price: x.price && `${x.price} ${x.currency}`, propertyType: x.propertyType, surface: x.surfaceArea && `${Number(x.surfaceArea)} m²`, land: x.landArea && `${Number(x.landArea)} m²`, bedrooms: x.bedrooms, bathrooms: x.bathrooms, city: [x.neighborhood, x.city].filter(Boolean).join(", "), address: x.address, contact: x.contactName, phone: x.contactPhone, whatsapp: x.contactWhatsapp }), attributes: [] };
  } else if (kind === "review") {
    const x = (await db.select({ r: entryReviews, title: directoryEntries.title }).from(entryReviews).leftJoin(directoryEntries, eq(directoryEntries.id, entryReviews.entryId)).where(and(eq(entryReviews.id, id), eq(entryReviews.status, "pending"))).limit(1))[0];
    if (x) item = { title: x.title ?? "—", type: null, text: x.r.comment, images: [], at: x.r.createdAt, ownerId: x.r.userId, fields: filled({ rating: `${x.r.rating} / 5`, contact: x.r.authorName }), attributes: [] };
  } else if (kind === "news") {
    const x = (await db.select().from(newsSubmissions).where(and(eq(newsSubmissions.id, id), eq(newsSubmissions.status, "pending"))).limit(1))[0];
    if (x) item = { title: x.title, type: x.network, text: x.summary, images: x.mediaType === "photo" && x.mediaUrl ? [x.mediaUrl] : [], at: x.createdAt, ownerId: x.submitterId, link: x.originalPostUrl, fields: filled({ source: x.sourceName, contact: [x.submitterName, x.submitterContact].filter(Boolean).join(" · "), city: x.location }), attributes: [] };
  } else {
    const x = (await db.select().from(projects).where(and(eq(projects.id, id), eq(projects.moderationStatus, "pending"))).limit(1))[0];
    if (x) item = { title: x.title, type: x.category, text: [x.shortDescription, x.description, x.objectives, x.requirements].filter(Boolean).join("\n\n"), images: list(x.images), at: x.createdAt, ownerId: x.ownerId, fields: filled({ city: x.location, contact: x.contactName, phone: x.contactPhone, email: x.contactEmail }), attributes: [] };
  }
  if (!item) return null;
  const { ownerId, ...rest } = item;
  const author = ownerId ? (await db.select({ name: users.name, since: users.createdAt }).from(users).where(eq(users.id, ownerId)).limit(1))[0] : undefined;
  let history = null;
  if (ownerId && author) {
    const [e, p] = await Promise.all([
      db.select({ id: directoryEntries.id, status: directoryEntries.status }).from(directoryEntries).where(eq(directoryEntries.ownerId, ownerId)),
      db.select({ id: listings.id, status: listings.status }).from(listings).where(eq(listings.ownerId, ownerId)),
    ]);
    const all = [...e, ...p]; const n = (...s: string[]) => all.filter(x => s.includes(x.status)).length;
    const [ra, rb] = await Promise.all([
      e.length ? db.select({ n: count() }).from(directoryReports).where(and(eq(directoryReports.status, "open"), inArray(directoryReports.entryId, e.map(x => x.id)))) : [],
      p.length ? db.select({ n: count() }).from(reports).where(and(eq(reports.status, "open"), inArray(reports.listingId, p.map(x => x.id)))) : [],
    ]);
    history = { name: author.name, since: author.since, published: n("approved", "sold", "rented", "expired"), rejected: n("rejected"), reports: Number(ra[0]?.n ?? 0) + Number(rb[0]?.n ?? 0) };
  }
  return { ...rest, history };
}

/** Demande l'avis des super administrateurs ; le contenu reste en attente. */
export async function escalate(from: { id: number; name: string | null }, input: { kind: ReviewKind; id: number; title: string; note?: string }) {
  const db = await database();
  const admins = await db.select({ id: users.id }).from(users).where(or(eq(users.role, "admin")));
  await notifyUsers(admins.map(a => a.id).filter(id => id !== from.id), { title: "Un modérateur demande votre avis", body: `${from.name ?? "Un modérateur"} : « ${input.title} »${input.note ? ` — ${input.note}` : ""}`, url: `/admin/revue/${input.kind}/${input.id}`, kind: "escalation" });
  return { ok: true as const };
}
