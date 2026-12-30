import { and, asc, count, desc, eq, inArray, isNull, like, not, or, sql, type SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, businesses, cartItems, carts, catalogues, categories, listings, merchantRegistrations, newsSubmissions, newsletterSubscriptions, notifications, offers, orderItems, orders, prayerNotificationClaims, prayerSubscriptions, products, projectFavorites, projectReports, projects, reports, reservationActions, reservations, services, users } from "../drizzle/schema";
import { createHash, randomUUID } from "node:crypto";
import { ENV } from "./_core/env";
import { idsMatchingNames } from "./businessNames";
import { displayablePhotos } from "./listingPhotos";
import type { RegistrationDetails } from "../shared/registration";
import { visibleBusiness, visibleMerchant, visibleProduct } from "./visibility";
import type { LocalNewsItem } from "@shared/rasJebelTypes";

let _db: ReturnType<typeof drizzle> | null = null;
let _dbChecked = false;

/** Nombre de lignes touchées par une requête mysql2/drizzle (le typage drizzle ne l'expose pas). */
export function affected(result: unknown): number {
  const header = Array.isArray(result) ? result[0] : result;
  return Number((header as { affectedRows?: number } | undefined)?.affectedRows ?? 0);
}

/** Identifiant créé par un INSERT (même piège que ci-dessus : mysql2 renvoie un tableau [en-tête, champs]). */
function insertedId(result: unknown): number {
  const header = Array.isArray(result) ? result[0] : result;
  const id = Number((header as { insertId?: number } | undefined)?.insertId);
  if (!Number.isInteger(id) || id <= 0) throw new Error("Identifiant non renvoyé par la base");
  return id;
}

export async function getDb() {
  if (!process.env.DATABASE_URL) return null;
  if (!_db && !_dbChecked) {
    try {
      const candidate = drizzle(process.env.DATABASE_URL);
      await candidate.execute(sql`select 1`);
      _db = candidate;
    } catch (error) {
      console.warn("[Database] Database unavailable:", error);
      _db = null;
    } finally {
      _dbChecked = true;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) { values[field] = user[field] ?? null; updateSet[field] = user[field] ?? null; }
  }
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (!Object.keys(updateSet).length) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export type PrayerSubscriptionInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
  enabled: boolean;
  prayers: string[];
  offsetMinutes: number;
  soundEnabled: boolean;
  locale: "ar" | "fr" | "en";
};

export async function savePrayerSubscription(input: PrayerSubscriptionInput) {
  const db = await getDb();
  if (!db) return { saved: false };
  const endpointHash = createHash("sha256").update(input.endpoint).digest("hex");
  await db.insert(prayerSubscriptions).values({
    endpointHash,
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    enabled: input.enabled ? 1 : 0,
    prayers: JSON.stringify(input.prayers),
    offsetMinutes: input.offsetMinutes,
    soundEnabled: input.soundEnabled ? 1 : 0,
    locale: input.locale,
  }).onDuplicateKeyUpdate({
    set: {
      p256dh: input.p256dh,
      auth: input.auth,
      enabled: input.enabled ? 1 : 0,
      prayers: JSON.stringify(input.prayers),
      offsetMinutes: input.offsetMinutes,
      soundEnabled: input.soundEnabled ? 1 : 0,
      locale: input.locale,
    },
  });
  return { saved: true };
}

export async function removePrayerSubscription(endpoint: string) {
  const db = await getDb();
  if (!db) return { removed: false };
  const endpointHash = createHash("sha256").update(endpoint).digest("hex");
  await db.delete(prayerSubscriptions).where(eq(prayerSubscriptions.endpointHash, endpointHash));
  return { removed: true };
}

export async function getPrayerSubscriptions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(prayerSubscriptions);
}

export async function claimPrayerNotification(key: string) {
  const db = await getDb();
  if (!db) return null;
  try {
    await db.insert(prayerNotificationClaims).values({ notificationKey: key });
    return true;
  } catch {
    return false;
  }
}

export async function getCatalogStats() {
  const db = await getDb();
  if (!db) return { available: false, businesses: 0, products: 0, services: 0, catalogues: 0, categories: 0 };
  const [businessCount, productCount, serviceCount, catalogueCount, categoryCount] = await Promise.all([
    db.select({ value: count() }).from(businesses).where(visibleBusiness()), db.select({ value: count() }).from(products).where(visibleProduct()), db.select({ value: count() }).from(services), db.select({ value: count() }).from(catalogues), db.select({ value: count() }).from(categories),
  ]);
  return { available: true, businesses: Number(businessCount[0]?.value ?? 0), products: Number(productCount[0]?.value ?? 0), services: Number(serviceCount[0]?.value ?? 0), catalogues: Number(catalogueCount[0]?.value ?? 0), categories: Number(categoryCount[0]?.value ?? 0) };
}

export async function getCategories() {
  const db = await getDb(); if (!db) return { available: false, items: [] };
  return { available: true, items: await db.select().from(categories).where(isNull(categories.hiddenAt)).orderBy(asc(categories.position), desc(categories.count), asc(categories.name)) };
}

export async function getBusinesses(input: { q?: string; category?: string; verified?: boolean; includeFood?: boolean; sort?: "name" | "category"; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const filters: (SQL | undefined)[] = [visibleBusiness()];
  // Food businesses are listed on /restaurants-cafes, not in the general commerce directory.
  if (!input.includeFood) {
    const foodTerms = ["%restaurant%", "%café%", "%cafe%", "%pâtisserie%", "%patisserie%", "%salon de thé%", "%salon de the%"];
    filters.push(not(or(...foodTerms.flatMap(term => [like(sql`lower(${businesses.category})`, term), like(sql`lower(${businesses.subcategory})`, term)]))));
  }
  if (input.q) {
    const q = `%${input.q}%`;
    filters.push(or(inArray(businesses.id, await idsMatchingNames(q)), like(businesses.name, q), like(businesses.category, q), like(businesses.subcategory, q), like(businesses.address, q), like(businesses.description, q)));
  }
  if (input.category && input.category !== "all") {
    const catTerm = `%${input.category.trim()}%`;
    filters.push(
      or(
        eq(businesses.category, input.category),
        like(businesses.category, catTerm),
        like(businesses.subcategory, catTerm)
      )
    );
  }
  if (input.verified) {
    filters.push(like(businesses.verification, "%confirm%"));
  }
  const where = filters.length ? and(...filters) : undefined;
  const offset = (input.page - 1) * input.pageSize;
  const orderBy = input.sort === "category" ? [asc(businesses.category), asc(businesses.name)] : [asc(businesses.name)];
  const [items, totalRows] = await Promise.all([
    db.select().from(businesses).where(where).orderBy(...orderBy).limit(input.pageSize).offset(offset),
    db.select({ value: count() }).from(businesses).where(where),
  ]);
  return { available: true, items, total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export async function getBusinessBySlug(slug: string) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(businesses).where(and(eq(businesses.slug, slug), visibleBusiness())).limit(1);
  if (!result[0]) return undefined;
  const business = result[0];
  const [businessProducts, businessServices, businessCatalogues] = await Promise.all([
    db.select().from(products).where(and(eq(products.storeName, business.name), isNull(products.hiddenAt))).orderBy(asc(products.name)),
    db.select().from(services).where(eq(services.businessName, business.name)).orderBy(asc(services.name)),
    db.select().from(catalogues).where(eq(catalogues.businessName, business.name)).orderBy(desc(catalogues.checkedAt)),
  ]);
  return { business, products: businessProducts, services: businessServices, catalogues: businessCatalogues };
}

export type NewsSubmissionInput = {
  submitterId?: number | null;
  submitterName?: string;
  submitterContact?: string;
  sourceName: string;
  sourceUrl: string;
  network: string;
  title: string;
  summary: string;
  category?: string;
  location?: string;
  mediaType: "none" | "photo" | "video";
  mediaUrl?: string;
  originalPostUrl: string;
};

export async function createNewsSubmission(input: NewsSubmissionInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.insert(newsSubmissions).values({ ...input, network: input.network === "CommunautÃ©" ? "Communauté" : input.network as "Facebook" | "Instagram" | "Web" | "Communauté", submitterId: input.submitterId ?? null, submitterName: input.submitterName || null, submitterContact: input.submitterContact || null, category: input.category || null, location: input.location || null, mediaUrl: input.mediaUrl || null });
  return { id: insertedId(result), status: "pending" as const };
}

function newsSubmissionToItem(row: typeof newsSubmissions.$inferSelect): LocalNewsItem {
  const initials = row.sourceName.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase() ?? "").join("") || "RJ";
  return { id: `submission-${row.id}`, sourceName: row.sourceName, sourceUrl: row.sourceUrl, sourceAvatarText: initials, sourceColor: "#004e89", network: (row.network === "Communauté" ? "CommunautÃ©" : row.network) as LocalNewsItem["network"], title: { ar: row.title, fr: row.title, en: row.title }, summary: { ar: row.summary, fr: row.summary, en: row.summary }, category: row.category, location: row.location, mediaType: row.mediaType, mediaUrl: row.mediaUrl, publishedAt: (row.reviewedAt ?? row.createdAt).toISOString().slice(0, 10), originalPostUrl: row.originalPostUrl, isCommunitySubmitted: true };
}

export async function getApprovedNewsSubmissions() {
  const db = await getDb();
  if (!db) return [] as LocalNewsItem[];
  const rows = await db.select().from(newsSubmissions).where(eq(newsSubmissions.status, "approved")).orderBy(desc(newsSubmissions.reviewedAt));
  return rows.map(newsSubmissionToItem);
}

export async function getNewsSubmissionsForModerator(status?: "pending" | "approved" | "rejected") {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(newsSubmissions).where(status ? eq(newsSubmissions.status, status) : undefined).orderBy(desc(newsSubmissions.createdAt));
}

export async function moderateNewsSubmission(id: number, moderatorId: number, action: "approved" | "rejected", rejectionReason?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  if (action === "rejected" && !rejectionReason?.trim()) throw new Error("A rejection reason is required.");
  const current = (await db.select().from(newsSubmissions).where(eq(newsSubmissions.id, id)).limit(1))[0];
  if (!current || current.status !== "pending") throw new Error("Only pending submissions can be moderated.");
  await db.update(newsSubmissions).set({ status: action === "approved" ? "approved" : "rejected", moderatorId, rejectionReason: action === "rejected" ? rejectionReason!.trim() : null, reviewedAt: new Date() }).where(eq(newsSubmissions.id, id));
  return { updated: true, status: action === "approved" ? "approved" as const : "rejected" as const };
}

export type CreateReservationInput = {
  businessId: number;
  customerId?: number | null;
  customerName: string;
  customerPhone: string;
  reservationDate: string;
  reservationTime: string;
  numberOfPeople: number;
  customerNotes?: string;
};

export async function createReservation(input: CreateReservationInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const business = (await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1))[0];
  if (!business) throw new Error("Business not found");
  const duplicate = (await db.select({ id: reservations.id }).from(reservations).where(and(
    eq(reservations.businessId, input.businessId),
    eq(reservations.customerPhone, input.customerPhone),
    eq(reservations.reservationDate, input.reservationDate),
    eq(reservations.reservationTime, input.reservationTime),
    eq(reservations.status, "pending"),
  )).limit(1))[0];
  if (duplicate) throw new Error("Une demande est déjà en attente pour cette heure.");
  const reservationReference = `RJ-RES-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomUUID().slice(0, 8).toUpperCase()}`;
  const result = await db.insert(reservations).values({ ...input, customerId: input.customerId ?? null, customerNotes: input.customerNotes || null, reservationReference });
  const id = insertedId(result);
  if (input.customerId) {
    await db.insert(notifications).values({ userId: input.customerId, reservationId: id, title: "Demande de réservation reçue", message: `Votre demande ${reservationReference} est en attente de confirmation.` });
  }
  return { id, reservationReference, status: "pending" as const };
}

export async function getCustomerReservations(userId: number) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] };
  const items = await db.select({ reservation: reservations, businessName: businesses.name }).from(reservations).innerJoin(businesses, eq(reservations.businessId, businesses.id)).where(eq(reservations.customerId, userId)).orderBy(desc(reservations.createdAt));
  return { available: true as const, items: items.map(({ reservation, businessName }) => ({ ...reservation, businessName })) };
}

export async function cancelCustomerReservation(userId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.update(reservations).set({ status: "cancelled" }).where(and(eq(reservations.id, id), eq(reservations.customerId, userId), eq(reservations.status, "pending")));
  if (!affected(result)) throw new Error("Seule une demande en attente peut être annulée.");
  return { cancelled: true };
}

export type ReservationAdminFilters = { status?: "pending" | "confirmed" | "rejected" | "cancelled"; businessId?: number; from?: string; to?: string; q?: string; page: number; pageSize: number };

export async function getReservationsForAdmin(input: ReservationAdminFilters) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const filters: any[] = [];
  if (input.status) filters.push(eq(reservations.status, input.status));
  if (input.businessId) filters.push(eq(reservations.businessId, input.businessId));
  if (input.from) filters.push(sql`${reservations.reservationDate} >= ${input.from}`);
  if (input.to) filters.push(sql`${reservations.reservationDate} <= ${input.to}`);
  if (input.q) { const q = `%${input.q}%`; filters.push(or(like(reservations.customerName, q), like(reservations.reservationReference, q))); }
  const where = filters.length ? and(...filters) : undefined;
  const [rows, totalRows] = await Promise.all([
    db.select({ reservation: reservations, businessName: businesses.name }).from(reservations).innerJoin(businesses, eq(reservations.businessId, businesses.id)).where(where).orderBy(desc(reservations.createdAt)).limit(input.pageSize).offset((input.page - 1) * input.pageSize),
    db.select({ value: count() }).from(reservations).where(where),
  ]);
  return { available: true as const, items: rows.map(({ reservation, businessName }) => ({ ...reservation, businessName })), total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export async function getReservationForAdmin(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const row = (await db.select({ reservation: reservations, businessName: businesses.name }).from(reservations).innerJoin(businesses, eq(reservations.businessId, businesses.id)).where(eq(reservations.id, id)).limit(1))[0];
  if (!row) return undefined;
  const actions = await db.select().from(reservationActions).where(eq(reservationActions.reservationId, id)).orderBy(desc(reservationActions.createdAt));
  return { ...row.reservation, businessName: row.businessName, actions };
}

export async function moderateReservation(id: number, moderatorId: number, action: "approved" | "rejected" | "cancelled", reason?: string, moderatorNotes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const reservation = (await db.select().from(reservations).where(eq(reservations.id, id)).limit(1))[0];
  if (!reservation) throw new Error("Reservation not found");
  if (action === "approved" && reservation.status !== "pending") throw new Error("Only pending reservations can be approved.");
  if (action === "rejected" && reservation.status !== "pending") throw new Error("Only pending reservations can be rejected.");
  if (action === "cancelled" && reservation.status !== "confirmed") throw new Error("Only confirmed reservations can be cancelled by a moderator.");
  if (action === "rejected" && !reason?.trim()) throw new Error("A rejection reason is required.");
  const status = action === "approved" ? "confirmed" : action === "rejected" ? "rejected" : "cancelled";
  await db.transaction(async tx => {
    await tx.update(reservations).set({ status, moderatorId, moderatorNotes: moderatorNotes?.trim() || null, rejectionReason: action === "rejected" ? reason!.trim() : null, reviewedAt: new Date() }).where(eq(reservations.id, id));
    await tx.insert(reservationActions).values({ reservationId: id, moderatorId, action, reason: reason?.trim() || null });
    if (reservation.customerId) {
      const message = action === "approved" ? `Votre réservation ${reservation.reservationReference} est confirmée.` : action === "rejected" ? `Votre réservation ${reservation.reservationReference} a été refusée : ${reason!.trim()}` : `Votre réservation ${reservation.reservationReference} a été annulée${reason ? ` : ${reason.trim()}` : "."}`;
      await tx.insert(notifications).values({ userId: reservation.customerId, reservationId: id, title: action === "approved" ? "Réservation confirmée" : action === "rejected" ? "Réservation refusée" : "Réservation annulée", message });
    }
  });
  return { updated: true, status };
}

export async function getNotifications(userId: number) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(50);
}

export async function getProducts(input: { q?: string; category?: string; store?: string; minPrice?: number; maxPrice?: number; sort?: "relevance" | "name" | "store" | "priceAsc" | "priceDesc" | "newest"; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const filters: (SQL | undefined)[] = [visibleProduct()];
  if (input.q) { const q = `%${input.q}%`; filters.push(or(like(products.name, q), like(products.brand, q), like(products.category, q), like(products.storeName, q))); }
  if (input.category && input.category !== "all") {
    const catTerm = `%${input.category.trim()}%`;
    filters.push(or(eq(products.category, input.category), like(products.category, catTerm)));
  }
  if (input.store && input.store !== "all") filters.push(eq(products.storeName, input.store));
  if (input.minPrice !== undefined) filters.push(sql`CAST(REPLACE(${products.price}, ',', '.') AS DECIMAL(12,3)) >= ${input.minPrice}`);
  if (input.maxPrice !== undefined) filters.push(sql`CAST(REPLACE(${products.price}, ',', '.') AS DECIMAL(12,3)) <= ${input.maxPrice}`);
  const where = filters.length ? and(...filters) : undefined;
  const offset = (input.page - 1) * input.pageSize;
  const priceExpression = sql`CAST(REPLACE(${products.price}, ',', '.') AS DECIMAL(12,3))`;
  const orderBy = input.sort === "store" ? [asc(products.storeName), asc(products.name)] :
    input.sort === "priceAsc" ? [asc(priceExpression), asc(products.name)] :
    input.sort === "priceDesc" ? [desc(priceExpression), asc(products.name)] :
    input.sort === "newest" ? [desc(products.createdAt)] : [asc(products.name)];
  const [items, totalRows] = await Promise.all([
    db.select().from(products).where(where).orderBy(...orderBy).limit(input.pageSize).offset(offset),
    db.select({ value: count() }).from(products).where(where),
  ]);
  return { available: true, items, total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export type PropertyFilters = {
  q?: string; transactionType?: "sale" | "rent"; propertyType?: string; city?: string;
  minPrice?: number; maxPrice?: number; minSurface?: number; maxSurface?: number; bedrooms?: number;
  sellerType?: "individual" | "agency"; sort?: "newest" | "priceAsc" | "priceDesc" | "surfaceDesc";
  featured?: boolean; page: number; pageSize: number;
};

function parseJsonUrls(value: string | null) {
  if (!value) return [] as string[];
  try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []; }
  catch { return []; }
}

/** Annonce côté public : l'adresse exacte et le propriétaire ne sortent pas de l'API. */
function publicListing(row: typeof listings.$inferSelect) {
  const { address: _address, ownerId: _ownerId, ...rest } = row;
  const images = displayablePhotos(parseJsonUrls(row.imageUrls));
  return { ...rest, images, imageUrls: JSON.stringify(images), mainImageUrl: displayablePhotos(row.mainImageUrl ? [row.mainImageUrl] : [])[0] ?? images[0] ?? null };
}

export async function getPropertyListings(input: PropertyFilters) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  try {
  const filters: any[] = [or(eq(listings.status, "approved"), eq(listings.status, "sold"), eq(listings.status, "rented"))];
  if (input.q) { const q = `%${input.q.trim()}%`; filters.push(or(like(listings.title, q), like(listings.city, q), like(listings.neighborhood, q), like(listings.address, q))); }
  if (input.transactionType) filters.push(eq(listings.transactionType, input.transactionType));
  if (input.propertyType) filters.push(eq(listings.propertyType, input.propertyType));
  if (input.city) filters.push(eq(listings.city, input.city));
  if (input.sellerType) filters.push(eq(listings.sellerType, input.sellerType));
  if (input.featured) filters.push(eq(listings.featured, 1));
  if (input.bedrooms !== undefined) filters.push(sql`${listings.bedrooms} >= ${input.bedrooms}`);
  if (input.minPrice !== undefined) filters.push(sql`CAST(${listings.price} AS DECIMAL(12,2)) >= ${input.minPrice}`);
  if (input.maxPrice !== undefined) filters.push(sql`CAST(${listings.price} AS DECIMAL(12,2)) <= ${input.maxPrice}`);
  if (input.minSurface !== undefined) filters.push(sql`CAST(${listings.surfaceArea} AS DECIMAL(12,2)) >= ${input.minSurface}`);
  if (input.maxSurface !== undefined) filters.push(sql`CAST(${listings.surfaceArea} AS DECIMAL(12,2)) <= ${input.maxSurface}`);
  const where = and(...filters);
  const priceExpr = sql`CAST(${listings.price} AS DECIMAL(12,2))`;
  const orderBy = input.sort === "priceAsc" ? [asc(priceExpr)] : input.sort === "priceDesc" ? [desc(priceExpr)] : input.sort === "surfaceDesc" ? [desc(listings.surfaceArea)] : [desc(listings.createdAt)];
  const [items, totalRows] = await Promise.all([
    db.select().from(listings).where(where).orderBy(...orderBy).limit(input.pageSize).offset((input.page - 1) * input.pageSize),
    db.select({ value: count() }).from(listings).where(where),
  ]);
  return { available: true as const, items: items.map(publicListing), total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
  } catch (error) {
    console.warn("[Immobilier] New schema unavailable; reading legacy listings:", error instanceof Error ? error.message : "unknown error");
    try {
      const legacyWhere = or(eq(listings.status, "approved"), eq(listings.status, "sold"), eq(listings.status, "rented"));
      const legacyRows = await db.select({ id: listings.id, ownerId: listings.ownerId, title: listings.title, description: listings.description, category: listings.category, address: listings.address, price: listings.price, status: listings.status, createdAt: listings.createdAt, updatedAt: listings.updatedAt }).from(listings).where(legacyWhere).orderBy(desc(listings.createdAt)).limit(input.pageSize).offset((input.page - 1) * input.pageSize);
      const legacyTotal = await db.select({ value: count() }).from(listings).where(legacyWhere);
      const items = legacyRows.filter(row => !input.q || `${row.title} ${row.description ?? ""} ${row.address ?? ""} ${row.category}`.toLowerCase().includes(input.q.toLowerCase())).map(row => ({ ...row, transactionType: "sale" as const, propertyType: row.category, currency: "TND", city: row.address, neighborhood: null, surfaceArea: null, landArea: null, bedrooms: null, bathrooms: null, sellerType: "individual" as const, contactName: null, contactPhone: null, contactWhatsapp: null, imageUrls: null, mainImageUrl: null, images: [] as string[], featured: 0, publishedAt: row.createdAt }));
      return { available: true as const, items, total: Number(legacyTotal[0]?.value ?? items.length), page: input.page, pageSize: input.pageSize };
    } catch (legacyError) {
      console.warn("[Immobilier] Legacy listings unavailable:", legacyError instanceof Error ? legacyError.message : "unknown error");
      return { available: false as const, items: [], total: 0, page: input.page, pageSize: input.pageSize };
    }
  }
}

export async function getPropertyDetail(id: number) {
  const db = await getDb(); if (!db) return { available: false as const, item: null };
  try {
  const item = (await db.select().from(listings).where(eq(listings.id, id)).limit(1))[0];
  if (!item || !["approved", "sold", "rented"].includes(item.status)) return { available: true as const, item: null };
  const related = await db.select().from(listings).where(and(eq(listings.status, "approved"), eq(listings.propertyType, item.propertyType ?? ""))).orderBy(desc(listings.createdAt)).limit(5);
  return { available: true as const, item: publicListing(item), related: related.filter(row => row.id !== id).map(publicListing) };
  } catch (error) {
    console.warn("[Immobilier] New detail schema unavailable; reading legacy listing:", error instanceof Error ? error.message : "unknown error");
    try {
      const legacy = (await db.select({ id: listings.id, ownerId: listings.ownerId, title: listings.title, description: listings.description, category: listings.category, address: listings.address, price: listings.price, status: listings.status, createdAt: listings.createdAt, updatedAt: listings.updatedAt }).from(listings).where(and(eq(listings.id, id), or(eq(listings.status, "approved"), eq(listings.status, "sold"), eq(listings.status, "rented")))).limit(1))[0];
      if (!legacy) return { available: true as const, item: null };
      return { available: true as const, item: { ...legacy, transactionType: "sale" as const, propertyType: legacy.category, currency: "TND", city: legacy.address, neighborhood: null, surfaceArea: null, landArea: null, bedrooms: null, bathrooms: null, sellerType: "individual" as const, contactName: null, contactPhone: null, contactWhatsapp: null, imageUrls: null, mainImageUrl: null, images: [] as string[], featured: 0, publishedAt: legacy.createdAt }, related: [] };
    } catch (legacyError) {
      console.warn("[Immobilier] Legacy detail unavailable:", legacyError instanceof Error ? legacyError.message : "unknown error");
      return { available: false as const, item: null };
    }
  }
}

export type CreatePropertyInput = {
  title: string; description: string; category: "immobilier"; address: string; price?: string; currency: "TND";
  city: string; neighborhood: string; surfaceArea?: string; landArea?: string; bedrooms?: number; bathrooms?: number;
  propertyType: "Appartement" | "Maison" | "Villa" | "Terrain" | "Studio" | "Local commercial" | "Bureau";
  transactionType: "sale" | "rent"; sellerType: "individual" | "agency"; contactName: string; contactPhone: string;
  contactWhatsapp?: string; images: string[]; mainImageIndex: number;
};

export async function createProperty(ownerId: number, input: CreatePropertyInput) {
  const db = await getDb(); if (!db) return { saved: false as const, available: false as const };
  const images = input.images.slice(0, 12);
  await db.insert(listings).values({ ownerId, title: input.title, description: input.description, category: input.category, address: input.address, price: input.price || null, transactionType: input.transactionType, propertyType: input.propertyType, currency: input.currency, city: input.city, neighborhood: input.neighborhood, surfaceArea: input.surfaceArea || null, landArea: input.landArea || null, bedrooms: input.bedrooms ?? null, bathrooms: input.bathrooms ?? null, sellerType: input.sellerType, contactName: input.contactName, contactPhone: input.contactPhone, contactWhatsapp: input.contactWhatsapp || null, imageUrls: JSON.stringify(images), mainImageUrl: images[input.mainImageIndex] ?? images[0] ?? null, status: "pending", publishedAt: null });
  return { saved: true as const, available: true as const };
}

export async function reportProperty(listingId: number, reporterEmail: string | undefined, reason: string) {
  const db = await getDb(); if (!db) return { saved: false as const, available: false as const };
  await db.insert(reports).values({ listingId, reporterEmail: reporterEmail || null, reason });
  return { saved: true as const, available: true as const };
}

export async function updateProperty(ownerId: number, id: number, input: { title: string; description: string; price?: string; contactPhone: string; contactWhatsapp?: string }) {
  const db = await getDb(); if (!db) return { saved: false as const, available: false as const };
  const result = await db.update(listings).set({ title: input.title, description: input.description, price: input.price || null, contactPhone: input.contactPhone, contactWhatsapp: input.contactWhatsapp || null, status: "pending", publishedAt: null }).where(and(eq(listings.id, id), eq(listings.ownerId, ownerId)));
  return { saved: affected(result) > 0, available: true as const };
}

export async function deleteProperty(ownerId: number, id: number) {
  const db = await getDb(); if (!db) return { deleted: false as const, available: false as const };
  const result = await db.delete(listings).where(and(eq(listings.id, id), eq(listings.ownerId, ownerId)));
  return { deleted: affected(result) > 0, available: true as const };
}

export type ProjectInput = {
  title: string; shortDescription: string; description: string; category: string; location: string;
  images: string[]; objectives?: string; requirements?: string; contactName?: string; contactPhone?: string; contactEmail?: string;
  status: "planned" | "active" | "completed" | "archived";
};

function projectSlug(title: string) {
  const base = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 230) || "projet";
  return `${base}-${randomUUID().slice(0, 8)}`;
}

export async function getProjects(input: { q?: string; category?: string; location?: string; status?: "planned" | "active" | "completed" | "archived"; sort: "newest" | "relevance"; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false as const, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const filters: any[] = [eq(projects.moderationStatus, "approved")];
  if (input.q) { const q = `%${input.q.trim()}%`; filters.push(or(like(projects.title, q), like(projects.shortDescription, q), like(projects.description, q), like(projects.category, q), like(projects.location, q))); }
  if (input.category) filters.push(eq(projects.category, input.category));
  if (input.location) filters.push(like(projects.location, `%${input.location}%`));
  if (input.status) filters.push(eq(projects.status, input.status));
  const where = and(...filters);
  const [rows, totalRows] = await Promise.all([
    db.select({ project: projects, ownerName: users.name }).from(projects).innerJoin(users, eq(projects.ownerId, users.id)).where(where).orderBy(desc(projects.createdAt)).limit(input.pageSize).offset((input.page - 1) * input.pageSize),
    db.select({ value: count() }).from(projects).where(where),
  ]);
  return { available: true as const, items: rows.map(({ project, ownerName }) => ({ ...project, images: parseJsonUrls(project.images), ownerName })), total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export async function getProjectBySlug(slug: string, ownerId?: number) {
  const db = await getDb(); if (!db) return undefined;
  const row = (await db.select({ project: projects, ownerName: users.name }).from(projects).innerJoin(users, eq(projects.ownerId, users.id)).where(and(eq(projects.slug, slug), ownerId ? eq(projects.ownerId, ownerId) : eq(projects.moderationStatus, "approved"))).limit(1))[0];
  if (!row) return undefined;
  return { ...row.project, images: parseJsonUrls(row.project.images), ownerName: row.ownerName };
}

export async function createProject(ownerId: number, input: ProjectInput) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const result = await db.insert(projects).values({ ...input, ownerId, slug: projectSlug(input.title), images: JSON.stringify(input.images.slice(0, 12)), objectives: input.objectives || null, requirements: input.requirements || null, contactName: input.contactName || null, contactPhone: input.contactPhone || null, contactEmail: input.contactEmail || null, moderationStatus: "pending", publishedAt: null });
  return { id: insertedId(result), status: "pending" as const };
}

export async function getMyProjects(ownerId: number) {
  const db = await getDb(); if (!db) return { available: false as const, items: [] };
  const items = await db.select().from(projects).where(eq(projects.ownerId, ownerId)).orderBy(desc(projects.createdAt));
  return { available: true as const, items: items.map(item => ({ ...item, images: parseJsonUrls(item.images) })) };
}

export async function updateProject(ownerId: number, id: number, input: ProjectInput) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const result = await db.update(projects).set({ ...input, images: JSON.stringify(input.images.slice(0, 12)), objectives: input.objectives || null, requirements: input.requirements || null, contactName: input.contactName || null, contactPhone: input.contactPhone || null, contactEmail: input.contactEmail || null, moderationStatus: "pending", rejectionReason: null, reviewedAt: null, publishedAt: null }).where(and(eq(projects.id, id), eq(projects.ownerId, ownerId)));
  return { saved: affected(result) > 0 };
}

export async function deleteProject(ownerId: number, id: number) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const result = await db.delete(projects).where(and(eq(projects.id, id), eq(projects.ownerId, ownerId)));
  return { deleted: affected(result) > 0 };
}

export async function toggleProjectFavorite(userId: number, projectId: number) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const existing = (await db.select().from(projectFavorites).where(and(eq(projectFavorites.userId, userId), eq(projectFavorites.projectId, projectId))).limit(1))[0];
  if (existing) { await db.delete(projectFavorites).where(eq(projectFavorites.id, existing.id)); return { favorite: false }; }
  await db.insert(projectFavorites).values({ userId, projectId }); return { favorite: true };
}

export async function reportProject(userId: number | null, projectId: number, reporterEmail: string | undefined, reason: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  await db.insert(projectReports).values({ projectId, reporterId: userId, reporterEmail: reporterEmail || null, reason }); return { saved: true };
}

export async function getProjectsForModerator(status?: "pending" | "approved" | "rejected" | "removed") {
  const db = await getDb(); if (!db) return [];
  return db.select({ project: projects, ownerName: users.name }).from(projects).innerJoin(users, eq(projects.ownerId, users.id)).where(status ? eq(projects.moderationStatus, status) : undefined).orderBy(desc(projects.createdAt));
}

export async function moderateProject(id: number, moderatorId: number, action: "approved" | "rejected" | "removed", rejectionReason?: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  if ((action === "rejected" || action === "removed") && !rejectionReason?.trim()) throw new Error("A reason is required.");
  const result = await db.update(projects).set({ moderationStatus: action, moderatorId, rejectionReason: rejectionReason?.trim() || null, reviewedAt: new Date(), publishedAt: action === "approved" ? new Date() : null }).where(and(eq(projects.id, id), eq(projects.moderationStatus, "pending")));
  if (!affected(result)) throw new Error("Only pending projects can be moderated."); return { updated: true, status: action };
}

function parsePrice(value: string | null | undefined) {
  if (!value) return null;
  const normalized = value.replace(/[^0-9,.-]/g, "").replace(/,(?=\d{1,3}$)/, ".").replace(/,/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? Number(parsed.toFixed(3)) : null;
}

export type CartLineInput = { productId: number; quantity: number };

async function getOrCreateCart(userId: number, dbOverride?: Awaited<ReturnType<typeof getDb>>) {
  const db = dbOverride ?? await getDb();
  if (!db) return null;
  const existing = await db.select().from(carts).where(eq(carts.userId, userId)).limit(1);
  if (existing[0]) return { db, cart: existing[0] };
  await db.insert(carts).values({ userId });
  const created = await db.select().from(carts).where(eq(carts.userId, userId)).limit(1);
  return created[0] ? { db, cart: created[0] } : null;
}

export async function getCart(userId: number) {
  const result = await getOrCreateCart(userId);
  if (!result) return { available: false as const, items: [], subtotal: 0 };
  const rows = await result.db.select({ item: cartItems, product: products })
    .from(cartItems).innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.cartId, result.cart.id));
  const items = rows.map(({ item, product }) => ({
    ...item,
    product,
    unitPrice: parsePrice(product.price),
    lineSubtotal: (parsePrice(product.price) ?? 0) * item.quantity,
  }));
  return { available: true as const, items, subtotal: items.reduce((sum, item) => sum + item.lineSubtotal, 0) };
}

export async function syncCart(userId: number, input: CartLineInput[]) {
  const result = await getOrCreateCart(userId);
  if (!result) throw new Error("Database is not available");
  for (const line of input) {
    const product = (await result.db.select().from(products).where(and(eq(products.id, line.productId), visibleProduct())).limit(1))[0];
    if (!product || product.stock === null || product.stock < line.quantity || !parsePrice(product.price)) {
      throw new Error(`« ${product?.name ?? line.productId} » n'est plus disponible dans cette quantité.`);
    }
    const existing = (await result.db.select().from(cartItems).where(and(eq(cartItems.cartId, result.cart.id), eq(cartItems.productId, line.productId))).limit(1))[0];
    if (existing) await result.db.update(cartItems).set({ quantity: line.quantity }).where(eq(cartItems.id, existing.id));
    else await result.db.insert(cartItems).values({ cartId: result.cart.id, productId: line.productId, quantity: line.quantity });
  }
  return getCart(userId);
}

export async function updateCartItem(userId: number, productId: number, quantity: number) {
  const result = await getOrCreateCart(userId);
  if (!result) throw new Error("Database is not available");
  const product = (await result.db.select().from(products).where(and(eq(products.id, productId), visibleProduct())).limit(1))[0];
  if (!product || product.stock === null || product.stock < quantity || !parsePrice(product.price)) throw new Error("Insufficient stock or unavailable product");
  await result.db.update(cartItems).set({ quantity }).where(and(eq(cartItems.cartId, result.cart.id), eq(cartItems.productId, productId)));
  return getCart(userId);
}

export async function removeCartItem(userId: number, productId: number) {
  const result = await getOrCreateCart(userId);
  if (!result) throw new Error("Database is not available");
  await result.db.delete(cartItems).where(and(eq(cartItems.cartId, result.cart.id), eq(cartItems.productId, productId)));
  return getCart(userId);
}

export async function clearCart(userId: number) {
  const result = await getOrCreateCart(userId);
  if (!result) throw new Error("Database is not available");
  await result.db.delete(cartItems).where(eq(cartItems.cartId, result.cart.id));
  return getCart(userId);
}

export type CreateOrderInput = { customerName: string; phone: string; deliveryAddress: string; deliveryInstructions?: string; paymentMethod: "cash_on_delivery" };

export async function createOrder(userId: number, input: CreateOrderInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.transaction(async (tx) => {
    const cart = (await tx.select().from(carts).where(eq(carts.userId, userId)).limit(1))[0];
    if (!cart) throw new Error("Cart is empty");
    const lines = await tx.select().from(cartItems).where(eq(cartItems.cartId, cart.id));
    if (!lines.length) throw new Error("Cart is empty");
    const verified: Array<{ line: typeof lines[number]; product: typeof products.$inferSelect; price: number }> = [];
    for (const line of lines) {
      const product = (await tx.select().from(products).where(and(eq(products.id, line.productId), visibleProduct())).limit(1))[0];
      const price = parsePrice(product?.price);
      if (!product || product.stock === null || line.quantity < 1 || line.quantity > product.stock || price === null) throw new Error(`« ${product?.name ?? line.productId} » n'est plus disponible dans cette quantité.`);
      verified.push({ line, product, price });
    }
    for (const item of verified) {
      const updated = await tx.update(products).set({ stock: sql`${products.stock} - ${item.line.quantity}` })
        .where(and(eq(products.id, item.product.id), sql`${products.stock} >= ${item.line.quantity}`));
      if (!affected(updated)) throw new Error(`« ${item.product.name} » n'est plus disponible dans cette quantité.`);
    }
    const subtotal = Number(verified.reduce((sum, item) => sum + item.price * item.line.quantity, 0).toFixed(3));
    const reference = `RJ-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const orderResult = await tx.insert(orders).values({ userId, reference, customerName: input.customerName, phone: input.phone, deliveryAddress: input.deliveryAddress, deliveryInstructions: input.deliveryInstructions || null, paymentMethod: input.paymentMethod, subtotal: subtotal.toFixed(3), deliveryFee: "0.000", total: subtotal.toFixed(3) });
    const orderId = insertedId(orderResult);
    await tx.insert(orderItems).values(verified.map(({ line, product, price }) => ({ orderId, productId: product.id, productName: product.name, productSlug: product.slug, productImage: product.image, unitPrice: price.toFixed(3), quantity: line.quantity, lineTotal: (price * line.quantity).toFixed(3) })));
    await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    return { reference };
  });
}

export async function getOrders(userId: number) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] };
  const items = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  return { available: true as const, items };
}

export async function getOrderByReference(userId: number, reference: string) {
  const db = await getDb();
  if (!db) return undefined;
  const order = (await db.select().from(orders).where(and(eq(orders.userId, userId), eq(orders.reference, reference))).limit(1))[0];
  if (!order) return undefined;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return { order, items };
}

export async function getProductBySlug(slug: string) {
  const db = await getDb(); if (!db) return undefined;
  const item = (await db.select().from(products).where(and(eq(products.slug, slug), visibleProduct())).limit(1))[0];
  if (!item) return undefined;
  const comparison = await db.select().from(products).where(and(eq(products.name, item.name), visibleProduct())).orderBy(asc(products.storeName));
  return { product: item, comparison };
}

export async function getActiveOffers(category?: string) {
  const db = await getDb();
  if (!db) return { available: false, items: [] };
  const now = new Date();
  const filters = [
    eq(offers.status, "approved"),
    sql`${offers.startsAt} <= ${now}`,
    sql`${offers.expiresAt} >= ${now}`,
    visibleMerchant(offers.merchantName),
  ];
  if (category && category !== "all") filters.push(eq(offers.category, category));
  const items = await db.select().from(offers).where(and(...filters)).orderBy(asc(offers.expiresAt), desc(offers.createdAt));
  return { available: true, items };
}

export async function getOfferBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const item = (await db.select().from(offers).where(and(eq(offers.slug, slug), inArray(offers.status, ["approved", "expired"]), visibleMerchant(offers.merchantName))).limit(1))[0];
  return item;
}

export type MerchantRegistrationInput = {
  businessName: string;
  category: string;
  contactName: string;
  phone: string;
  email?: string;
  address: string;
  description?: string;
  details?: RegistrationDetails;
  /** Compte connecté qui envoie l'inscription (permet le rattachement automatique à l'approbation). */
  userId?: number;
};

export async function createMerchantRegistration(input: MerchantRegistrationInput) {
  const db = await getDb();
  if (!db) return { saved: false as const };
  await db.insert(merchantRegistrations).values({
    ...input,
    email: input.email || null,
    description: input.description || null,
    details: input.details ? JSON.stringify(input.details) : null,
    userId: input.userId ?? null,
  });
  return { saved: true as const };
}

export async function subscribeNewsletter(email: string) {
  const db = await getDb();
  if (!db) return { saved: false as const, duplicate: false as const };
  try {
    await db.insert(newsletterSubscriptions).values({ email });
    return { saved: true as const, duplicate: false as const };
  } catch (error) {
    if (String(error).toLowerCase().includes("duplicate")) {
      return { saved: false as const, duplicate: true as const };
    }
    throw error;
  }
}

export async function getServices(input: { q?: string; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const where = and(input.q ? or(like(services.name, `%${input.q}%`), like(services.businessName, `%${input.q}%`), like(services.category, `%${input.q}%`)) : undefined, visibleMerchant(services.businessName));
  const offset = (input.page - 1) * input.pageSize;
  const [items, totalRows] = await Promise.all([db.select().from(services).where(where).orderBy(asc(services.businessName)).limit(input.pageSize).offset(offset), db.select({ value: count() }).from(services).where(where)]);
  return { available: true, items, total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export async function getCatalogues(input: { q?: string; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const where = and(input.q ? or(like(catalogues.businessName, `%${input.q}%`), like(catalogues.description, `%${input.q}%`), like(catalogues.category, `%${input.q}%`)) : undefined, visibleMerchant(catalogues.businessName));
  const offset = (input.page - 1) * input.pageSize;
  const [items, totalRows] = await Promise.all([db.select().from(catalogues).where(where).orderBy(desc(catalogues.checkedAt)).limit(input.pageSize).offset(offset), db.select({ value: count() }).from(catalogues).where(where)]);
  return { available: true, items, total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export async function globalSearch(q: string) {
  const db = await getDb(); if (!db || !q.trim()) return { available: Boolean(db), businesses: [], products: [], services: [] };
  const term = `%${q.trim()}%`;
  const nameIds = await idsMatchingNames(term);
  const [businessResults, productResults, serviceResults] = await Promise.all([
    db.select().from(businesses).where(and(visibleBusiness(), or(inArray(businesses.id, nameIds), like(businesses.name, term), like(businesses.category, term), like(businesses.address, term)))).limit(5),
    db.select().from(products).where(and(visibleProduct(), or(like(products.name, term), like(products.brand, term), like(products.storeName, term)))).limit(5),
    db.select().from(services).where(and(visibleMerchant(services.businessName), or(like(services.name, term), like(services.businessName, term)))).limit(5),
  ]);
  return { available: true, businesses: businessResults, products: productResults, services: serviceResults };
}
