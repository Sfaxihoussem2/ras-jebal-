import { and, asc, count, desc, eq, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, businesses, catalogues, categories, prayerNotificationClaims, prayerSubscriptions, products, services, users } from "../drizzle/schema";
import { createHash } from "node:crypto";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;
let _dbChecked = false;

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
    db.select({ value: count() }).from(businesses), db.select({ value: count() }).from(products), db.select({ value: count() }).from(services), db.select({ value: count() }).from(catalogues), db.select({ value: count() }).from(categories),
  ]);
  return { available: true, businesses: Number(businessCount[0]?.value ?? 0), products: Number(productCount[0]?.value ?? 0), services: Number(serviceCount[0]?.value ?? 0), catalogues: Number(catalogueCount[0]?.value ?? 0), categories: Number(categoryCount[0]?.value ?? 0) };
}

export async function getCategories() {
  const db = await getDb(); if (!db) return { available: false, items: [] };
  return { available: true, items: await db.select().from(categories).orderBy(desc(categories.count), asc(categories.name)) };
}

export async function getBusinesses(input: { q?: string; category?: string; verified?: boolean; sort?: "name" | "category"; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const filters = [];
  if (input.q) {
    const q = `%${input.q}%`;
    filters.push(or(like(businesses.name, q), like(businesses.category, q), like(businesses.subcategory, q), like(businesses.address, q), like(businesses.description, q)));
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
  const result = await db.select().from(businesses).where(eq(businesses.slug, slug)).limit(1);
  if (!result[0]) return undefined;
  const business = result[0];
  const [businessProducts, businessServices, businessCatalogues] = await Promise.all([
    db.select().from(products).where(eq(products.storeName, business.name)).orderBy(asc(products.name)),
    db.select().from(services).where(eq(services.businessName, business.name)).orderBy(asc(services.name)),
    db.select().from(catalogues).where(eq(catalogues.businessName, business.name)).orderBy(desc(catalogues.checkedAt)),
  ]);
  return { business, products: businessProducts, services: businessServices, catalogues: businessCatalogues };
}

export async function getProducts(input: { q?: string; category?: string; store?: string; sort?: "relevance" | "name" | "store"; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const filters = [];
  if (input.q) { const q = `%${input.q}%`; filters.push(or(like(products.name, q), like(products.brand, q), like(products.category, q), like(products.storeName, q))); }
  if (input.category && input.category !== "all") {
    const catTerm = `%${input.category.trim()}%`;
    filters.push(or(eq(products.category, input.category), like(products.category, catTerm)));
  }
  if (input.store && input.store !== "all") filters.push(eq(products.storeName, input.store));
  const where = filters.length ? and(...filters) : undefined;
  const offset = (input.page - 1) * input.pageSize;
  const orderBy = input.sort === "store" ? [asc(products.storeName), asc(products.name)] : [asc(products.name)];
  const [items, totalRows] = await Promise.all([
    db.select().from(products).where(where).orderBy(...orderBy).limit(input.pageSize).offset(offset),
    db.select({ value: count() }).from(products).where(where),
  ]);
  return { available: true, items, total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export async function getProductBySlug(slug: string) {
  const db = await getDb(); if (!db) return undefined;
  const item = (await db.select().from(products).where(eq(products.slug, slug)).limit(1))[0];
  if (!item) return undefined;
  const comparison = await db.select().from(products).where(eq(products.name, item.name)).orderBy(asc(products.storeName));
  return { product: item, comparison };
}

export async function getServices(input: { q?: string; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const where = input.q ? or(like(services.name, `%${input.q}%`), like(services.businessName, `%${input.q}%`), like(services.category, `%${input.q}%`)) : undefined;
  const offset = (input.page - 1) * input.pageSize;
  const [items, totalRows] = await Promise.all([db.select().from(services).where(where).orderBy(asc(services.businessName)).limit(input.pageSize).offset(offset), db.select({ value: count() }).from(services).where(where)]);
  return { available: true, items, total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export async function getCatalogues(input: { q?: string; page: number; pageSize: number }) {
  const db = await getDb(); if (!db) return { available: false, items: [], total: 0, page: input.page, pageSize: input.pageSize };
  const where = input.q ? or(like(catalogues.businessName, `%${input.q}%`), like(catalogues.description, `%${input.q}%`), like(catalogues.category, `%${input.q}%`)) : undefined;
  const offset = (input.page - 1) * input.pageSize;
  const [items, totalRows] = await Promise.all([db.select().from(catalogues).where(where).orderBy(desc(catalogues.checkedAt)).limit(input.pageSize).offset(offset), db.select({ value: count() }).from(catalogues).where(where)]);
  return { available: true, items, total: Number(totalRows[0]?.value ?? 0), page: input.page, pageSize: input.pageSize };
}

export async function globalSearch(q: string) {
  const db = await getDb(); if (!db || !q.trim()) return { available: Boolean(db), businesses: [], products: [], services: [] };
  const term = `%${q.trim()}%`;
  const [businessResults, productResults, serviceResults] = await Promise.all([
    db.select().from(businesses).where(or(like(businesses.name, term), like(businesses.category, term), like(businesses.address, term))).limit(5),
    db.select().from(products).where(or(like(products.name, term), like(products.brand, term), like(products.storeName, term))).limit(5),
    db.select().from(services).where(or(like(services.name, term), like(services.businessName, term))).limit(5),
  ]);
  return { available: true, businesses: businessResults, products: productResults, services: serviceResults };
}
