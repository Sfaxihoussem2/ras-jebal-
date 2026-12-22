import { and, count, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { randomBytes } from "node:crypto";
import {
  alertSubscriptions, businessEvents, businessPhotos, businessOwners, businesses, directoryEntries, directoryReports,
  favorites, louageReports, merchantRegistrations, practicalData, serviceRequests, taxiRides, transportDrivers, users,
} from "../drizzle/schema";
import { registrationDetails } from "../shared/registration";
import { getDb } from "./db";
import { fireAndForget, louageTopic, notifyAdmins, notifyAlertSubscribers, notifyUser, notifyUsers } from "./notify";

const unavailable = { available: false as const, items: [] as never[] };
const ref = (prefix: string) => `${prefix}-${randomBytes(4).toString("hex").toUpperCase()}`;
export const slugify = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 150) || "entree";
const parseJson = <T,>(value: string | null | undefined, fallback: T): T => { try { return value ? (JSON.parse(value) as T) : fallback; } catch { return fallback; } };

export function shapeEntry(row: typeof directoryEntries.$inferSelect) {
  return { ...row, images: parseJson<string[]>(row.imageUrls, []), attrs: parseJson<Record<string, string>>(row.attributes, {}) };
}

/** Forme publique d'une fiche : sans identifiant de compte ni motif de refus internes. */
export function publicEntry(row: typeof directoryEntries.$inferSelect) {
  const { ownerId: _ownerId, rejectionReason: _reason, ...rest } = shapeEntry(row);
  return rest;
}

/* ------------------------------ Annuaires ------------------------------ */
export type DirectoryListInput = { vertical: string; q?: string; filters?: Record<string, string>; page: number; pageSize: number };

export async function listDirectory(input: DirectoryListInput) {
  const db = await getDb();
  if (!db) return { ...unavailable, total: 0 };
  const now = new Date();
  const where = [
    eq(directoryEntries.vertical, input.vertical),
    eq(directoryEntries.status, "approved"),
    or(sql`${directoryEntries.expiresAt} IS NULL`, sql`${directoryEntries.expiresAt} >= ${now}`)!,
  ];
  if (input.q) { const q = `%${input.q}%`; where.push(or(like(directoryEntries.title, q), like(directoryEntries.summary, q), like(directoryEntries.city, q), like(directoryEntries.attributes, q))!); }
  for (const [key, value] of Object.entries(input.filters ?? {})) {
    if (!value || !/^[a-zA-Z0-9_]{1,40}$/.test(key)) continue;
    where.push(like(directoryEntries.attributes, `%"${key}":"${value.replace(/[%"\\]/g, "")}"%`));
  }
  const filter = and(...where);
  const [rows, total] = await Promise.all([
    db.select().from(directoryEntries).where(filter)
      .orderBy(desc(directoryEntries.featured), desc(directoryEntries.createdAt))
      .limit(input.pageSize).offset((input.page - 1) * input.pageSize),
    db.select({ value: count() }).from(directoryEntries).where(filter),
  ]);
  return { available: true as const, items: rows.map(publicEntry), total: total[0]?.value ?? 0 };
}

export async function getDirectoryEntry(slug: string) {
  const db = await getDb();
  if (!db) return null;
  const row = (await db.select().from(directoryEntries).where(and(eq(directoryEntries.slug, slug), eq(directoryEntries.status, "approved"))).limit(1))[0];
  return row ? publicEntry(row) : null;
}

export type DirectorySubmit = {
  vertical: string; title: string; summary?: string; description?: string; address?: string; city?: string; priceLabel?: string;
  contactName?: string; contactPhone: string; contactWhatsapp?: string; images?: string[]; attributes?: Record<string, string>; expiresInDays?: number;
};

export async function submitDirectoryEntry(ownerId: number | null, input: DirectorySubmit) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const slug = `${slugify(input.title)}-${randomBytes(3).toString("hex")}`;
  const expiresAt = input.expiresInDays ? new Date(Date.now() + input.expiresInDays * 86_400_000) : null;
  await db.insert(directoryEntries).values({
    vertical: input.vertical, slug, title: input.title, summary: input.summary || null, description: input.description || null,
    address: input.address || null, city: input.city || null, priceLabel: input.priceLabel || null, contactName: input.contactName || null,
    contactPhone: input.contactPhone, contactWhatsapp: input.contactWhatsapp || null, imageUrls: JSON.stringify(input.images ?? []),
    attributes: JSON.stringify(input.attributes ?? {}), ownerId, expiresAt, status: "pending",
  });
  fireAndForget(notifyAdmins("Nouvelle fiche à valider", `${input.title} (${input.vertical}) — ${input.contactPhone}`), "admin: new entry");
  return { slug, status: "pending" as const };
}

export async function reportDirectoryEntry(entryId: number, reporterEmail: string | undefined, reason: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.insert(directoryReports).values({ entryId, reporterEmail: reporterEmail || null, reason });
  fireAndForget(notifyAdmins("Fiche signalée", reason.slice(0, 300)), "admin: report");
  return { ok: true };
}

export async function getMyDirectoryEntries(ownerId: number) {
  const db = await getDb();
  if (!db) return unavailable;
  const rows = await db.select().from(directoryEntries).where(eq(directoryEntries.ownerId, ownerId)).orderBy(desc(directoryEntries.createdAt));
  return { available: true as const, items: rows.map(shapeEntry) };
}

export async function listDirectoryForModerator(status?: "pending" | "approved" | "rejected" | "expired" | "unavailable") {
  const db = await getDb();
  if (!db) return unavailable;
  const rows = await db.select().from(directoryEntries).where(status ? eq(directoryEntries.status, status) : undefined).orderBy(desc(directoryEntries.createdAt)).limit(200);
  return { available: true as const, items: rows.map(shapeEntry) };
}

/** Tous les événements proposés (08.08), quel que soit leur état. */
export async function eventsForModerator() {
  const db = await getDb();
  if (!db) return [];
  return (await db.select().from(directoryEntries).where(eq(directoryEntries.vertical, "events")).orderBy(desc(directoryEntries.createdAt)).limit(1000)).map(shapeEntry);
}
export async function entryForAdmin(id: number) {
  const row = (await (await getDb())?.select().from(directoryEntries).where(eq(directoryEntries.id, id)).limit(1))?.[0];
  return row ? shapeEntry(row) : null;
}

export async function moderateDirectoryEntry(id: number, action: "approved" | "rejected" | "unavailable", reason?: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const entry = (await db.select().from(directoryEntries).where(eq(directoryEntries.id, id)).limit(1))[0];
  if (!entry) throw new TRPCError({ code: "NOT_FOUND", message: "Fiche introuvable" });
  const firstPublication = action === "approved" && !entry.publishedAt;
  await db.update(directoryEntries).set({ status: action, rejectionReason: action === "rejected" ? reason ?? null : null, publishedAt: action === "approved" ? entry.publishedAt ?? new Date() : null }).where(eq(directoryEntries.id, id));
  const link = `/pro`;
  if (entry.ownerId && action !== entry.status) {
    const body = action === "approved" ? `Votre fiche « ${entry.title} » est publiée.` : action === "rejected" ? `Votre fiche « ${entry.title} » a été refusée${reason ? ` : ${reason}` : "."}` : `Votre fiche « ${entry.title} » a été retirée.`;
    fireAndForget(notifyUser(entry.ownerId, { title: action === "approved" ? "Fiche publiée" : action === "rejected" ? "Fiche refusée" : "Fiche retirée", body, url: link, kind: "moderation" }, { email: true }), "owner: moderation");
  }
  if (firstPublication && entry.vertical === "jobs") {
    fireAndForget(notifyAlertSubscribers("emploi", { title: `Nouvelle offre d'emploi : ${entry.title}`, body: [entry.attributes ? parseJson<Record<string, string>>(entry.attributes, {}).company : null, entry.city].filter(Boolean).join(" · ") || "Une offre vient d'être publiée à Ras Jebel.", url: `/emploi/${entry.slug}`, kind: "job" }), "alerts: jobs");
  }
  return { ok: true };
}

export async function setPremium(id: number, days: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.update(directoryEntries).set({ featured: days > 0 ? 1 : 0, premiumUntil: days > 0 ? new Date(Date.now() + days * 86_400_000) : null }).where(eq(directoryEntries.id, id));
  return { ok: true };
}

export async function openReportsForModerator() {
  const db = await getDb();
  if (!db) return unavailable;
  const rows = await db.select({ report: directoryReports, title: directoryEntries.title, slug: directoryEntries.slug })
    .from(directoryReports).leftJoin(directoryEntries, eq(directoryEntries.id, directoryReports.entryId)).where(eq(directoryReports.status, "open")).orderBy(desc(directoryReports.createdAt)).limit(100);
  return { available: true as const, items: rows };
}

export async function resolveReport(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.update(directoryReports).set({ status: "resolved" }).where(eq(directoryReports.id, id));
  return { ok: true };
}

export async function expireOldEntries() {
  const db = await getDb();
  if (!db) return;
  const now = new Date();
  await db.update(directoryEntries).set({ status: "expired" }).where(and(eq(directoryEntries.status, "approved"), sql`${directoryEntries.expiresAt} IS NOT NULL AND ${directoryEntries.expiresAt} < ${now}`));
  // La mise en avant premium prend fin automatiquement à sa date d'échéance.
  await db.update(directoryEntries).set({ featured: 0 }).where(and(eq(directoryEntries.featured, 1), sql`${directoryEntries.premiumUntil} IS NOT NULL AND ${directoryEntries.premiumUntil} < ${now}`));
}

/* ------------------------------ Demandes ------------------------------ */
export type RequestInput = { kind: string; entryId?: number; businessId?: number; name: string; phone: string; email?: string; preferredDate?: string; message?: string; payload?: Record<string, string> };

export async function createServiceRequest(userId: number | null, input: RequestInput) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const reference = ref("RJ");
  await db.insert(serviceRequests).values({
    reference, kind: input.kind, entryId: input.entryId ?? null, businessId: input.businessId ?? null, userId, name: input.name, phone: input.phone,
    email: input.email || null, preferredDate: input.preferredDate || null, message: input.message || null, payload: JSON.stringify(input.payload ?? {}),
  });
  let target: { phone: string | null; whatsapp: string | null; title: string } | null = null;
  if (input.entryId) {
    const e = (await db.select().from(directoryEntries).where(eq(directoryEntries.id, input.entryId)).limit(1))[0];
    if (e) target = { phone: e.contactPhone, whatsapp: e.contactWhatsapp, title: e.title };
  } else if (input.businessId) {
    const b = (await db.select().from(businesses).where(eq(businesses.id, input.businessId)).limit(1))[0];
    if (b) target = { phone: b.phone, whatsapp: b.whatsapp, title: b.name };
  }
  fireAndForget(notifyRequestRecipients({ reference, kind: input.kind, name: input.name, phone: input.phone, preferredDate: input.preferredDate, entryId: input.entryId ?? null, businessId: input.businessId ?? null }), "pro: new request");
  return { reference, target };
}

const REQUEST_LABELS: Record<string, string> = {
  application: "candidature", car_rental: "demande de location", visit: "demande de visite", quote: "demande de devis", date_booking: "réservation de date",
  fitting: "essayage", stay: "demande de séjour", beauty_booking: "réservation", appointment: "demande de rendez-vous", contact_seller: "message d'un acheteur",
  event_signup: "inscription", cv: "dépôt de CV", premium: "demande premium", contact: "message de contact",
};

/** Prévient le propriétaire de la fiche ciblée (app + push + e-mail) ; sans propriétaire, prévient l'équipe. */
async function notifyRequestRecipients(req: { reference: string; kind: string; name: string; phone: string; preferredDate?: string; entryId: number | null; businessId: number | null }) {
  const db = await getDb();
  if (!db) return;
  const label = REQUEST_LABELS[req.kind] ?? req.kind;
  let title = `Nouvelle ${label}`;
  const recipients: number[] = [];
  if (req.entryId) {
    const entry = (await db.select().from(directoryEntries).where(eq(directoryEntries.id, req.entryId)).limit(1))[0];
    if (entry) { title = `Nouvelle ${label} — ${entry.title}`; if (entry.ownerId) recipients.push(entry.ownerId); }
  } else if (req.businessId) {
    const business = (await db.select({ name: businesses.name }).from(businesses).where(eq(businesses.id, req.businessId)).limit(1))[0];
    if (business) title = `Nouvelle ${label} — ${business.name}`;
    (await db.select({ userId: businessOwners.userId }).from(businessOwners).where(eq(businessOwners.businessId, req.businessId))).forEach(o => recipients.push(o.userId));
  }
  const body = `${req.name} · ${req.phone}${req.preferredDate ? ` · ${req.preferredDate}` : ""} (réf. ${req.reference})`;
  if (recipients.length) await notifyUsers(recipients, { title, body, url: "/pro/demandes", kind: "request" }, { email: true });
  else await notifyAdmins(title, body);
}

/** Demandes reçues par les fiches et commerces de l'utilisateur. */
export async function requestsForOwner(userId: number) {
  const db = await getDb();
  if (!db) return unavailable;
  const entries = await db.select({ id: directoryEntries.id, title: directoryEntries.title }).from(directoryEntries).where(eq(directoryEntries.ownerId, userId));
  const links = await db.select({ businessId: businessOwners.businessId, name: businesses.name }).from(businessOwners).leftJoin(businesses, eq(businesses.id, businessOwners.businessId)).where(eq(businessOwners.userId, userId));
  const entryIds = entries.map(e => e.id); const businessIds = links.map(l => l.businessId);
  if (!entryIds.length && !businessIds.length) return { available: true as const, items: [] as never[] };
  const filters = [entryIds.length ? inArray(serviceRequests.entryId, entryIds) : undefined, businessIds.length ? inArray(serviceRequests.businessId, businessIds) : undefined].filter(Boolean) as any[];
  const rows = await db.select().from(serviceRequests).where(or(...filters)).orderBy(desc(serviceRequests.createdAt)).limit(200);
  return { available: true as const, items: rows.map(r => ({ ...r, data: parseJson<Record<string, string>>(r.payload, {}), target: entries.find(e => e.id === r.entryId)?.title ?? links.find(l => l.businessId === r.businessId)?.name ?? "" })) };
}

export async function setOwnedRequestStatus(userId: number, role: string, id: number, status: "pending" | "contacted" | "confirmed" | "closed") {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const owned = await requestsForOwner(userId);
  if (role !== "admin" && !owned.items.some((r: any) => r.id === id)) throw new TRPCError({ code: "FORBIDDEN", message: "Cette demande ne concerne aucune de vos fiches" });
  await db.update(serviceRequests).set({ status }).where(eq(serviceRequests.id, id));
  return { ok: true as const };
}

export async function getMyRequests(userId: number) {
  const db = await getDb();
  if (!db) return unavailable;
  const rows = await db.select().from(serviceRequests).where(eq(serviceRequests.userId, userId)).orderBy(desc(serviceRequests.createdAt)).limit(100);
  return { available: true as const, items: rows.map(r => ({ ...r, data: parseJson<Record<string, string>>(r.payload, {}) })) };
}

export async function listRequestsForModerator(kind?: string, status?: "pending" | "contacted" | "confirmed" | "closed") {
  const db = await getDb();
  if (!db) return unavailable;
  const filters = [kind ? eq(serviceRequests.kind, kind) : undefined, status ? eq(serviceRequests.status, status) : undefined].filter(Boolean) as any[];
  const rows = await db.select().from(serviceRequests).where(filters.length ? and(...filters) : undefined).orderBy(desc(serviceRequests.createdAt)).limit(200);
  return { available: true as const, items: rows.map(r => ({ ...r, data: parseJson<Record<string, string>>(r.payload, {}) })) };
}

export async function setRequestStatus(id: number, status: "pending" | "contacted" | "confirmed" | "closed") {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.update(serviceRequests).set({ status }).where(eq(serviceRequests.id, id));
  return { ok: true };
}

/* ------------------------- Favoris, alertes, profil ------------------------- */
export async function toggleFavorite(userId: number, targetType: string, targetRef: string, label?: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const existing = (await db.select().from(favorites).where(and(eq(favorites.userId, userId), eq(favorites.targetType, targetType), eq(favorites.targetRef, targetRef))).limit(1))[0];
  if (existing) { await db.delete(favorites).where(eq(favorites.id, existing.id)); return { favorite: false }; }
  await db.insert(favorites).values({ userId, targetType, targetRef, label: label ?? null });
  return { favorite: true };
}

export async function listFavorites(userId: number) {
  const db = await getDb();
  if (!db) return unavailable;
  return { available: true as const, items: await db.select().from(favorites).where(eq(favorites.userId, userId)).orderBy(desc(favorites.createdAt)) };
}

export async function listAlerts(userId: number) {
  const db = await getDb();
  if (!db) return unavailable;
  return { available: true as const, items: await db.select().from(alertSubscriptions).where(eq(alertSubscriptions.userId, userId)).orderBy(desc(alertSubscriptions.createdAt)) };
}

export async function deleteAlert(userId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.delete(alertSubscriptions).where(and(eq(alertSubscriptions.id, id), eq(alertSubscriptions.userId, userId)));
  return { ok: true };
}

/* ------------------------------ Transport ------------------------------ */
const toNum = (v: string | number | null | undefined) => (v === null || v === undefined ? null : Number(v));
export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export async function getPracticalData<T>(key: string, fallback: T): Promise<T> {
  const db = await getDb();
  if (!db) return fallback;
  const row = (await db.select().from(practicalData).where(eq(practicalData.key, key)).limit(1))[0];
  return row ? parseJson<T>(row.payload, fallback) : fallback;
}

export async function setPracticalData(key: string, payload: unknown, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const json = JSON.stringify(payload);
  await db.insert(practicalData).values({ key, payload: json, updatedBy: userId }).onDuplicateKeyUpdate({ set: { payload: json, updatedBy: userId } });
  return { ok: true };
}

export async function registerDriver(userId: number, input: { kind: "taxi" | "louage"; name: string; phone: string; plate?: string; line?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const existing = (await db.select().from(transportDrivers).where(eq(transportDrivers.userId, userId)).limit(1))[0];
  if (existing) { await db.update(transportDrivers).set({ ...input, plate: input.plate ?? null, line: input.line ?? null }).where(eq(transportDrivers.id, existing.id)); return { status: existing.status }; }
  await db.insert(transportDrivers).values({ userId, ...input, plate: input.plate ?? null, line: input.line ?? null });
  fireAndForget(notifyAdmins("Nouveau chauffeur à valider", `${input.name} (${input.kind}) — ${input.phone}`), "admin: new driver");
  return { status: "pending" as const };
}

export async function getMyDriver(userId: number) {
  const db = await getDb();
  if (!db) return null;
  return (await db.select().from(transportDrivers).where(eq(transportDrivers.userId, userId)).limit(1))[0] ?? null;
}

export async function listDriversForAdmin() {
  const db = await getDb();
  if (!db) return unavailable;
  return { available: true as const, items: await db.select().from(transportDrivers).orderBy(desc(transportDrivers.createdAt)) };
}

export async function setDriverStatus(id: number, status: "approved" | "suspended" | "pending") {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const driver = (await db.select().from(transportDrivers).where(eq(transportDrivers.id, id)).limit(1))[0];
  await db.update(transportDrivers).set({ status }).where(eq(transportDrivers.id, id));
  if (driver && driver.status !== status && status !== "pending") fireAndForget(notifyUser(driver.userId, { title: status === "approved" ? "Profil chauffeur validé" : "Profil chauffeur suspendu", body: status === "approved" ? "Vous pouvez maintenant utiliser l'espace chauffeur." : "Contactez l'administration pour plus d'informations.", url: "/transport/chauffeur", kind: "driver" }), "driver: status");
  return { ok: true };
}

async function approvedDriverOf(userId: number, kind: "taxi" | "louage") {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const d = (await db.select().from(transportDrivers).where(and(eq(transportDrivers.userId, userId), eq(transportDrivers.kind, kind))).limit(1))[0];
  if (!d) throw new Error("Aucun profil chauffeur pour ce compte");
  if (d.status !== "approved") throw new Error("Profil chauffeur en attente de validation");
  return { db, d };
}

export async function updateTaxiState(userId: number, input: { available: boolean; lat?: number; lng?: number }) {
  const { db, d } = await approvedDriverOf(userId, "taxi");
  await db.update(transportDrivers).set({ available: input.available ? 1 : 0, latitude: input.lat?.toFixed(7) ?? d.latitude, longitude: input.lng?.toFixed(7) ?? d.longitude, locationUpdatedAt: new Date() }).where(eq(transportDrivers.id, d.id));
  return { ok: true };
}

export async function nearestTaxi(lat: number, lng: number) {
  const db = await getDb();
  if (!db) return { available: false as const, driver: null, tariff: null };
  const cutoff = new Date(Date.now() - 10 * 60_000);
  const rows = await db.select().from(transportDrivers).where(and(eq(transportDrivers.kind, "taxi"), eq(transportDrivers.status, "approved"), eq(transportDrivers.available, 1), sql`${transportDrivers.locationUpdatedAt} >= ${cutoff}`));
  const ranked = rows.filter(r => r.latitude && r.longitude).map(r => ({ r, km: haversineKm(lat, lng, Number(r.latitude), Number(r.longitude)) })).sort((a, b) => a.km - b.km);
  const tariff = await getPracticalData<{ base: number; perKm: number } | null>("taxi_tariff", null);
  const best = ranked[0];
  return { available: true as const, tariff, driver: best ? { id: best.r.id, name: best.r.name, phone: best.r.phone, plate: best.r.plate, distanceKm: Number(best.km.toFixed(2)), lat: Number(best.r.latitude), lng: Number(best.r.longitude) } : null };
}

export async function requestTaxi(input: { name: string; phone: string; lat: number; lng: number; pickupLabel?: string; destination?: string; destLat?: number; destLng?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const tariff = await getPracticalData<{ base: number; perKm: number } | null>("taxi_tariff", null);
  let estimatedPrice: string | null = null;
  if (tariff && input.destLat !== undefined && input.destLng !== undefined) {
    estimatedPrice = `${(tariff.base + tariff.perKm * haversineKm(input.lat, input.lng, input.destLat, input.destLng)).toFixed(1)} TND (estimation à vol d'oiseau)`;
  }
  const reference = ref("TX");
  await db.insert(taxiRides).values({ reference, passengerName: input.name, passengerPhone: input.phone, pickupLabel: input.pickupLabel || null, pickupLat: input.lat.toFixed(7), pickupLng: input.lng.toFixed(7), destination: input.destination || null, estimatedPrice });
  fireAndForget(alertNearbyTaxis(input.lat, input.lng, input.pickupLabel, input.destination), "taxi: new ride");
  return { reference, estimatedPrice };
}

/** Prévient (app + push) les 5 taxis libres les plus proches d'une nouvelle course. */
async function alertNearbyTaxis(lat: number, lng: number, pickup?: string, destination?: string) {
  const db = await getDb();
  if (!db) return;
  const cutoff = new Date(Date.now() - 10 * 60_000);
  const rows = await db.select().from(transportDrivers).where(and(eq(transportDrivers.kind, "taxi"), eq(transportDrivers.status, "approved"), eq(transportDrivers.available, 1), sql`${transportDrivers.locationUpdatedAt} >= ${cutoff}`));
  const nearest = rows.filter(r => r.latitude && r.longitude).map(r => ({ r, km: haversineKm(lat, lng, Number(r.latitude), Number(r.longitude)) })).filter(x => x.km <= 10).sort((a, b) => a.km - b.km).slice(0, 5);
  await notifyUsers(nearest.map(x => x.r.userId), { title: "Nouvelle course taxi", body: `${pickup || "Départ sur la carte"}${destination ? ` → ${destination}` : ""}`, url: "/transport/chauffeur", kind: "ride" });
}

export async function getRide(reference: string) {
  const db = await getDb();
  if (!db) return null;
  const ride = (await db.select().from(taxiRides).where(eq(taxiRides.reference, reference)).limit(1))[0];
  if (!ride) return null;
  const driver = ride.driverId ? (await db.select().from(transportDrivers).where(eq(transportDrivers.id, ride.driverId)).limit(1))[0] : null;
  return { ride, driver: driver ? { name: driver.name, phone: driver.phone, plate: driver.plate, lat: toNum(driver.latitude), lng: toNum(driver.longitude), updatedAt: driver.locationUpdatedAt } : null };
}

export async function cancelRide(reference: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.update(taxiRides).set({ status: "cancelled" }).where(and(eq(taxiRides.reference, reference), inArray(taxiRides.status, ["requested", "accepted"])));
  return { ok: true };
}

export async function openRidesForDriver(userId: number) {
  const { db, d } = await approvedDriverOf(userId, "taxi");
  const open = await db.select().from(taxiRides).where(eq(taxiRides.status, "requested")).orderBy(desc(taxiRides.createdAt)).limit(20);
  const mine = await db.select().from(taxiRides).where(and(eq(taxiRides.driverId, d.id), inArray(taxiRides.status, ["accepted", "arrived"]))).limit(5);
  return { open, mine };
}

export async function driverRideAction(userId: number, reference: string, action: "accept" | "arrived" | "complete") {
  const { db, d } = await approvedDriverOf(userId, "taxi");
  if (action === "accept") {
    const res: any = await db.update(taxiRides).set({ driverId: d.id, status: "accepted" }).where(and(eq(taxiRides.reference, reference), eq(taxiRides.status, "requested")));
    if (!(res?.[0]?.affectedRows ?? res?.affectedRows)) throw new Error("Course déjà prise ou annulée");
  } else {
    await db.update(taxiRides).set({ status: action === "arrived" ? "arrived" : "completed" }).where(and(eq(taxiRides.reference, reference), eq(taxiRides.driverId, d.id)));
  }
  return { ok: true };
}

export async function reportLouage(userId: number, event: "arrived" | "departed", seatsFree?: number) {
  const { db, d } = await approvedDriverOf(userId, "louage");
  if (!d.line) throw new Error("Renseignez votre ligne avant de signaler");
  const recent = event === "arrived" ? (await db.select({ id: louageReports.id }).from(louageReports).where(and(eq(louageReports.driverId, d.id), eq(louageReports.event, "arrived"), sql`${louageReports.createdAt} >= ${new Date(Date.now() - 10 * 60_000)}`)).limit(1))[0] : undefined;
  await db.insert(louageReports).values({ driverId: d.id, line: d.line, event, seatsFree: seatsFree ?? null });
  if (event === "arrived" && !recent) {
    fireAndForget(notifyAlertSubscribers(louageTopic(d.line), { title: `Louage arrivé — ${d.line}`, body: `${d.plate ? `${d.plate} est` : "Un louage est"} à la station${seatsFree !== undefined ? ` (${seatsFree} places libres)` : ""}.`, url: "/transport/louages", kind: "louage" }), "alerts: louage");
  }
  return { ok: true };
}

export async function louageBoard() {
  const db = await getDb();
  if (!db) return { available: false as const, lines: [] as never[] };
  const since = new Date(Date.now() - 6 * 3_600_000);
  const rows = await db.select({ r: louageReports, plate: transportDrivers.plate, name: transportDrivers.name, phone: transportDrivers.phone })
    .from(louageReports).leftJoin(transportDrivers, eq(transportDrivers.id, louageReports.driverId)).where(sql`${louageReports.createdAt} >= ${since}`).orderBy(desc(louageReports.createdAt)).limit(300);
  const lines = new Map<string, { line: string; waiting: { plate: string | null; since: Date; seatsFree: number | null }[]; departed: { plate: string | null; at: Date }[] }>();
  const latestByDriver = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (!latestByDriver.has(row.r.driverId)) latestByDriver.set(row.r.driverId, row);
  for (const row of latestByDriver.values()) {
    const entry = lines.get(row.r.line) ?? { line: row.r.line, waiting: [], departed: [] };
    if (row.r.event === "arrived") entry.waiting.push({ plate: row.plate, since: row.r.createdAt, seatsFree: row.r.seatsFree });
    else entry.departed.push({ plate: row.plate, at: row.r.createdAt });
    lines.set(row.r.line, entry);
  }
  return { available: true as const, lines: Array.from(lines.values()) };
}

export async function liveMap() {
  const db = await getDb();
  if (!db) return { available: false as const, taxis: [] as never[] };
  const cutoff = new Date(Date.now() - 10 * 60_000);
  const rows = await db.select().from(transportDrivers).where(and(eq(transportDrivers.kind, "taxi"), eq(transportDrivers.status, "approved"), eq(transportDrivers.available, 1), sql`${transportDrivers.locationUpdatedAt} >= ${cutoff}`));
  return { available: true as const, taxis: rows.filter(r => r.latitude && r.longitude).map(r => ({ id: r.id, name: r.name, lat: Number(r.latitude), lng: Number(r.longitude) })) };
}

/* ------------------------------ Espace pro ------------------------------ */
export async function trackBusinessEvent(businessId: number, type: "view" | "call" | "whatsapp") {
  const db = await getDb();
  if (!db) return { ok: false };
  await db.insert(businessEvents).values({ businessId, type });
  return { ok: true };
}

export async function myBusinesses(userId: number) {
  const db = await getDb();
  if (!db) return unavailable;
  const links = await db.select().from(businessOwners).where(eq(businessOwners.userId, userId));
  if (!links.length) return { available: true as const, items: [] as never[] };
  const ids = links.map(l => l.businessId);
  const rows = await db.select().from(businesses).where(inArray(businesses.id, ids));
  const since = new Date(Date.now() - 30 * 86_400_000);
  const stats = await db.select({ businessId: businessEvents.businessId, type: businessEvents.type, n: count() }).from(businessEvents).where(and(inArray(businessEvents.businessId, ids), sql`${businessEvents.createdAt} >= ${since}`)).groupBy(businessEvents.businessId, businessEvents.type);
  return { available: true as const, items: rows.map(b => ({ role: links.find(l => l.businessId === b.id)!.role, business: b, views: stats.find(s => s.businessId === b.id && s.type === "view")?.n ?? 0, calls: stats.find(s => s.businessId === b.id && s.type === "call")?.n ?? 0, whatsapp: stats.find(s => s.businessId === b.id && s.type === "whatsapp")?.n ?? 0 })) };
}

export async function assertBusinessOwner(userId: number, role: string, businessId: number) {
  if (role === "admin") return;
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const link = (await db.select().from(businessOwners).where(and(eq(businessOwners.userId, userId), eq(businessOwners.businessId, businessId))).limit(1))[0];
  if (!link) throw new Error("Cette fiche n'est pas rattachée à votre compte");
}

export async function updateBusinessProfile(businessId: number, data: { hours?: string; description?: string; prices?: string; products?: string; cataloguesPromotions?: string; phone?: string; whatsapp?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const patch = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
  if (Object.keys(patch).length) await db.update(businesses).set(patch).where(eq(businesses.id, businessId));
  return { ok: true };
}

/* ------------------- Commerçants : inscriptions et rattachements ------------------- */
const fail = (code: "NOT_FOUND" | "BAD_REQUEST" | "CONFLICT" | "INTERNAL_SERVER_ERROR", message: string): never => { throw new TRPCError({ code, message }); };

export async function listMerchantRegistrations(status?: "pending" | "approved" | "rejected") {
  const db = await getDb();
  if (!db) return unavailable;
  const rows = await db
    .select({ reg: merchantRegistrations, userName: users.name, userEmail: users.email, userRole: users.role })
    .from(merchantRegistrations)
    .leftJoin(users, eq(users.id, merchantRegistrations.userId))
    .where(status ? eq(merchantRegistrations.status, status) : undefined)
    .orderBy(desc(merchantRegistrations.createdAt))
    .limit(200);
  return { available: true as const, items: rows };
}

export async function searchUsers(q: string) {
  const db = await getDb();
  if (!db) return unavailable;
  const term = `%${q}%`;
  const items = await db.select({ id: users.id, name: users.name, email: users.email, role: users.role }).from(users).where(or(like(users.name, term), like(users.email, term))).orderBy(desc(users.lastSignedIn)).limit(15);
  return { available: true as const, items };
}

export async function searchBusinesses(q: string) {
  const db = await getDb();
  if (!db) return unavailable;
  const term = `%${q}%`;
  const items = await db.select({ id: businesses.id, name: businesses.name, category: businesses.category, slug: businesses.slug }).from(businesses).where(or(like(businesses.name, term), like(businesses.category, term))).orderBy(businesses.name).limit(15);
  return { available: true as const, items };
}

/** Rattache un compte à un commerce et lui donne le rôle « pro » s'il n'a encore que le rôle « user ». */
export async function linkBusinessOwner(userId: number, businessId: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  return db.transaction(async tx => {
    const user = (await tx.select().from(users).where(eq(users.id, userId)).limit(1))[0] ?? fail("NOT_FOUND", "Compte utilisateur introuvable");
    const business = (await tx.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, businessId)).limit(1))[0] ?? fail("NOT_FOUND", "Fiche commerce introuvable");
    const dup = (await tx.select().from(businessOwners).where(and(eq(businessOwners.userId, userId), eq(businessOwners.businessId, business.id))).limit(1))[0];
    if (!dup) await tx.insert(businessOwners).values({ userId, businessId: business.id });
    const promoted = user.role === "user";
    if (promoted) await tx.update(users).set({ role: "pro" }).where(eq(users.id, userId));
    return { ok: true as const, alreadyLinked: Boolean(dup), promoted };
  });
}

export async function unlinkBusinessOwner(userId: number, businessId: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.delete(businessOwners).where(and(eq(businessOwners.userId, userId), eq(businessOwners.businessId, businessId)));
  // Un gérant retiré perd aussi l'espace salon ouvert depuis ce commerce (même slug).
  const business = (await db.select({ slug: businesses.slug }).from(businesses).where(eq(businesses.id, businessId)).limit(1))[0];
  if (business) await db.update(directoryEntries).set({ ownerId: null }).where(and(eq(directoryEntries.slug, business.slug), eq(directoryEntries.ownerId, userId)));
  return { ok: true as const };
}

export async function listBusinessOwners(businessId?: number) {
  const db = await getDb();
  if (!db) return unavailable;
  const items = await db
    .select({ id: businessOwners.id, userId: businessOwners.userId, businessId: businessOwners.businessId, userName: users.name, userEmail: users.email, userRole: users.role, businessName: businesses.name, businessSlug: businesses.slug, createdAt: businessOwners.createdAt })
    .from(businessOwners)
    .leftJoin(users, eq(users.id, businessOwners.userId))
    .leftJoin(businesses, eq(businesses.id, businessOwners.businessId))
    .where(businessId ? eq(businessOwners.businessId, businessId) : undefined)
    .orderBy(desc(businessOwners.createdAt))
    .limit(200);
  return { available: true as const, items };
}

/**
 * Approuve une inscription : crée la fiche commerce (ou utilise une fiche existante),
 * la rattache au compte et passe le compte en « pro ». Tout ou rien (transaction).
 */
export async function approveMerchantRegistration(id: number, options: { userId?: number; businessId?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  return db.transaction(async tx => {
    const reg = (await tx.select().from(merchantRegistrations).where(eq(merchantRegistrations.id, id)).limit(1))[0] ?? fail("NOT_FOUND", "Inscription introuvable");
    if (reg.status !== "pending") fail("CONFLICT", "Cette inscription a déjà été traitée");
    const userId = options.userId ?? reg.userId ?? fail("BAD_REQUEST", "Aucun compte n'est lié à cette inscription : choisissez le compte à rattacher");
    const user = (await tx.select().from(users).where(eq(users.id, userId)).limit(1))[0] ?? fail("NOT_FOUND", "Compte utilisateur introuvable");

    let businessId = options.businessId;
    const more = registrationDetails.safeParse(parseJson(reg.details, {})).data;
    if (businessId) {
      (await tx.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, businessId)).limit(1))[0] ?? fail("NOT_FOUND", "Fiche commerce introuvable");
    } else {
      const [created] = await tx.insert(businesses).values({
        externalId: `reg-${reg.id}`, slug: `${slugify(reg.businessName)}-${reg.id}`, name: reg.businessName, category: reg.category,
        description: reg.description, address: reg.address, phone: reg.phone, source: "Inscription commerçant", verification: "Non vérifié",
        subcategory: more?.subcategory || null, whatsapp: more?.whatsapp || null, facebook: more?.facebook || null, instagram: more?.instagram || null, website: more?.website || null, gps: more?.gps || null, hours: more?.hours || null, prices: more?.prices || null,
      });
      businessId = Number((created as unknown as { insertId: number }).insertId);
      if (more?.photos.length) await tx.insert(businessPhotos).values(more.photos.map((url, position) => ({ businessId: businessId!, url, position })));
    }

    const dup = (await tx.select().from(businessOwners).where(and(eq(businessOwners.userId, user.id), eq(businessOwners.businessId, businessId))).limit(1))[0];
    if (!dup) await tx.insert(businessOwners).values({ userId: user.id, businessId });
    if (user.role === "user") await tx.update(users).set({ role: "pro" }).where(eq(users.id, user.id));
    await tx.update(merchantRegistrations).set({ status: "approved", userId: user.id, businessId, rejectionReason: null }).where(eq(merchantRegistrations.id, reg.id));
    return { ok: true as const, businessId, userId: user.id, name: reg.businessName };
  }).then(result => {
    fireAndForget(notifyUser(result.userId, { title: "Inscription approuvée", body: `Votre commerce « ${result.name} » est rattaché à votre compte. Accédez à votre espace pro.`, url: "/pro", kind: "merchant" }, { email: true }), "merchant: approved");
    return { ok: true as const, businessId: result.businessId, userId: result.userId };
  });
}

export async function rejectMerchantRegistration(id: number, reason: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const res: any = await db.update(merchantRegistrations).set({ status: "rejected", rejectionReason: reason }).where(and(eq(merchantRegistrations.id, id), eq(merchantRegistrations.status, "pending")));
  if (!Number((Array.isArray(res) ? res[0] : res)?.affectedRows ?? 0)) fail("CONFLICT", "Inscription introuvable ou déjà traitée");
  const reg = (await db.select().from(merchantRegistrations).where(eq(merchantRegistrations.id, id)).limit(1))[0];
  if (reg?.userId) fireAndForget(notifyUser(reg.userId, { title: "Inscription refusée", body: `Votre inscription « ${reg.businessName} » a été refusée : ${reason}`, url: "/pro", kind: "merchant" }, { email: true }), "merchant: rejected");
  return { ok: true as const };
}

/** Inscription de l'utilisateur connecté (statut visible dans l'espace pro). */
export async function myMerchantRegistrations(userId: number) {
  const db = await getDb();
  if (!db) return unavailable;
  return { available: true as const, items: await db.select().from(merchantRegistrations).where(eq(merchantRegistrations.userId, userId)).orderBy(desc(merchantRegistrations.createdAt)) };
}
