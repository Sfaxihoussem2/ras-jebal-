import { bigint, decimal, index, int, mediumtext, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "pro", "moderator", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});



/** Credentials are stored separately so legacy user records remain intact. */
export const emailCredentials = mysqlTable("email_credentials", {
  userId: int("userId").primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const auditLog = mysqlTable("audit_log", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  userName: varchar("userName", { length: 160 }),
  role: varchar("role", { length: 20 }).notNull(),
  action: varchar("action", { length: 80 }).notNull(),
  target: varchar("target", { length: 255 }),
  detail: varchar("detail", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ byDate: index("audit_log_created").on(table.createdAt) }));

/** Code « mot de passe oublié » en cours : un seul par compte, jamais stocké en clair. */
export const passwordResets = mysqlTable("password_resets", {
  userId: int("userId").primaryKey(),
  codeHash: varchar("codeHash", { length: 64 }).notNull(),
  attempts: int("attempts").default(0).notNull(),
  sentAt: timestamp("sentAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").defaultNow().notNull(),
  windowStart: timestamp("windowStart").defaultNow().notNull(),
  sentCount: int("sentCount").default(1).notNull(),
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
  /** Libellés choisis par l'administration ; `name` reste la clé de liaison avec les commerces. */
  labelFr: varchar("labelFr", { length: 160 }), labelAr: varchar("labelAr", { length: 160 }), labelEn: varchar("labelEn", { length: 160 }),
  hiddenAt: timestamp("hiddenAt"),
  position: int("position").default(0).notNull(),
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
  logoUrl: text("logoUrl"),
  hours: text("hours"),
  services: text("services"),
  products: text("products"),
  prices: text("prices"),
  cataloguesPromotions: text("cataloguesPromotions"),
  deliveryPayment: text("deliveryPayment"),
  source: text("source"),
  verification: varchar("verification", { length: 80 }),
  verifiedAt: varchar("verifiedAt", { length: 32 }),
  /** Suspendu par l'administration : absent du site public. */
  hiddenAt: timestamp("hiddenAt"),
  /** Masqué par son propriétaire, qui peut la remettre en ligne. */
  pausedAt: timestamp("pausedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Noms affichés, validés par l'administration. `businesses.name` reste la clé de liaison. */
export const businessNames = mysqlTable("business_names", {
  businessId: int("businessId").primaryKey(),
  fr: varchar("fr", { length: 255 }).notNull(),
  ar: varchar("ar", { length: 255 }).notNull(),
  en: varchar("en", { length: 255 }).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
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
  // Inventory is intentionally nullable: existing catalogue rows do not have verified stock.
  stock: int("stock"),
  hiddenAt: timestamp("hiddenAt"),
  checkedAt: varchar("checkedAt", { length: 32 }),
  source: text("source"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const carts = mysqlTable("carts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const cartItems = mysqlTable("cart_items", {
  id: int("id").autoincrement().primaryKey(),
  cartId: int("cartId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  reference: varchar("reference", { length: 40 }).notNull().unique(),
  customerName: varchar("customerName", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 80 }).notNull(),
  deliveryAddress: text("deliveryAddress").notNull(),
  deliveryInstructions: text("deliveryInstructions"),
  paymentMethod: mysqlEnum("paymentMethod", ["cash_on_delivery"]).notNull(),
  paymentStatus: mysqlEnum("paymentStatus", ["pending", "paid", "failed"]).default("pending").notNull(),
  status: mysqlEnum("status", ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]).default("pending").notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 3 }).notNull(),
  deliveryFee: decimal("deliveryFee", { precision: 12, scale: 3 }).notNull().default("0"),
  total: decimal("total", { precision: 12, scale: 3 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const orderItems = mysqlTable("order_items", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 255 }).notNull(),
  productSlug: varchar("productSlug", { length: 240 }).notNull(),
  productImage: text("productImage"),
  unitPrice: decimal("unitPrice", { precision: 12, scale: 3 }).notNull(),
  quantity: int("quantity").notNull(),
  lineTotal: decimal("lineTotal", { precision: 12, scale: 3 }).notNull(),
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

export const listings = mysqlTable("listings", {
  id: int("id").autoincrement().primaryKey(),
  ownerId: int("ownerId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 120 }).notNull(),
  address: text("address"),
  price: varchar("price", { length: 100 }),
  transactionType: mysqlEnum("transactionType", ["sale", "rent"]).default("sale").notNull(),
  propertyType: varchar("propertyType", { length: 80 }),
  currency: varchar("currency", { length: 8 }).default("TND").notNull(),
  city: varchar("city", { length: 120 }),
  neighborhood: varchar("neighborhood", { length: 160 }),
  surfaceArea: decimal("surfaceArea", { precision: 12, scale: 2 }),
  landArea: decimal("landArea", { precision: 12, scale: 2 }),
  bedrooms: int("bedrooms"),
  bathrooms: int("bathrooms"),
  sellerType: mysqlEnum("sellerType", ["individual", "agency"]).default("individual").notNull(),
  contactName: varchar("contactName", { length: 160 }),
  contactPhone: varchar("contactPhone", { length: 80 }),
  contactWhatsapp: varchar("contactWhatsapp", { length: 80 }),
  imageUrls: text("imageUrls"),
  mainImageUrl: text("mainImageUrl"),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  featured: int("featured").default(0).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected", "sold", "rented", "expired", "unavailable"]).default("pending").notNull(),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const reports = mysqlTable("reports", {
  id: int("id").autoincrement().primaryKey(),
  listingId: int("listingId").notNull(),
  reporterEmail: varchar("reporterEmail", { length: 320 }),
  reason: text("reason").notNull(),
  status: mysqlEnum("status", ["open", "resolved"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const bookingRequests = mysqlTable("booking_requests", {
  id: int("id").autoincrement().primaryKey(),
  listingId: int("listingId").notNull(),
  requesterName: varchar("requesterName", { length: 160 }).notNull(),
  requesterPhone: varchar("requesterPhone", { length: 80 }).notNull(),
  message: text("message"),
  status: mysqlEnum("status", ["pending", "contacted", "closed"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const offers = mysqlTable("offers", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 240 }).notNull().unique(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  image: text("image"),
  category: varchar("category", { length: 160 }).notNull(),
  merchantName: varchar("merchantName", { length: 255 }).notNull(),
  originalPrice: varchar("originalPrice", { length: 100 }),
  discountedPrice: varchar("discountedPrice", { length: 100 }),
  discountPercentage: int("discountPercentage"),
  startsAt: timestamp("startsAt").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  status: mysqlEnum("status", ["draft", "pending", "approved", "expired", "unavailable"]).default("pending").notNull(),
  detailsUrl: varchar("detailsUrl", { length: 500 }),
  notifiedAt: timestamp("notifiedAt"),
  remindedAt: timestamp("remindedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const merchantRegistrations = mysqlTable("merchant_registrations", {
  id: int("id").autoincrement().primaryKey(),
  businessName: varchar("businessName", { length: 255 }).notNull(),
  category: varchar("category", { length: 160 }).notNull(),
  contactName: varchar("contactName", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 80 }).notNull(),
  email: varchar("email", { length: 320 }),
  address: text("address").notNull(),
  description: text("description"),
  userId: int("userId"),
  businessId: int("businessId"),
  /** JSON : voir shared/registration.ts */
  details: text("details"),
  rejectionReason: text("rejectionReason"),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const newsletterSubscriptions = mysqlTable("newsletter_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const reservations = mysqlTable("reservations", {
  id: int("id").autoincrement().primaryKey(),
  reservationReference: varchar("reservationReference", { length: 40 }).notNull().unique(),
  businessId: int("businessId").notNull(),
  customerId: int("customerId"),
  customerName: varchar("customerName", { length: 160 }).notNull(),
  customerPhone: varchar("customerPhone", { length: 80 }).notNull(),
  reservationDate: varchar("reservationDate", { length: 10 }).notNull(),
  reservationTime: varchar("reservationTime", { length: 5 }).notNull(),
  numberOfPeople: int("numberOfPeople").notNull(),
  customerNotes: text("customerNotes"),
  status: mysqlEnum("status", ["pending", "confirmed", "rejected", "cancelled"]).default("pending").notNull(),
  moderatorId: int("moderatorId"),
  moderatorNotes: text("moderatorNotes"),
  rejectionReason: text("rejectionReason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
});

export const reservationActions = mysqlTable("reservation_actions", {
  id: int("id").autoincrement().primaryKey(),
  reservationId: int("reservationId").notNull(),
  moderatorId: int("moderatorId").notNull(),
  action: mysqlEnum("action", ["approved", "rejected", "cancelled"]).notNull(),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  reservationId: int("reservationId"),
  kind: varchar("kind", { length: 40 }),
  url: varchar("url", { length: 500 }),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const newsSubmissions = mysqlTable("news_submissions", {
  id: int("id").autoincrement().primaryKey(),
  submitterId: int("submitterId"),
  submitterName: varchar("submitterName", { length: 160 }),
  submitterContact: varchar("submitterContact", { length: 320 }),
  sourceName: varchar("sourceName", { length: 120 }).notNull(),
  sourceUrl: varchar("sourceUrl", { length: 400 }).notNull(),
  network: mysqlEnum("network", ["Facebook", "Instagram", "Web", "Communauté"]).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  summary: text("summary").notNull(),
  category: varchar("category", { length: 120 }),
  location: varchar("location", { length: 160 }),
  mediaType: mysqlEnum("mediaType", ["none", "photo", "video"]).default("none").notNull(),
  mediaUrl: varchar("mediaUrl", { length: 500 }),
  originalPostUrl: varchar("originalPostUrl", { length: 500 }).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  rejectionReason: text("rejectionReason"),
  moderatorId: int("moderatorId"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  ownerId: int("ownerId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 280 }).notNull().unique(),
  shortDescription: varchar("shortDescription", { length: 500 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 120 }).notNull(),
  location: varchar("location", { length: 180 }).notNull(),
  images: text("images"),
  objectives: text("objectives"),
  requirements: text("requirements"),
  contactName: varchar("contactName", { length: 160 }),
  contactPhone: varchar("contactPhone", { length: 80 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  status: mysqlEnum("status", ["planned", "active", "completed", "archived"]).default("planned").notNull(),
  moderationStatus: mysqlEnum("moderationStatus", ["pending", "approved", "rejected", "removed"]).default("pending").notNull(),
  rejectionReason: text("rejectionReason"),
  moderatorId: int("moderatorId"),
  reviewedAt: timestamp("reviewedAt"),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const projectFavorites = mysqlTable("project_favorites", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  userId: int("userId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const projectReports = mysqlTable("project_reports", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  reporterId: int("reporterId"),
  reporterEmail: varchar("reporterEmail", { length: 320 }),
  reason: text("reason").notNull(),
  status: mysqlEnum("status", ["open", "resolved"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Business = typeof businesses.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Cart = typeof carts.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Catalogue = typeof catalogues.$inferSelect;
export type Listing = typeof listings.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type BookingRequest = typeof bookingRequests.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type MerchantRegistration = typeof merchantRegistrations.$inferSelect;
export type NewsletterSubscription = typeof newsletterSubscriptions.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
export type ReservationAction = typeof reservationActions.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type NewsSubmission = typeof newsSubmissions.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type ProjectFavorite = typeof projectFavorites.$inferSelect;
export type ProjectReport = typeof projectReports.$inferSelect;

// ---------------------------------------------------------------------------
// Modules de l'arborescence Miro : annuaires verticaux, demandes, transport,
// favoris/alertes, espace pro, données pratiques.
// ---------------------------------------------------------------------------

export const directoryEntries = mysqlTable("directory_entries", {
  id: int("id").autoincrement().primaryKey(),
  vertical: varchar("vertical", { length: 60 }).notNull(),
  slug: varchar("slug", { length: 240 }).notNull().unique(),
  title: varchar("title", { length: 255 }).notNull(),
  summary: varchar("summary", { length: 500 }),
  description: text("description"),
  address: text("address"),
  city: varchar("city", { length: 120 }),
  priceLabel: varchar("priceLabel", { length: 160 }),
  contactName: varchar("contactName", { length: 160 }),
  contactPhone: varchar("contactPhone", { length: 80 }),
  contactWhatsapp: varchar("contactWhatsapp", { length: 80 }),
  imageUrls: text("imageUrls"),
  attributes: text("attributes"),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  ownerId: int("ownerId"),
  featured: int("featured").default(0).notNull(),
  premiumUntil: timestamp("premiumUntil"),
  status: mysqlEnum("status", ["pending", "approved", "rejected", "expired", "unavailable"]).default("pending").notNull(),
  rejectionReason: text("rejectionReason"),
  expiresAt: timestamp("expiresAt"),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const directoryReports = mysqlTable("directory_reports", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  reporterEmail: varchar("reporterEmail", { length: 320 }),
  reason: text("reason").notNull(),
  status: mysqlEnum("status", ["open", "resolved"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const serviceRequests = mysqlTable("service_requests", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 40 }).notNull().unique(),
  kind: varchar("kind", { length: 40 }).notNull(),
  entryId: int("entryId"),
  businessId: int("businessId"),
  userId: int("userId"),
  name: varchar("name", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 80 }).notNull(),
  email: varchar("email", { length: 320 }),
  preferredDate: varchar("preferredDate", { length: 40 }),
  message: text("message"),
  payload: text("payload"),
  status: mysqlEnum("status", ["pending", "contacted", "confirmed", "closed"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const favorites = mysqlTable("favorites", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  targetType: varchar("targetType", { length: 40 }).notNull(),
  targetRef: varchar("targetRef", { length: 240 }).notNull(),
  label: varchar("label", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const alertSubscriptions = mysqlTable("alert_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  contact: varchar("contact", { length: 320 }).notNull(),
  topic: varchar("topic", { length: 120 }).notNull(),
  token: varchar("token", { length: 64 }).unique(),
  confirmedAt: timestamp("confirmedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const pushDevices = mysqlTable("push_devices", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  endpointHash: varchar("endpointHash", { length: 64 }).notNull().unique(),
  endpoint: text("endpoint").notNull(),
  p256dh: varchar("p256dh", { length: 255 }).notNull(),
  auth: varchar("auth", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const transportDrivers = mysqlTable("transport_drivers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  kind: mysqlEnum("kind", ["taxi", "louage"]).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 80 }).notNull(),
  plate: varchar("plate", { length: 40 }),
  line: varchar("line", { length: 160 }),
  available: int("available").default(0).notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  locationUpdatedAt: timestamp("locationUpdatedAt"),
  status: mysqlEnum("status", ["pending", "approved", "suspended"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const taxiRides = mysqlTable("taxi_rides", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 40 }).notNull().unique(),
  passengerName: varchar("passengerName", { length: 160 }).notNull(),
  passengerPhone: varchar("passengerPhone", { length: 80 }).notNull(),
  pickupLabel: varchar("pickupLabel", { length: 255 }),
  pickupLat: decimal("pickupLat", { precision: 10, scale: 7 }).notNull(),
  pickupLng: decimal("pickupLng", { precision: 10, scale: 7 }).notNull(),
  destination: varchar("destination", { length: 255 }),
  estimatedPrice: varchar("estimatedPrice", { length: 80 }),
  driverId: int("driverId"),
  status: mysqlEnum("status", ["requested", "accepted", "arrived", "completed", "cancelled"]).default("requested").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const louageReports = mysqlTable("louage_reports", {
  id: int("id").autoincrement().primaryKey(),
  driverId: int("driverId").notNull(),
  line: varchar("line", { length: 160 }).notNull(),
  event: mysqlEnum("event", ["arrived", "departed"]).notNull(),
  seatsFree: int("seatsFree"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const businessOwners = mysqlTable("business_owners", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  businessId: int("businessId").notNull(),
  role: varchar("role", { length: 10 }).$type<"owner" | "editor">().default("owner").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userBusiness: uniqueIndex("business_owners_user_business").on(table.userId, table.businessId) }));

export const businessInvites = mysqlTable("business_invites", {
  id: int("id").autoincrement().primaryKey(),
  businessId: int("businessId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  invitedBy: int("invitedBy").notNull(),
  expiresAt: timestamp("expiresAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ byBusiness: index("business_invites_business").on(table.businessId) }));

/** E-mails que le compte accepte de recevoir (les messages dans le site restent toujours actifs). */
export const notificationPrefs = mysqlTable("notification_prefs", {
  userId: int("userId").primaryKey(),
  requests: int("requests").default(1).notNull(),
  moderation: int("moderation").default(1).notNull(),
  offerEnding: int("offerEnding").default(1).notNull(),
});

export const businessEvents = mysqlTable("business_events", {
  id: int("id").autoincrement().primaryKey(),
  businessId: int("businessId").notNull(),
  type: mysqlEnum("type", ["view", "call", "whatsapp"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const practicalData = mysqlTable("practical_data", {
  key: varchar("key", { length: 80 }).primaryKey(),
  payload: text("payload").notNull(),
  updatedBy: int("updatedBy"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ---------------------------------------------------------------------------
// Prise de rendez-vous (barbiers, salons, médecins) : services, horaires, créneaux.
// ---------------------------------------------------------------------------

export const bookingSettings = mysqlTable("booking_settings", {
  entryId: int("entryId").primaryKey(),
  slotStepMin: int("slotStepMin").default(15).notNull(),
  minNoticeMin: int("minNoticeMin").default(60).notNull(),
  maxDaysAhead: int("maxDaysAhead").default(30).notNull(),
  capacity: int("capacity").default(1).notNull(),
  autoConfirm: int("autoConfirm").default(0).notNull(),
});

export const bookingServices = mysqlTable("booking_services", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  durationMin: int("durationMin").notNull(),
  priceLabel: varchar("priceLabel", { length: 80 }),
  active: int("active").default(1).notNull(),
  position: int("position").default(0).notNull(),
});

export const bookingHours = mysqlTable("booking_hours", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  weekday: int("weekday").notNull(), // 0 = lundi … 6 = dimanche
  openMin: int("openMin").notNull(),
  closeMin: int("closeMin").notNull(),
});

export const bookingDaysOff = mysqlTable("booking_days_off", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  reason: varchar("reason", { length: 160 }),
});

export const appointments = mysqlTable("appointments", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 40 }).notNull().unique(),
  entryId: int("entryId").notNull(),
  serviceId: int("serviceId").notNull(),
  userId: int("userId"),
  customerName: varchar("customerName", { length: 160 }).notNull(),
  customerPhone: varchar("customerPhone", { length: 80 }).notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  startMin: int("startMin").notNull(),
  endMin: int("endMin").notNull(),
  status: mysqlEnum("status", ["pending", "confirmed", "declined", "cancelled", "completed", "no_show"]).default("pending").notNull(),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ byEntryDate: index("appointments_entry_date").on(table.entryId, table.date) }));

// ---------------------------------------------------------------------------
// Mini-site commerce (carte/catalogue, photos) et avis clients.
// ---------------------------------------------------------------------------

export const businessItems = mysqlTable("business_items", {
  id: int("id").autoincrement().primaryKey(),
  businessId: int("businessId").notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  description: text("description"),
  priceLabel: varchar("priceLabel", { length: 80 }),
  imageUrl: varchar("imageUrl", { length: 500 }),
  available: int("available").default(1).notNull(),
  position: int("position").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ byBusiness: index("business_items_business").on(table.businessId) }));

export const businessPhotos = mysqlTable("business_photos", {
  id: int("id").autoincrement().primaryKey(),
  businessId: int("businessId").notNull(),
  url: varchar("url", { length: 500 }).notNull(),
  caption: varchar("caption", { length: 160 }),
  position: int("position").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ byBusiness: index("business_photos_business").on(table.businessId) }));

export const entryReviews = mysqlTable("entry_reviews", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  userId: int("userId").notNull(),
  authorName: varchar("authorName", { length: 160 }).notNull(),
  rating: int("rating").notNull(),
  comment: text("comment"),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ oneReviewPerUser: uniqueIndex("entry_reviews_entry_user").on(table.entryId, table.userId) }));

// ---------------------------------------------------------------------------
// File d'attente des salons (tickets sans rendez-vous, écran TV). Les services, horaires et
// congés viennent des tables booking_*. Les dates en *At sont des millisecondes epoch.
// ---------------------------------------------------------------------------

export const salonSettings = mysqlTable("salon_settings", {
  entryId: int("entryId").primaryKey(),
  enabled: int("enabled").default(0).notNull(),
  paused: int("paused").default(0).notNull(),
  appointments: int("appointments").default(1).notNull(),
  accent: varchar("accent", { length: 7 }).default("#004e89").notNull(),
  theme: mysqlEnum("theme", ["light", "dark"]).default("light").notNull(),
  welcome: varchar("welcome", { length: 200 }),
  logoMediaId: int("logoMediaId"),
  defaultDurationMin: int("defaultDurationMin").default(25).notNull(),
  reviewUrl: varchar("reviewUrl", { length: 500 }),
  dailyReport: int("dailyReport").default(0).notNull(),
  lastReportDate: varchar("lastReportDate", { length: 10 }),
  tvToken: varchar("tvToken", { length: 64 }).notNull(),
});

export const salonMedia = mysqlTable("salon_media", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  mime: varchar("mime", { length: 40 }).notNull(),
  data: mediumtext("data").notNull(), // base64
});

export const salonBarbers = mysqlTable("salon_barbers", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  photoMediaId: int("photoMediaId"),
  active: int("active").default(1).notNull(),
  deleted: int("deleted").default(0).notNull(), // conservé pour les statistiques
}, table => ({ byEntry: index("salon_barbers_entry").on(table.entryId) }));

export const salonTickets = mysqlTable("salon_tickets", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  day: varchar("day", { length: 10 }).notNull(),
  number: int("number").notNull(),
  token: varchar("token", { length: 64 }).notNull(), // partagé par les tickets d'une même famille
  barberId: int("barberId").notNull(),
  anyBarber: int("anyBarber").default(0).notNull(),
  serviceId: int("serviceId"),
  serviceName: varchar("serviceName", { length: 160 }),
  durationMin: int("durationMin").notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  child: int("child").default(0).notNull(),
  userId: int("userId"),
  status: mysqlEnum("status", ["waiting", "called", "serving", "done", "no_show", "cancelled"]).default("waiting").notNull(),
  createdAt: bigint("createdAt", { mode: "number" }).notNull(),
  calledAt: bigint("calledAt", { mode: "number" }),
  startedAt: bigint("startedAt", { mode: "number" }),
  finishedAt: bigint("finishedAt", { mode: "number" }),
}, table => ({ byNumber: uniqueIndex("salon_tickets_number").on(table.entryId, table.day, table.number), byToken: index("salon_tickets_token").on(table.token) }));

export const salonSlides = mysqlTable("salon_slides", {
  id: int("id").autoincrement().primaryKey(),
  entryId: int("entryId").notNull(),
  kind: mysqlEnum("kind", ["offer", "partner", "ticker"]).default("offer").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  body: varchar("body", { length: 500 }),
  mediaId: int("mediaId"),
  layout: mysqlEnum("layout", ["split", "full"]).default("split").notNull(),
  startDate: varchar("startDate", { length: 10 }),
  endDate: varchar("endDate", { length: 10 }),
  seconds: int("seconds").default(10).notNull(),
  active: int("active").default(1).notNull(),
  position: int("position").default(0).notNull(),
}, table => ({ byEntry: index("salon_slides_entry").on(table.entryId) }));

// ---------------------------------------------------------------------------
// Livraison de repas : une commande peut réunir plusieurs établissements, un seul livreur les collecte.
// ---------------------------------------------------------------------------

export const deliveryStores = mysqlTable("delivery_stores", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 160 }).notNull().unique(),
  businessId: int("businessId"), // fiche de l'annuaire : ses gérants gèrent aussi la livraison
  ownerId: int("ownerId"), // compte qui a demandé l'inscription
  name: varchar("name", { length: 160 }).notNull(),
  kind: mysqlEnum("kind", ["restaurant", "patisserie"]).default("restaurant").notNull(),
  tagline: varchar("tagline", { length: 200 }),
  cover: varchar("cover", { length: 500 }),
  phone: varchar("phone", { length: 80 }),
  address: varchar("address", { length: 500 }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  prepMin: int("prepMin").default(20).notNull(),
  prepMax: int("prepMax").default(35).notNull(),
  hours: text("hours").notNull(), // JSON WeekHours
  options: text("options").notNull(), // JSON OptionGroup[]
  accepting: int("accepting").default(1).notNull(), // pause décidée par l'établissement
  status: mysqlEnum("status", ["pending", "approved", "suspended"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const deliveryItems = mysqlTable("delivery_items", {
  id: int("id").autoincrement().primaryKey(),
  storeId: int("storeId").notNull(),
  section: varchar("section", { length: 80 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  ingredients: text("ingredients").notNull(), // JSON string[] : le client peut les retirer
  price: decimal("price", { precision: 10, scale: 3 }).notNull(),
  image: varchar("image", { length: 500 }),
  imageCredit: varchar("imageCredit", { length: 400 }),
  popular: int("popular").default(0).notNull(),
  available: int("available").default(1).notNull(),
  position: int("position").default(0).notNull(),
}, table => ({ byStore: index("delivery_items_store").on(table.storeId) }));

export const deliveryCouriers = mysqlTable("delivery_couriers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 80 }).notNull(),
  vehicle: mysqlEnum("vehicle", ["scooter", "bike", "car"]).default("scooter").notNull(),
  plate: varchar("plate", { length: 40 }),
  status: mysqlEnum("status", ["pending", "approved", "suspended"]).default("pending").notNull(),
  online: int("online").default(0).notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  locationUpdatedAt: timestamp("locationUpdatedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const deliveryAddresses = mysqlTable("delivery_addresses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  kind: mysqlEnum("kind", ["home", "apartment", "work", "other"]).default("home").notNull(),
  address: varchar("address", { length: 300 }).notNull(),
  details: varchar("details", { length: 500 }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ byUser: index("delivery_addresses_user").on(table.userId) }));

export const deliveryOrders = mysqlTable("delivery_orders", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 40 }).notNull().unique(),
  userId: int("userId").notNull(),
  courierId: int("courierId"),
  customerName: varchar("customerName", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 80 }).notNull(),
  address: varchar("address", { length: 300 }).notNull(),
  addressDetails: varchar("addressDetails", { length: 500 }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  status: mysqlEnum("status", ["placed", "assigned", "delivering", "delivered", "cancelled"]).default("placed").notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 3 }).notNull(),
  deliveryFee: decimal("deliveryFee", { precision: 12, scale: 3 }).notNull(),
  total: decimal("total", { precision: 12, scale: 3 }).notNull(), // payé en espèces au livreur
  cancelReason: varchar("cancelReason", { length: 300 }),
  rating: int("rating"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  assignedAt: timestamp("assignedAt"),
  deliveredAt: timestamp("deliveredAt"),
}, table => ({ byUser: index("delivery_orders_user").on(table.userId), byStatus: index("delivery_orders_status").on(table.status), byCourier: index("delivery_orders_courier").on(table.courierId) }));

/** Part d'une commande préparée par un établissement. */
export const deliveryParts = mysqlTable("delivery_parts", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  storeId: int("storeId").notNull(),
  status: mysqlEnum("status", ["new", "accepted", "ready", "collected", "rejected"]).default("new").notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 3 }).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ onePerStore: uniqueIndex("delivery_parts_order_store").on(table.orderId, table.storeId), byStore: index("delivery_parts_store").on(table.storeId, table.status) }));

export const deliveryLines = mysqlTable("delivery_lines", {
  id: int("id").autoincrement().primaryKey(),
  partId: int("partId").notNull(),
  itemId: int("itemId").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  image: varchar("image", { length: 500 }),
  quantity: int("quantity").notNull(),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 3 }).notNull(), // suppléments compris
  extras: text("extras").notNull(), // JSON OptionChoice[]
  removed: text("removed").notNull(), // JSON string[]
  note: varchar("note", { length: 300 }),
}, table => ({ byPart: index("delivery_lines_part").on(table.partId) }));

/* Services proposés par chaque établissement et réservation de tables (module M1). */
export const businessServiceConfig = mysqlTable("business_service_config", {
  businessId: int("businessId").primaryKey(),
  reservation: int("reservation").default(0).notNull(),
  delivery: int("delivery").default(0).notNull(),
  dineIn: int("dineIn").default(0).notNull(),
  takeaway: int("takeaway").default(0).notNull(),
  slots: varchar("slots", { length: 500 }).default("12:00,13:00,19:00,19:30,20:00,20:30,21:00").notNull(),
  pickupSlots: varchar("pickupSlots", { length: 500 }).default("ASAP,12:30,13:00,13:30,19:30,20:00,20:30").notNull(),
});
export const businessTables = mysqlTable("business_tables", {
  id: int("id").autoincrement().primaryKey(),
  businessId: int("businessId").notNull(),
  label: varchar("label", { length: 40 }).notNull(),
  zone: varchar("zone", { length: 60 }).notNull(),
  seats: int("seats").notNull(),
  active: int("active").default(1).notNull(),
}, t => ({ byBusiness: index("business_tables_business").on(t.businessId) }));
export const tableBookings = mysqlTable("table_bookings", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 16 }).notNull().unique(),
  businessId: int("businessId").notNull(),
  tableId: int("tableId").notNull(),
  userId: int("userId"),
  date: varchar("date", { length: 10 }).notNull(),
  time: varchar("time", { length: 5 }).notNull(),
  people: int("people").notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  status: mysqlEnum("status", ["confirmed", "cancelled"]).default("confirmed").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ slot: index("table_bookings_slot").on(t.businessId, t.date) }));
