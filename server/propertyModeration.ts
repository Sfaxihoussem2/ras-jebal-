import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { listings, reports, users } from "../drizzle/schema";
import { getDb } from "./db";
import { fireAndForget, notifyUser } from "./notify";

const parseImages = (value: string | null): string[] => {
  try { const v = JSON.parse(value ?? "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; }
};

/** Annonces immobilières en attente, les plus anciennes d'abord. L'adresse exacte n'est montrée qu'à la modération. */
export async function pendingProperties() {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] };
  const rows = await db.select({ listing: listings, ownerName: users.name, ownerEmail: users.email }).from(listings)
    .leftJoin(users, eq(users.id, listings.ownerId)).where(eq(listings.status, "pending")).orderBy(asc(listings.createdAt)).limit(100);
  return { available: true as const, items: rows.map(({ listing: { imageUrls, ...rest }, ownerName, ownerEmail }) => ({ ...rest, images: parseImages(imageUrls), ownerName, ownerEmail })) };
}

export async function moderateProperty(id: number, action: "approved" | "rejected", reason?: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const row = (await db.select({ title: listings.title, ownerId: listings.ownerId }).from(listings).where(eq(listings.id, id)).limit(1))[0];
  if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Annonce introuvable" });
  // La condition sur l'état évite que deux modérateurs traitent la même annonce, et de republier un bien vendu.
  const [result] = await db.update(listings).set({ status: action, publishedAt: action === "approved" ? new Date() : null }).where(and(eq(listings.id, id), eq(listings.status, "pending")));
  if (!result.affectedRows) throw new TRPCError({ code: "CONFLICT", message: "Cette annonce a déjà été traitée." });
  const body = action === "approved" ? `Votre annonce « ${row.title} » est publiée.` : `Votre annonce « ${row.title} » a été refusée${reason ? ` : ${reason}` : "."}`;
  fireAndForget(notifyUser(row.ownerId, { title: action === "approved" ? "Annonce publiée" : "Annonce refusée", body, url: action === "approved" ? `/immobilier/${id}` : "/immobilier/ajouter", kind: "moderation" }, { email: true }), "owner: property moderation");
  return { ok: true };
}

/** Signalements ouverts sur des annonces immobilières, les plus récents d'abord. */
export async function openPropertyReports() {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] };
  const items = await db.select({ report: reports, title: listings.title, status: listings.status, contactPhone: listings.contactPhone }).from(reports)
    .leftJoin(listings, eq(listings.id, reports.listingId)).where(eq(reports.status, "open")).orderBy(desc(reports.createdAt)).limit(100);
  return { available: true as const, items };
}

export async function resolvePropertyReport(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.update(reports).set({ status: "resolved" }).where(eq(reports.id, id));
  return { ok: true };
}

/** Retire une annonce du site et classe tous ses signalements ouverts. */
export async function withdrawProperty(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const row = (await db.select({ title: listings.title, ownerId: listings.ownerId, status: listings.status }).from(listings).where(eq(listings.id, id)).limit(1))[0];
  if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Annonce introuvable" });
  await db.transaction(async tx => {
    await tx.update(listings).set({ status: "unavailable", publishedAt: null }).where(eq(listings.id, id));
    await tx.update(reports).set({ status: "resolved" }).where(and(eq(reports.listingId, id), eq(reports.status, "open")));
  });
  if (row.status !== "unavailable") fireAndForget(notifyUser(row.ownerId, { title: "Annonce retirée", body: `Votre annonce « ${row.title} » a été retirée du site par la modération.`, url: "/contact", kind: "moderation" }, { email: true }), "owner: property withdrawn");
  return { ok: true };
}
