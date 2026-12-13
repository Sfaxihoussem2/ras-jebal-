import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const prayerSubscriptions = mysqlTable("prayer_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  endpointHash: varchar("endpointHash", { length: 64 }).notNull().unique(),
  endpoint: text("endpoint").notNull(),
  p256dh: varchar("p256dh", { length: 255 }).notNull(),
  auth: varchar("auth", { length: 255 }).notNull(),
  enabled: int("enabled").default(1).notNull(),
  prayers: text("prayers").notNull(),
  offsetMinutes: int("offsetMinutes").default(0).notNull(),
  soundEnabled: int("soundEnabled").default(1).notNull(),
  locale: varchar("locale", { length: 8 }).default("ar").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const prayerNotificationClaims = mysqlTable("prayer_notification_claims", {
  id: int("id").autoincrement().primaryKey(),
  notificationKey: varchar("notificationKey", { length: 255 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 160 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  count: int("count").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const businesses = mysqlTable("businesses", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(),
  slug: varchar("slug", { length: 220 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  category: varchar("category", { length: 255 }).notNull(),
  subcategory: text("subcategory"),
  description: text("description"),
  address: text("address"),
  gps: varchar("gps", { length: 255 }),
  phone: varchar("phone", { length: 255 }),
  whatsapp: varchar("whatsapp", { length: 255 }),
  facebook: text("facebook"),
  instagram: text("instagram"),
  tiktok: text("tiktok"),
  website: text("website"),
  hours: text("hours"),
  services: text("services"),
  products: text("products"),
  prices: text("prices"),
  cataloguesPromotions: text("cataloguesPromotions"),
  deliveryPayment: text("deliveryPayment"),
  source: text("source"),
  verification: varchar("verification", { length: 80 }),
  verifiedAt: varchar("verifiedAt", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(),
  slug: varchar("slug", { length: 240 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  storeName: varchar("storeName", { length: 255 }).notNull(),
  category: varchar("category", { length: 255 }),
  brand: varchar("brand", { length: 255 }),
  reference: varchar("reference", { length: 255 }),
  description: text("description"),
  format: text("format"),
  price: varchar("price", { length: 100 }),
  oldPrice: varchar("oldPrice", { length: 100 }),
  promotion: text("promotion"),
  image: text("image"),
  availability: text("availability"),
  checkedAt: varchar("checkedAt", { length: 32 }),
  source: text("source"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const services = mysqlTable("services", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(),
  businessName: varchar("businessName", { length: 255 }).notNull(),
  category: varchar("category", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  price: varchar("price", { length: 100 }),
  duration: varchar("duration", { length: 100 }),
  bookingOrQueue: text("bookingOrQueue"),
  checkedAt: varchar("checkedAt", { length: 32 }),
  source: text("source"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const catalogues = mysqlTable("catalogues", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(),
  businessName: varchar("businessName", { length: 255 }).notNull(),
  category: varchar("category", { length: 255 }).notNull(),
  type: varchar("type", { length: 160 }),
  description: text("description"),
  source: text("source"),
  checkedAt: varchar("checkedAt", { length: 32 }),
  status: varchar("status", { length: 80 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Business = typeof businesses.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Catalogue = typeof catalogues.$inferSelect;
