import { and, asc, avg, count, desc, eq, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { appointments, bookingDaysOff, bookingHours, bookingServices, bookingSettings, businessItems, businessPhotos, directoryEntries, directoryReports, entryReviews, serviceRequests } from "../drizzle/schema";
import { getDb } from "./db";
import { fireAndForget, notifyAdmins, notifyUser } from "./notify";
import { assertBusinessOwner, type DirectorySubmit } from "./modules";

const need = async () => {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  return db;
};
const asNotFound = (message: string): never => { throw new TRPCError({ code: "NOT_FOUND", message }); };

/* ------------------------------ Carte et photos du commerce ------------------------------ */
export async function getBusinessMenu(businessId: number, includeHidden = false) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] as never[], photos: [] as never[] };
  const [items, photos] = await Promise.all([
    db.select().from(businessItems).where(includeHidden ? eq(businessItems.businessId, businessId) : and(eq(businessItems.businessId, businessId), eq(businessItems.available, 1))).orderBy(asc(businessItems.category), asc(businessItems.position), asc(businessItems.id)),
    db.select().from(businessPhotos).where(eq(businessPhotos.businessId, businessId)).orderBy(asc(businessPhotos.position), asc(businessPhotos.id)),
  ]);
  return { available: true as const, items, photos };
}

export type ItemInput = { id?: number; category: string; name: string; description?: string; priceLabel?: string; imageUrl?: string; available: boolean; position?: number };

export async function upsertBusinessItem(userId: number, role: string, businessId: number, item: ItemInput) {
  await assertBusinessOwner(userId, role, businessId);
  const db = await need();
  const values = { category: item.category, name: item.name, description: item.description || null, priceLabel: item.priceLabel || null, imageUrl: item.imageUrl || null, available: item.available ? 1 : 0, position: item.position ?? 0 };
  if (item.id) {
    const existing = (await db.select({ id: businessItems.id }).from(businessItems).where(and(eq(businessItems.id, item.id), eq(businessItems.businessId, businessId))).limit(1))[0] ?? asNotFound("Article introuvable");
    await db.update(businessItems).set(values).where(eq(businessItems.id, existing.id));
    return { id: existing.id };
  }
  const total = (await db.select({ n: count() }).from(businessItems).where(eq(businessItems.businessId, businessId)))[0]?.n ?? 0;
  if (total >= 300) throw new TRPCError({ code: "BAD_REQUEST", message: "Limite de 300 articles atteinte" });
  const [created] = await db.insert(businessItems).values({ businessId, ...values });
  return { id: Number((created as unknown as { insertId: number }).insertId) };
}

export async function deleteBusinessItem(userId: number, role: string, itemId: number) {
  const db = await need();
  const item = (await db.select().from(businessItems).where(eq(businessItems.id, itemId)).limit(1))[0] ?? asNotFound("Article introuvable");
  await assertBusinessOwner(userId, role, item.businessId);
  await db.delete(businessItems).where(eq(businessItems.id, itemId));
  return { ok: true as const };
}

export async function addBusinessPhoto(userId: number, role: string, businessId: number, url: string, caption?: string) {
  await assertBusinessOwner(userId, role, businessId);
  const db = await need();
  const total = (await db.select({ n: count() }).from(businessPhotos).where(eq(businessPhotos.businessId, businessId)))[0]?.n ?? 0;
  if (total >= 12) throw new TRPCError({ code: "BAD_REQUEST", message: "12 photos maximum par commerce" });
  await db.insert(businessPhotos).values({ businessId, url, caption: caption || null, position: total });
  return { ok: true as const };
}

export async function deleteBusinessPhoto(userId: number, role: string, photoId: number) {
  const db = await need();
  const photo = (await db.select().from(businessPhotos).where(eq(businessPhotos.id, photoId)).limit(1))[0] ?? asNotFound("Photo introuvable");
  await assertBusinessOwner(userId, role, photo.businessId);
  await db.delete(businessPhotos).where(eq(businessPhotos.id, photoId));
  return { ok: true as const };
}

/* ----------------------------------- Avis clients ----------------------------------- */
export async function listReviews(entryId: number) {
  const db = await getDb();
  if (!db) return { available: false as const, average: 0, count: 0, items: [] as never[] };
  const where = and(eq(entryReviews.entryId, entryId), eq(entryReviews.status, "approved"));
  const [stats, items] = await Promise.all([
    db.select({ avg: avg(entryReviews.rating), n: count() }).from(entryReviews).where(where),
    db.select({ id: entryReviews.id, authorName: entryReviews.authorName, rating: entryReviews.rating, comment: entryReviews.comment, createdAt: entryReviews.createdAt }).from(entryReviews).where(where).orderBy(desc(entryReviews.createdAt)).limit(50),
  ]);
  return { available: true as const, average: Number(Number(stats[0]?.avg ?? 0).toFixed(1)), count: stats[0]?.n ?? 0, items };
}

export async function myReview(userId: number, entryId: number) {
  const db = await getDb();
  if (!db) return null;
  return (await db.select().from(entryReviews).where(and(eq(entryReviews.entryId, entryId), eq(entryReviews.userId, userId))).limit(1))[0] ?? null;
}

export async function submitReview(user: { id: number; name: string | null }, entryId: number, rating: number, comment?: string) {
  const db = await need();
  const entry = (await db.select().from(directoryEntries).where(and(eq(directoryEntries.id, entryId), eq(directoryEntries.status, "approved"))).limit(1))[0] ?? asNotFound("Fiche introuvable");
  if (entry.ownerId === user.id) throw new TRPCError({ code: "FORBIDDEN", message: "Vous ne pouvez pas noter votre propre fiche." });
  const authorName = (user.name?.trim() || "Client").slice(0, 160);
  // Une seule note par compte et par fiche ; toute modification repasse en modération.
  await db.insert(entryReviews).values({ entryId, userId: user.id, authorName, rating, comment: comment || null, status: "pending" })
    .onDuplicateKeyUpdate({ set: { rating, comment: comment || null, authorName, status: "pending" } });
  fireAndForget(notifyAdmins("Nouvel avis à modérer", `${entry.title} — ${rating}/5${comment ? ` : ${comment.slice(0, 200)}` : ""}`), "admin: new review");
  return { status: "pending" as const };
}

export async function pendingReviews() {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] as never[] };
  const items = await db.select({ review: entryReviews, entryTitle: directoryEntries.title }).from(entryReviews).leftJoin(directoryEntries, eq(directoryEntries.id, entryReviews.entryId)).where(eq(entryReviews.status, "pending")).orderBy(asc(entryReviews.createdAt)).limit(100);
  return { available: true as const, items };
}

export async function moderateReview(id: number, action: "approved" | "rejected") {
  const db = await need();
  const review = (await db.select().from(entryReviews).where(eq(entryReviews.id, id)).limit(1))[0] ?? asNotFound("Avis introuvable");
  await db.update(entryReviews).set({ status: action }).where(eq(entryReviews.id, id));
  const entry = (await db.select().from(directoryEntries).where(eq(directoryEntries.id, review.entryId)).limit(1))[0];
  if (action === "approved" && review.status !== "approved" && entry?.ownerId) fireAndForget(notifyUser(entry.ownerId, { title: "Nouvel avis client", body: `${entry.title} — ${review.rating}/5`, url: `/pro`, kind: "review" }), "owner: review");
  fireAndForget(notifyUser(review.userId, { title: action === "approved" ? "Avis publié" : "Avis refusé", body: entry?.title ?? "", kind: "review" }), "author: review");
  return { ok: true as const };
}

/* ------------------------- Modifier / supprimer ses propres fiches ------------------------- */
async function ownEntry(userId: number, role: string, id: number) {
  const db = await need();
  const entry = (await db.select().from(directoryEntries).where(eq(directoryEntries.id, id)).limit(1))[0] ?? asNotFound("Fiche introuvable");
  if (role !== "admin" && entry.ownerId !== userId) throw new TRPCError({ code: "FORBIDDEN", message: "Cette fiche ne vous appartient pas" });
  return { db, entry };
}

/** Modifie une fiche. Le propriétaire qui modifie une fiche publiée la renvoie en modération (rien ne contourne la validation). */
export async function updateOwnEntry(userId: number, role: string, id: number, input: Omit<DirectorySubmit, "vertical">) {
  const { db, entry } = await ownEntry(userId, role, id);
  const needsReview = role !== "admin" && entry.status === "approved";
  await db.update(directoryEntries).set({
    title: input.title, summary: input.summary || null, description: input.description || null, address: input.address || null, city: input.city || null, priceLabel: input.priceLabel || null,
    contactName: input.contactName || null, contactPhone: input.contactPhone, contactWhatsapp: input.contactWhatsapp || null, imageUrls: JSON.stringify(input.images ?? []), attributes: JSON.stringify(input.attributes ?? {}),
    ...(needsReview || entry.status === "rejected" ? { status: "pending" as const, rejectionReason: null } : {}),
  }).where(eq(directoryEntries.id, id));
  if (needsReview || entry.status === "rejected") fireAndForget(notifyAdmins("Fiche modifiée à re-valider", `${input.title} (${entry.vertical})`), "admin: entry updated");
  return { ok: true as const, status: needsReview || entry.status === "rejected" ? ("pending" as const) : entry.status };
}

/** Supprime la fiche ; si elle a un historique (rendez-vous, demandes), elle est seulement retirée du site. */
export async function removeOwnEntry(userId: number, role: string, id: number) {
  const { db, entry } = await ownEntry(userId, role, id);
  const history = (await db.select({ n: count() }).from(appointments).where(eq(appointments.entryId, id)))[0]?.n ?? 0;
  const requests = (await db.select({ n: count() }).from(serviceRequests).where(eq(serviceRequests.entryId, id)))[0]?.n ?? 0;
  if (history + requests > 0) {
    await db.update(directoryEntries).set({ status: "unavailable" }).where(eq(directoryEntries.id, id));
    return { deleted: false as const };
  }
  await db.transaction(async tx => {
    await tx.delete(entryReviews).where(eq(entryReviews.entryId, id));
    await tx.delete(directoryReports).where(eq(directoryReports.entryId, id));
    await tx.delete(bookingSettings).where(eq(bookingSettings.entryId, id));
    await tx.delete(bookingServices).where(eq(bookingServices.entryId, id));
    await tx.delete(bookingHours).where(eq(bookingHours.entryId, id));
    await tx.delete(bookingDaysOff).where(eq(bookingDaysOff.entryId, id));
    await tx.delete(directoryEntries).where(eq(directoryEntries.id, entry.id));
  });
  return { deleted: true as const };
}

export const entryIdsOf = async (ids: number[]) => (ids.length ? (await (await need()).select({ id: directoryEntries.id }).from(directoryEntries).where(inArray(directoryEntries.id, ids))).map(r => r.id) : []);
