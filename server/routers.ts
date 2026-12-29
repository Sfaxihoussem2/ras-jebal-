import { tableRouter } from "./tableBooking";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { startSession } from "./_core/emailAuth";
import { registrationDetails } from "../shared/registration";
import * as team from "./proTeam";
import { getRasJebelWeather } from "./weather";
import { adminRouter } from "./adminRouter";
import { imageRef } from "./imageRef";
import { publicSettings } from "./siteSettings";
import { businessServiceConfigSchema } from "../shared/businessServices";
import { canManageBusinessServices, getBookedTablesForSlot, getBusinessServiceConfig, saveBusinessServiceConfig } from "./businessServices";
import { adminProcedure, moderatorProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  getBusinessBySlug,
  getBusinesses,
  getCatalogStats,
  getCatalogues,
  getActiveOffers,
  getOfferBySlug,
  getCategories,
  getProductBySlug,
  getProducts,
  getServices,
  globalSearch,
  removePrayerSubscription,
  savePrayerSubscription,
  createMerchantRegistration,
  subscribeNewsletter,
  clearCart,
  createOrder,
  getCart,
  getOrderByReference,
  getOrders,
  removeCartItem,
  syncCart,
  updateCartItem,
  getPropertyListings,
  getPropertyDetail,
  createProperty,
  reportProperty,
  updateProperty,
  deleteProperty,
  createReservation,
  getCustomerReservations,
  cancelCustomerReservation,
  getReservationsForAdmin,
  getReservationForAdmin,
  moderateReservation,
  getNotifications,
  createNewsSubmission,
  getApprovedNewsSubmissions,
  getNewsSubmissionsForModerator,
  moderateNewsSubmission,
  getProjects,
  getProjectBySlug,
  createProject,
  getMyProjects,
  updateProject,
  deleteProject,
  toggleProjectFavorite,
  reportProject,
  getProjectsForModerator,
  moderateProject,
} from "./db";
import { uploadPropertyImage } from "./storage";
import {
  addCommunityNews,
  getRasJebelBuses,
  getRasJebelHeritage,
  getRasJebelInfluencers,
  getRasJebelNearbyCommunity,
  getRasJebelNews,
  getRasJebelBonsPlans,
  getRasJebelPharmacies,
  getRasJebelPrayerTimes,
  getRasJebelPublicServices,
} from "./externalData";
import { validatePrayerPreferences } from "./prayerPreferences";
import * as mod from "./modules";
import * as notify from "./notify";
import * as roles from "./roles";
import * as booking from "./booking";
import * as community from "./community";
import * as businessNames from "./businessNames";
import * as accountSelf from "./accountSelf";
import * as landing from "./catalogLanding";
import * as proStats from "./proStats";
import { announceOrder, listOrders, setOrderStatus } from "./orderAdmin";
import { ORDER_STATUSES } from "../shared/orders";
import { moderateProperty, openPropertyReports, pendingProperties, resolvePropertyReport, withdrawProperty } from "./propertyModeration";
import { salonRouter } from "./salonRouter";
import { deliveryRouter } from "./deliveryRouter";
import { ROLES } from "@shared/const";
import { TRPCError } from "@trpc/server";

const searchText = z.string().trim().max(100).optional();
const pageInput = z.object({
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(1).max(50).default(12),
});


const projectInput = z.object({
  title: z.string().trim().min(3).max(255), shortDescription: z.string().trim().min(10).max(500), description: z.string().trim().min(20).max(20_000), category: z.string().trim().min(2).max(120), location: z.string().trim().min(2).max(180), images: z.array(imageRef).max(12), objectives: z.string().trim().max(5000).optional(), requirements: z.string().trim().max(5000).optional(), contactName: z.string().trim().max(160).optional(), contactPhone: z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/).optional().or(z.literal("")), contactEmail: z.string().trim().email().max(320).optional().or(z.literal("")), status: z.enum(["planned", "active", "completed", "archived"]),
});


const phone = z.string().trim().min(6).max(80);
const verticalKey = z.string().trim().regex(/^[a-z][a-z0-9-]{1,59}$/);
const directoryInput = z.object({
  vertical: verticalKey,
  title: z.string().trim().min(3).max(255),
  summary: z.string().trim().max(500).optional(),
  description: z.string().trim().max(10_000).optional(),
  address: z.string().trim().max(1000).optional(),
  city: z.string().trim().max(120).optional(),
  priceLabel: z.string().trim().max(160).optional(),
  contactName: z.string().trim().max(160).optional(),
  contactPhone: phone,
  contactWhatsapp: z.string().trim().max(80).optional(),
  images: z.array(imageRef).max(10).optional(),
  attributes: z.record(z.string().max(60), z.string().max(500)).optional(),
  expiresInDays: z.number().int().min(1).max(365).optional(),
});
const inviteToken = z.string().regex(/^[a-f0-9]{48}$/);
const PRACTICAL_KEYS = ["pharmacy_guards", "bus_notices", "taxi_tariff"] as const;

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, secure: ctx.req.secure || ctx.req.get("x-forwarded-proto") === "https", maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  catalog: router({
    settings: publicProcedure.query(() => publicSettings()),
    suggest: publicProcedure.input(z.object({ q: z.string().trim().min(2).max(60) })).query(({ input }) => landing.suggest(input.q)),
    pins: publicProcedure.input(z.object({ q: searchText, category: z.string().trim().max(255).optional(), verified: z.boolean().optional() })).query(({ input }) => landing.businessPins(input)),
    names: publicProcedure.query(() => businessNames.publicNames()),
    landing: publicProcedure.input(z.object({ slug: z.string().trim().min(1).max(160) })).query(({ input }) => landing.categoryLanding(input.slug)),
    searchAll: publicProcedure.input(z.object({ q: z.string().trim().min(1).max(100) })).query(({ input }) => landing.searchAll(input.q)),
    stats: publicProcedure.query(() => getCatalogStats()),
    categories: publicProcedure.query(() => getCategories()),
    businesses: publicProcedure
      .input(
        pageInput.extend({
          q: searchText,
          category: searchText,
          verified: z.boolean().optional(),
          sort: z.enum(["name", "category"]).optional(),
        })
      )
      .query(({ input }) => getBusinesses(input)),
    businessBySlug: publicProcedure
      .input(z.object({ slug: z.string().min(1) }))
      .query(({ input }) => getBusinessBySlug(input.slug)),
    products: publicProcedure
      .input(
        pageInput.extend({
          q: searchText,
          category: searchText,
          store: searchText,
          minPrice: z.number().nonnegative().optional(),
          maxPrice: z.number().nonnegative().optional(),
          sort: z.enum(["relevance", "name", "store", "priceAsc", "priceDesc", "newest"]).optional(),
        })
      )
      .query(({ input }) => getProducts(input)),
    productBySlug: publicProcedure
      .input(z.object({ slug: z.string().min(1) }))
      .query(({ input }) => getProductBySlug(input.slug)),
    services: publicProcedure.input(pageInput.extend({ q: searchText })).query(({ input }) => getServices(input)),
    catalogues: publicProcedure.input(pageInput.extend({ q: searchText })).query(({ input }) => getCatalogues(input)),
    search: publicProcedure.input(z.object({ q: z.string().trim().min(1).max(100) })).query(({ input }) => globalSearch(input.q)),
    pharmacies: publicProcedure.query(() => getRasJebelPharmacies()),
    weather: publicProcedure.query(() => getRasJebelWeather()),
    buses: publicProcedure.query(() => getRasJebelBuses()),
    publicServices: publicProcedure.query(() => getRasJebelPublicServices()),
    prayerTimes: publicProcedure.query(() => getRasJebelPrayerTimes()),
    prayerPushPublicKey: publicProcedure.query(() => ({
      publicKey: process.env.VAPID_PUBLIC_KEY ?? null,
      configured: Boolean(
        process.env.VAPID_PUBLIC_KEY &&
        process.env.VAPID_PRIVATE_KEY &&
        process.env.VAPID_SUBJECT
      ),
    })),
    savePrayerPreferences: publicProcedure
      .input(z.object({
        endpoint: z.string().url(),
        p256dh: z.string().min(1),
        auth: z.string().min(1),
        enabled: z.boolean(),
        prayers: z.array(z.enum(["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"])),
        offsetMinutes: z.union([z.literal(0), z.literal(5), z.literal(10), z.literal(15)]),
        soundEnabled: z.boolean(),
        locale: z.enum(["ar", "fr", "en"]),
      }))
      .mutation(({ input }) => {
        validatePrayerPreferences(input);
        return savePrayerSubscription(input);
      }),
    removePrayerSubscription: publicProcedure
      .input(z.object({ endpoint: z.string().url() }))
      .mutation(({ input }) => removePrayerSubscription(input.endpoint)),
    nearbyCommunity: publicProcedure.query(() => getRasJebelNearbyCommunity()),
    influencers: publicProcedure.query(() => getRasJebelInfluencers()),
    news: publicProcedure.query(async () => { const feed = await getRasJebelNews(); return { ...feed, items: [...(await getApprovedNewsSubmissions()), ...feed.items] }; }),
    submitNews: publicProcedure
      .input(
        z.object({
          sourceName: z.string().trim().min(2).max(120),
          sourceUrl: z.string().trim().url().max(300),
          network: z.enum(["Facebook", "Instagram", "Web", "Communauté"]),
          title: z.string().trim().min(4).max(180),
          summary: z.string().trim().min(8).max(600),
          category: z.string().trim().max(120).optional(),
          location: z.string().trim().max(160).optional(),
          submitterName: z.string().trim().max(160).optional(),
          submitterContact: z.string().trim().max(320).optional(),
          mediaType: z.enum(["none", "photo", "video"]).default("none"),
          mediaUrl: z.string().trim().url().max(400).optional().or(z.literal("")),
          originalPostUrl: z.string().trim().url().max(400),
        })
      )
      .mutation(({ input }) => createNewsSubmission(input)),
    newsSubmissions: moderatorProcedure.input(z.object({ status: z.enum(["pending", "approved", "rejected"]).optional() }).optional()).query(({ input }) => getNewsSubmissionsForModerator(input?.status)),
    moderateNews: moderatorProcedure.input(z.object({ id: z.number().int().positive(), action: z.enum(["approved", "rejected"]), rejectionReason: z.string().trim().max(2000).optional() })).mutation(({ ctx, input }) => moderateNewsSubmission(input.id, ctx.user.id, input.action, input.rejectionReason)),
    heritage: publicProcedure.query(() => getRasJebelHeritage()),
    recommendedPlaces: publicProcedure.query(() => getRasJebelBonsPlans()),
    bonsPlans: publicProcedure
      .input(z.object({ category: z.string().trim().max(160).optional() }).optional())
      .query(({ input }) => getActiveOffers(input?.category)),
    offerBySlug: publicProcedure
      .input(z.object({ slug: z.string().trim().min(1).max(240) }))
      .query(({ input }) => getOfferBySlug(input.slug)),
    registerMerchant: publicProcedure
      .input(z.object({
        businessName: z.string().trim().min(2).max(255),
        category: z.string().trim().min(2).max(160),
        contactName: z.string().trim().min(2).max(160),
        phone: z.string().trim().min(6).max(80),
        email: z.string().trim().email().max(320).optional().or(z.literal("")),
        address: z.string().trim().min(3).max(1000),
        description: z.string().trim().max(2000).optional(),
        details: registrationDetails.extend({ photos: z.array(imageRef.pipe(z.string().max(500))).max(8).default([]) }).optional(),
      }))
      .mutation(async ({ ctx, input }) => { const result = await createMerchantRegistration({ ...input, userId: ctx.user?.id }); if (result.saved) notify.fireAndForget(notify.notifyAdmins("Nouvelle inscription commerçant", `${input.businessName} (${input.category}) — ${input.contactName} ${input.phone}`), "admin: merchant registration"); return result; }),
    subscribeNewsletter: publicProcedure
      .input(z.object({ email: z.string().trim().email().max(160) }))
      .mutation(({ input }) => subscribeNewsletter(input.email.toLowerCase())),
  }),
  commerce: router({
    cart: protectedProcedure.query(({ ctx }) => getCart(ctx.user.id)),
    syncCart: protectedProcedure.input(z.object({ items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(100) })).max(100) })).mutation(({ ctx, input }) => syncCart(ctx.user.id, input.items)),
    updateCartItem: protectedProcedure.input(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(100) })).mutation(({ ctx, input }) => updateCartItem(ctx.user.id, input.productId, input.quantity)),
    removeCartItem: protectedProcedure.input(z.object({ productId: z.number().int().positive() })).mutation(({ ctx, input }) => removeCartItem(ctx.user.id, input.productId)),
    clearCart: protectedProcedure.mutation(({ ctx }) => clearCart(ctx.user.id)),
    createOrder: protectedProcedure.input(z.object({ customerName: z.string().trim().min(2).max(160), phone: z.string().trim().min(6).max(80), deliveryAddress: z.string().trim().min(5).max(2000), deliveryInstructions: z.string().trim().max(1000).optional(), paymentMethod: z.literal("cash_on_delivery") })).mutation(async ({ ctx, input }) => { const order = await createOrder(ctx.user.id, input); notify.fireAndForget(announceOrder(order.reference), "admin: new order"); return order; }),
    orders: protectedProcedure.query(({ ctx }) => getOrders(ctx.user.id)),
    orderByReference: protectedProcedure.input(z.object({ reference: z.string().trim().min(5).max(40) })).query(({ ctx, input }) => getOrderByReference(ctx.user.id, input.reference)),
    updateOrderStatus: adminProcedure.input(z.object({ reference: z.string().trim().min(5).max(40), status: z.enum(ORDER_STATUSES), reason: z.string().trim().max(500).optional() })).mutation(({ input }) => setOrderStatus(input.reference, input.status, input.reason)),
    adminOrders: adminProcedure.input(pageInput.extend({ status: z.enum(ORDER_STATUSES).optional(), q: searchText })).query(({ input }) => listOrders(input)),
  }),
  reservations: router({
    create: protectedProcedure.input(z.object({
      businessId: z.number().int().positive(), customerName: z.string().trim().min(2).max(160),
      customerPhone: z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/, "Invalid phone number").transform(value => value.replace(/\s+/g, " ")),
      reservationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => !Number.isNaN(Date.parse(`${value}T00:00:00`)), "Invalid reservation date"), reservationTime: z.string().regex(/^\d{2}:\d{2}$/).refine(value => { const [hours, minutes] = value.split(":").map(Number); return hours < 24 && minutes < 60; }, "Invalid reservation time"),
      numberOfPeople: z.number().int().positive().max(100), customerNotes: z.string().trim().max(2000).optional(),
    })).mutation(({ ctx, input }) => {
      if (input.reservationDate < new Date().toISOString().slice(0, 10)) throw new Error("Reservation date cannot be in the past.");
      return createReservation({ ...input, customerId: ctx.user.id });
    }),
    mine: protectedProcedure.query(({ ctx }) => getCustomerReservations(ctx.user.id)),
    cancel: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => cancelCustomerReservation(ctx.user.id, input.id)),
    notifications: protectedProcedure.query(({ ctx }) => getNotifications(ctx.user.id)),
    adminList: moderatorProcedure.input(z.object({ status: z.enum(["pending", "confirmed", "rejected", "cancelled"]).optional(), businessId: z.number().int().positive().optional(), from: z.string().optional(), to: z.string().optional(), q: z.string().trim().max(100).optional(), page: z.number().int().min(1).default(1), pageSize: z.number().int().min(1).max(50).default(20) })).query(({ input }) => getReservationsForAdmin(input)),
    adminDetail: moderatorProcedure.input(z.object({ id: z.number().int().positive() })).query(({ input }) => getReservationForAdmin(input.id)),
    moderate: moderatorProcedure.input(z.object({ id: z.number().int().positive(), action: z.enum(["approved", "rejected", "cancelled"]), reason: z.string().trim().max(2000).optional(), moderatorNotes: z.string().trim().max(2000).optional() })).mutation(({ ctx, input }) => moderateReservation(input.id, ctx.user.id, input.action, input.reason, input.moderatorNotes)),
  }),
  projects: router({
    list: publicProcedure.input(pageInput.extend({ q: searchText, category: searchText, location: searchText, status: z.enum(["planned", "active", "completed", "archived"]).optional(), sort: z.enum(["newest", "relevance"]).default("newest") })).query(({ input }) => getProjects(input)),
    detail: publicProcedure.input(z.object({ slug: z.string().trim().min(1).max(280) })).query(({ input }) => getProjectBySlug(input.slug)),
    uploadImage: protectedProcedure.input(z.object({ data: z.string().min(1).max(8_000_000), contentType: z.enum(["image/jpeg", "image/png", "image/webp"]) })).mutation(async ({ input }) => { const buffer = Buffer.from(input.data, "base64"); if (buffer.byteLength > 5 * 1024 * 1024) throw new Error("Image exceeds 5 MB"); const uploaded = await uploadPropertyImage(buffer, input.contentType); return { url: uploaded.url }; }),
    create: protectedProcedure.input(projectInput).mutation(({ ctx, input }) => createProject(ctx.user.id, input)),
    mine: protectedProcedure.query(({ ctx }) => getMyProjects(ctx.user.id)),
    update: protectedProcedure.input(projectInput.extend({ id: z.number().int().positive() })).mutation(({ ctx, input }) => { const { id, ...data } = input; return updateProject(ctx.user.id, id, data); }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => deleteProject(ctx.user.id, input.id)),
    favorite: protectedProcedure.input(z.object({ projectId: z.number().int().positive() })).mutation(({ ctx, input }) => toggleProjectFavorite(ctx.user.id, input.projectId)),
    report: publicProcedure.input(z.object({ projectId: z.number().int().positive(), reporterEmail: z.string().email().max(320).optional().or(z.literal("")), reason: z.string().trim().min(10).max(2000) })).mutation(({ ctx, input }) => reportProject(ctx.user?.id ?? null, input.projectId, input.reporterEmail, input.reason)),
    adminList: moderatorProcedure.input(z.object({ status: z.enum(["pending", "approved", "rejected", "removed"]).optional() }).optional()).query(({ input }) => getProjectsForModerator(input?.status)),
    moderate: moderatorProcedure.input(z.object({ id: z.number().int().positive(), action: z.enum(["approved", "rejected", "removed"]), reason: z.string().trim().max(2000).optional() })).mutation(({ ctx, input }) => moderateProject(input.id, ctx.user.id, input.action, input.reason)),
  }),
  immobilier: router({
    pending: moderatorProcedure.query(() => pendingProperties()),
    reports: moderatorProcedure.query(() => openPropertyReports()),
    resolveReport: moderatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => resolvePropertyReport(input.id)),
    withdraw: moderatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => withdrawProperty(input.id)),
    moderate: moderatorProcedure.input(z.object({ id: z.number().int().positive(), action: z.enum(["approved", "rejected"]), reason: z.string().trim().max(2000).optional() }).refine(v => v.action === "approved" || Boolean(v.reason), "Motif du refus obligatoire")).mutation(({ input }) => moderateProperty(input.id, input.action, input.reason)),
    listings: publicProcedure.input(z.object({
      q: searchText, transactionType: z.enum(["sale", "rent"]).optional(), propertyType: searchText, city: searchText,
      minPrice: z.number().nonnegative().optional(), maxPrice: z.number().nonnegative().optional(), minSurface: z.number().nonnegative().optional(), maxSurface: z.number().nonnegative().optional(), bedrooms: z.number().int().min(0).max(50).optional(), sellerType: z.enum(["individual", "agency"]).optional(), featured: z.boolean().optional(), sort: z.enum(["newest", "priceAsc", "priceDesc", "surfaceDesc"]).default("newest"), page: z.number().int().min(1).max(10000).default(1), pageSize: z.number().int().min(1).max(24).default(12),
    })).query(({ input }) => getPropertyListings(input)),
    detail: publicProcedure.input(z.object({ id: z.number().int().positive() })).query(({ input }) => getPropertyDetail(input.id)),
    uploadImage: protectedProcedure.input(z.object({ data: z.string().min(1).max(8_000_000), contentType: z.enum(["image/jpeg", "image/png", "image/webp"]) })).mutation(async ({ input }) => {
      const buffer = Buffer.from(input.data, "base64");
      if (buffer.byteLength > 5 * 1024 * 1024) throw new Error("Image exceeds 5 MB");
      const uploaded = await uploadPropertyImage(buffer, input.contentType);
      return { url: uploaded.url };
    }),
    create: protectedProcedure.input(z.object({
      title: z.string().trim().min(5).max(255), description: z.string().trim().min(20).max(10000), category: z.literal("immobilier"), address: z.string().trim().min(3).max(1000), price: z.string().regex(/^\d+(\.\d{1,3})?$/).optional().or(z.literal("")), currency: z.literal("TND"), city: z.string().trim().min(2).max(120), neighborhood: z.string().trim().min(2).max(160), surfaceArea: z.string().regex(/^\d+(\.\d{1,2})?$/).optional().or(z.literal("")), landArea: z.string().regex(/^\d+(\.\d{1,2})?$/).optional().or(z.literal("")), bedrooms: z.number().int().min(0).max(50).optional(), bathrooms: z.number().int().min(0).max(50).optional(), propertyType: z.enum(["Appartement", "Maison", "Villa", "Terrain", "Studio", "Local commercial", "Bureau"]), transactionType: z.enum(["sale", "rent"]), sellerType: z.enum(["individual", "agency"]), contactName: z.string().trim().min(2).max(160), contactPhone: z.string().trim().min(6).max(80), contactWhatsapp: z.string().trim().max(80).optional().or(z.literal("")), images: z.array(imageRef).max(12), mainImageIndex: z.number().int().min(0).max(11),
    })).mutation(({ ctx, input }) => createProperty(ctx.user.id, input)),
    update: protectedProcedure.input(z.object({ id: z.number().int().positive(), title: z.string().trim().min(5).max(255), description: z.string().trim().min(20).max(10000), price: z.string().regex(/^\d+(\.\d{1,3})?$/).optional().or(z.literal("")), contactPhone: z.string().trim().min(6).max(80), contactWhatsapp: z.string().trim().max(80).optional().or(z.literal("")) })).mutation(({ ctx, input }) => updateProperty(ctx.user.id, input.id, input)),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => deleteProperty(ctx.user.id, input.id)),
    report: publicProcedure.input(z.object({ listingId: z.number().int().positive(), reporterEmail: z.string().email().max(320).optional().or(z.literal("")), reason: z.string().trim().min(10).max(2000) })).mutation(({ input }) => reportProperty(input.listingId, input.reporterEmail, input.reason)),
  }),
  directory: router({
    list: publicProcedure.input(z.object({ vertical: verticalKey, q: searchText, filters: z.record(z.string().max(40), z.string().max(80)).optional() }).merge(pageInput)).query(async ({ input }) => { await mod.expireOldEntries(); return mod.listDirectory(input); }),
    detail: publicProcedure.input(z.object({ slug: z.string().trim().min(1).max(240) })).query(({ input }) => mod.getDirectoryEntry(input.slug)),
    submit: protectedProcedure.input(directoryInput).mutation(({ ctx, input }) => mod.submitDirectoryEntry(ctx.user.id, input)),
    mine: protectedProcedure.query(({ ctx }) => mod.getMyDirectoryEntries(ctx.user.id)),
    report: publicProcedure.input(z.object({ entryId: z.number().int().positive(), reporterEmail: z.string().email().max(320).optional().or(z.literal("")), reason: z.string().trim().min(10).max(2000) })).mutation(({ input }) => mod.reportDirectoryEntry(input.entryId, input.reporterEmail, input.reason)),
    adminList: moderatorProcedure.input(z.object({ status: z.enum(["pending", "approved", "rejected", "expired", "unavailable"]).optional() }).optional()).query(({ input }) => mod.listDirectoryForModerator(input?.status)),
    moderate: moderatorProcedure.input(z.object({ id: z.number().int().positive(), action: z.enum(["approved", "rejected", "unavailable"]), reason: z.string().trim().max(2000).optional() })).mutation(({ input }) => mod.moderateDirectoryEntry(input.id, input.action, input.reason)),
    reports: moderatorProcedure.query(() => mod.openReportsForModerator()),
    resolveReport: moderatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => mod.resolveReport(input.id)),
    update: protectedProcedure.input(z.object({ id: z.number().int().positive() }).merge(directoryInput.omit({ vertical: true, expiresInDays: true }))).mutation(({ ctx, input }) => { const { id, ...data } = input; return community.updateOwnEntry(ctx.user.id, ctx.user.role, id, data); }),
    remove: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => community.removeOwnEntry(ctx.user.id, ctx.user.role, input.id)),
    setPremium: adminProcedure.input(z.object({ id: z.number().int().positive(), days: z.number().int().min(0).max(365) })).mutation(({ input }) => mod.setPremium(input.id, input.days)),
  }),
  requests: router({
    create: publicProcedure.input(z.object({ kind: z.string().trim().regex(/^[a-z_]{2,40}$/), entryId: z.number().int().positive().optional(), businessId: z.number().int().positive().optional(), name: z.string().trim().min(2).max(160), phone, email: z.string().email().max(320).optional().or(z.literal("")), preferredDate: z.string().trim().max(40).optional(), message: z.string().trim().max(3000).optional(), payload: z.record(z.string().max(60), z.string().max(1000)).optional() })).mutation(({ ctx, input }) => mod.createServiceRequest(ctx.user?.id ?? null, input)),
    mine: protectedProcedure.query(({ ctx }) => mod.getMyRequests(ctx.user.id)),
    adminList: moderatorProcedure.input(z.object({ kind: z.string().max(40).optional(), status: z.enum(["pending", "contacted", "confirmed", "closed"]).optional() }).optional()).query(({ input }) => mod.listRequestsForModerator(input?.kind, input?.status)),
    setStatus: moderatorProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["pending", "contacted", "confirmed", "closed"]) })).mutation(({ input }) => mod.setRequestStatus(input.id, input.status)),
  }),
  account: router({
    updateProfile: protectedProcedure.input(z.object({ name: z.string().trim().min(2).max(160) })).mutation(({ ctx, input }) => accountSelf.updateProfile(ctx.user.id, input.name)),
    changePassword: protectedProcedure.input(z.object({ current: z.string().min(1).max(128), next: z.string().min(10).max(128) })).mutation(async ({ ctx, input }) => {
      const result = await accountSelf.changePassword(ctx.user.id, input.current, input.next);
      await startSession(ctx.req, ctx.res, ctx.user.id); // les autres appareils sont déconnectés, pas celui-ci
      return result;
    }),
    exportData: protectedProcedure.query(({ ctx }) => accountSelf.exportMyData(ctx.user.id)),
    favorites: protectedProcedure.query(({ ctx }) => mod.listFavorites(ctx.user.id)),
    toggleFavorite: protectedProcedure.input(z.object({ targetType: z.string().trim().min(2).max(40), targetRef: z.string().trim().min(1).max(240), label: z.string().trim().max(255).optional() })).mutation(({ ctx, input }) => mod.toggleFavorite(ctx.user.id, input.targetType, input.targetRef, input.label)),
    alerts: protectedProcedure.query(({ ctx }) => mod.listAlerts(ctx.user.id)),
    subscribeAlert: publicProcedure.input(z.object({ contact: z.string().trim().max(320).optional(), topic: z.string().trim().min(2).max(120) })).mutation(async ({ ctx, input }) => {
      const topic = input.topic.startsWith("louage:") ? notify.louageTopic(input.topic.slice(7)) : input.topic;
      if (topic !== "emploi" && topic !== "offres" && !(topic.startsWith("louage:") && topic.length > 7)) throw new TRPCError({ code: "BAD_REQUEST", message: "Sujet d'alerte inconnu" });
      try { return await notify.subscribeToAlert(ctx.user ? { id: ctx.user.id, email: ctx.user.email ?? null } : null, { topic, contact: input.contact || undefined }); }
      catch (error) { throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Abonnement impossible" }); }
    }),
    confirmAlert: publicProcedure.input(z.object({ token: z.string().trim().length(48).regex(/^[a-f0-9]+$/) })).mutation(({ input }) => notify.confirmAlert(input.token)),
    unsubscribe: publicProcedure.input(z.object({ token: z.string().trim().length(48).regex(/^[a-f0-9]+$/) })).mutation(({ input }) => notify.unsubscribeAlert(input.token)),
    channels: publicProcedure.query(() => notify.channelStatus()),
    inbox: protectedProcedure.query(({ ctx }) => notify.listInbox(ctx.user.id)),
    unreadCount: protectedProcedure.query(({ ctx }) => notify.unreadCount(ctx.user.id)),
    markRead: protectedProcedure.input(z.object({ ids: z.array(z.number().int().positive()).max(100).optional() }).optional()).mutation(({ ctx, input }) => notify.markRead(ctx.user.id, input?.ids)),
    registerPush: protectedProcedure.input(z.object({ endpoint: z.string().url().max(2000), p256dh: z.string().min(10).max(255), auth: z.string().min(8).max(255) })).mutation(({ ctx, input }) => notify.registerPushDevice(ctx.user.id, input)),
    unregisterPush: protectedProcedure.input(z.object({ endpoint: z.string().url().max(2000) })).mutation(({ ctx, input }) => notify.unregisterPushDevice(ctx.user.id, input.endpoint)),
    deleteAlert: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => mod.deleteAlert(ctx.user.id, input.id)),
  }),
  transport: router({
    louages: publicProcedure.query(() => mod.louageBoard()),
    map: publicProcedure.query(() => mod.liveMap()),
    nearestTaxi: publicProcedure.input(z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })).query(({ input }) => mod.nearestTaxi(input.lat, input.lng)),
    requestTaxi: publicProcedure.input(z.object({ name: z.string().trim().min(2).max(160), phone, lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), pickupLabel: z.string().trim().max(255).optional(), destination: z.string().trim().max(255).optional(), destLat: z.number().min(-90).max(90).optional(), destLng: z.number().min(-180).max(180).optional() })).mutation(({ input }) => mod.requestTaxi(input)),
    ride: publicProcedure.input(z.object({ reference: z.string().trim().min(5).max(40) })).query(({ input }) => mod.getRide(input.reference)),
    cancelRide: publicProcedure.input(z.object({ reference: z.string().trim().min(5).max(40) })).mutation(({ input }) => mod.cancelRide(input.reference)),
    registerDriver: protectedProcedure.input(z.object({ kind: z.enum(["taxi", "louage"]), name: z.string().trim().min(2).max(160), phone, plate: z.string().trim().max(40).optional(), line: z.string().trim().max(160).optional() })).mutation(({ ctx, input }) => mod.registerDriver(ctx.user.id, input)),
    myDriver: protectedProcedure.query(({ ctx }) => mod.getMyDriver(ctx.user.id)),
    taxiState: protectedProcedure.input(z.object({ available: z.boolean(), lat: z.number().min(-90).max(90).optional(), lng: z.number().min(-180).max(180).optional() })).mutation(({ ctx, input }) => mod.updateTaxiState(ctx.user.id, input)),
    driverRides: protectedProcedure.query(({ ctx }) => mod.openRidesForDriver(ctx.user.id)),
    rideAction: protectedProcedure.input(z.object({ reference: z.string().trim().min(5).max(40), action: z.enum(["accept", "arrived", "complete"]) })).mutation(({ ctx, input }) => mod.driverRideAction(ctx.user.id, input.reference, input.action)),
    louageReport: protectedProcedure.input(z.object({ event: z.enum(["arrived", "departed"]), seatsFree: z.number().int().min(0).max(20).optional() })).mutation(({ ctx, input }) => mod.reportLouage(ctx.user.id, input.event, input.seatsFree)),
    adminDrivers: moderatorProcedure.query(() => mod.listDriversForAdmin()),
    setDriverStatus: moderatorProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["approved", "suspended", "pending"]) })).mutation(({ input }) => mod.setDriverStatus(input.id, input.status)),
  }),
  team: router({
    get: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(({ ctx, input }) => team.teamOf(ctx.user, input.businessId)),
    invite: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), email: z.string().trim().toLowerCase().email().max(320) })).mutation(({ ctx, input }) => team.inviteMember(ctx.user, input.businessId, input.email)),
    cancelInvite: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), id: z.number().int().positive() })).mutation(({ ctx, input }) => team.cancelInvite(ctx.user, input.businessId, input.id)),
    remove: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), userId: z.number().int().positive() })).mutation(({ ctx, input }) => team.removeMember(ctx.user, input.businessId, input.userId)),
    pause: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), paused: z.boolean() })).mutation(({ ctx, input }) => team.pausePage(ctx.user, input.businessId, input.paused)),
    invitation: publicProcedure.input(z.object({ token: inviteToken })).query(({ input }) => team.readInvite(input.token)),
    accept: protectedProcedure.input(z.object({ token: inviteToken })).mutation(({ ctx, input }) => team.acceptInvite(ctx.user, input.token)),
    prefs: protectedProcedure.query(({ ctx }) => team.getPrefs(ctx.user.id)),
    setPrefs: protectedProcedure.input(z.object({ requests: z.boolean(), moderation: z.boolean(), offerEnding: z.boolean() })).mutation(({ ctx, input }) => team.setPrefs(ctx.user.id, input)),
    requestDeletion: protectedProcedure.mutation(({ ctx }) => team.requestDeletion(ctx.user)),
  }),
  pro: router({
    mine: protectedProcedure.query(({ ctx }) => mod.myBusinesses(ctx.user.id)),
    stats: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), days: z.union([z.literal(7), z.literal(30), z.literal(90), z.literal(365)]) })).query(({ ctx, input }) => proStats.businessStats(ctx.user, input.businessId, input.days)),
    track: publicProcedure.input(z.object({ businessId: z.number().int().positive(), type: z.enum(["view", "call", "whatsapp"]) })).mutation(({ input }) => mod.trackBusinessEvent(input.businessId, input.type)),
    updateProfile: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), hours: z.string().trim().max(2000).optional(), description: z.string().trim().max(5000).optional(), prices: z.string().trim().max(3000).optional(), products: z.string().trim().max(3000).optional(), cataloguesPromotions: z.string().trim().max(3000).optional(), phone: z.string().trim().max(80).optional(), whatsapp: z.string().trim().max(80).optional() })).mutation(async ({ ctx, input }) => { const { businessId, ...data } = input; await mod.assertBusinessOwner(ctx.user.id, ctx.user.role, businessId); return mod.updateBusinessProfile(businessId, data); }),
    registrations: protectedProcedure.query(({ ctx }) => mod.myMerchantRegistrations(ctx.user.id)),
    menu: publicProcedure.input(z.object({ businessId: z.number().int().positive(), includeHidden: z.boolean().optional() })).query(({ ctx, input }) => community.getBusinessMenu(input.businessId, Boolean(input.includeHidden && ctx.user))),
    saveItem: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), item: z.object({ id: z.number().int().positive().optional(), category: z.string().trim().min(2).max(80), name: z.string().trim().min(2).max(160), description: z.string().trim().max(1000).optional(), priceLabel: z.string().trim().max(80).optional(), imageUrl: imageRef.pipe(z.string().max(500)).optional().or(z.literal("")), available: z.boolean(), position: z.number().int().min(0).max(10000).optional() }) })).mutation(({ ctx, input }) => community.upsertBusinessItem(ctx.user.id, ctx.user.role, input.businessId, input.item)),
    deleteItem: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => community.deleteBusinessItem(ctx.user.id, ctx.user.role, input.id)),
    addPhoto: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), url: imageRef.pipe(z.string().max(500)), caption: z.string().trim().max(160).optional() })).mutation(({ ctx, input }) => community.addBusinessPhoto(ctx.user.id, ctx.user.role, input.businessId, input.url, input.caption)),
    deletePhoto: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => community.deleteBusinessPhoto(ctx.user.id, ctx.user.role, input.id)),
    requests: protectedProcedure.query(({ ctx }) => mod.requestsForOwner(ctx.user.id)),
    setRequestStatus: protectedProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["pending", "contacted", "confirmed", "closed"]) })).mutation(({ ctx, input }) => mod.setOwnedRequestStatus(ctx.user.id, ctx.user.role, input.id, input.status)),
  }),
  tables: tableRouter,
  booking: router({
    config: publicProcedure.input(z.object({ entryId: z.number().int().positive() })).query(({ input }) => booking.getBookingConfig(input.entryId)),
    days: publicProcedure.input(z.object({ entryId: z.number().int().positive(), serviceId: z.number().int().positive(), month: z.string().regex(/^\d{4}-\d{2}$/) })).query(({ input }) => booking.getAvailableDays(input.entryId, input.serviceId, input.month)),
    slots: publicProcedure.input(z.object({ entryId: z.number().int().positive(), serviceId: z.number().int().positive(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })).query(({ input }) => booking.getSlots(input.entryId, input.serviceId, input.date)),
    create: publicProcedure.input(z.object({ entryId: z.number().int().positive(), serviceId: z.number().int().positive(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^\d{2}:\d{2}$/), name: z.string().trim().min(2).max(160), phone: z.string().trim().min(8).max(80), note: z.string().trim().max(500).optional() })).mutation(({ ctx, input }) => booking.createAppointment(ctx.user?.id ?? null, input)),
    lookup: publicProcedure.input(z.object({ reference: z.string().trim().min(5).max(40), phone: z.string().trim().min(8).max(80) })).query(({ input }) => booking.lookupAppointment(input.reference, input.phone)),
    cancel: publicProcedure.input(z.object({ reference: z.string().trim().min(5).max(40), phone: z.string().trim().max(80).optional() })).mutation(({ ctx, input }) => booking.cancelAppointment(input.reference, { phone: input.phone, userId: ctx.user?.id })),
    mine: protectedProcedure.query(({ ctx }) => booking.myAppointments(ctx.user.id)),
    ownerEntries: protectedProcedure.query(({ ctx }) => booking.ownerEntries(ctx.user.id, ctx.user.role)),
    agenda: protectedProcedure.input(z.object({ entryId: z.number().int().positive(), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() })).query(({ ctx, input }) => booking.ownerAgenda(ctx.user.id, ctx.user.role, input.entryId, input.from)),
    setStatus: protectedProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["confirmed", "declined", "cancelled", "completed", "no_show"]) })).mutation(({ ctx, input }) => booking.setAppointmentStatus(ctx.user.id, ctx.user.role, input.id, input.status)),
    setup: protectedProcedure.input(z.object({ entryId: z.number().int().positive() })).query(({ ctx, input }) => booking.getOwnerSetup(ctx.user.id, ctx.user.role, input.entryId)),
    saveSetup: protectedProcedure.input(z.object({
      entryId: z.number().int().positive(),
      settings: z.object({ slotStepMin: z.number().int().min(5).max(120), minNoticeMin: z.number().int().min(0).max(10080), maxDaysAhead: z.number().int().min(1).max(180), capacity: z.number().int().min(1).max(20), autoConfirm: z.boolean() }),
      services: z.array(z.object({ id: z.number().int().positive().optional(), name: z.string().trim().min(2).max(160), durationMin: z.number().int().min(5).max(480), priceLabel: z.string().trim().max(80).optional(), active: z.boolean() })).max(30),
      hours: z.array(z.object({ weekday: z.number().int().min(0).max(6), open: z.string().regex(/^\d{2}:\d{2}$/), close: z.string().regex(/^\d{2}:\d{2}$/) })).max(30),
    })).mutation(({ ctx, input }) => booking.saveOwnerSetup(ctx.user.id, ctx.user.role, input.entryId, input)),
    addDayOff: protectedProcedure.input(z.object({ entryId: z.number().int().positive(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), reason: z.string().trim().max(160).optional() })).mutation(({ ctx, input }) => booking.addDayOff(ctx.user.id, ctx.user.role, input.entryId, input.date, input.reason)),
    removeDayOff: protectedProcedure.input(z.object({ entryId: z.number().int().positive(), id: z.number().int().positive() })).mutation(({ ctx, input }) => booking.removeDayOff(ctx.user.id, ctx.user.role, input.entryId, input.id)),
  }),
  names: router({
    list: adminProcedure.query(() => businessNames.listNames()),
    save: adminProcedure.input(z.object({ items: z.array(z.object({ id: z.number().int().positive(), fr: z.string().trim().min(1).max(255), ar: z.string().trim().min(1).max(255), en: z.string().trim().min(1).max(255) })).min(1).max(50) })).mutation(({ input }) => businessNames.saveNames(input.items)),
    reset: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => businessNames.resetNames(input.id)),
  }),
  salon: salonRouter,
  reviews: router({
    list: publicProcedure.input(z.object({ entryId: z.number().int().positive() })).query(({ input }) => community.listReviews(input.entryId)),
    mine: protectedProcedure.input(z.object({ entryId: z.number().int().positive() })).query(({ ctx, input }) => community.myReview(ctx.user.id, input.entryId)),
    submit: protectedProcedure.input(z.object({ entryId: z.number().int().positive(), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).optional() })).mutation(({ ctx, input }) => community.submitReview({ id: ctx.user.id, name: ctx.user.name ?? null }, input.entryId, input.rating, input.comment)),
    pending: moderatorProcedure.query(() => community.pendingReviews()),
    moderate: moderatorProcedure.input(z.object({ id: z.number().int().positive(), action: z.enum(["approved", "rejected"]) })).mutation(({ input }) => community.moderateReview(input.id, input.action)),
  }),
  delivery: deliveryRouter,
  admin: adminRouter,
  users: router({
    list: adminProcedure.input(z.object({ q: searchText, role: z.enum(ROLES).optional() }).merge(pageInput)).query(({ input }) => roles.listUsers(input)),
    setRole: adminProcedure.input(z.object({ userId: z.number().int().positive(), role: z.enum(ROLES) })).mutation(({ ctx, input }) => roles.setUserRole(ctx.user.id, input.userId, input.role)),
  }),
  merchants: router({
    list: adminProcedure.input(z.object({ status: z.enum(["pending", "approved", "rejected"]).optional() }).optional()).query(({ input }) => mod.listMerchantRegistrations(input?.status)),
    searchUsers: adminProcedure.input(z.object({ q: z.string().trim().min(2).max(100) })).query(({ input }) => mod.searchUsers(input.q)),
    searchBusinesses: adminProcedure.input(z.object({ q: z.string().trim().min(2).max(100) })).query(({ input }) => mod.searchBusinesses(input.q)),
    approve: adminProcedure.input(z.object({ id: z.number().int().positive(), userId: z.number().int().positive().optional(), businessId: z.number().int().positive().optional() })).mutation(({ input }) => mod.approveMerchantRegistration(input.id, { userId: input.userId, businessId: input.businessId })),
    reject: adminProcedure.input(z.object({ id: z.number().int().positive(), reason: z.string().trim().min(3).max(1000) })).mutation(({ input }) => mod.rejectMerchantRegistration(input.id, input.reason)),
    owners: adminProcedure.input(z.object({ businessId: z.number().int().positive().optional() }).optional()).query(({ input }) => mod.listBusinessOwners(input?.businessId)),
    link: adminProcedure.input(z.object({ userId: z.number().int().positive(), businessId: z.number().int().positive() })).mutation(({ input }) => mod.linkBusinessOwner(input.userId, input.businessId)),
    unlink: adminProcedure.input(z.object({ userId: z.number().int().positive(), businessId: z.number().int().positive() })).mutation(({ input }) => mod.unlinkBusinessOwner(input.userId, input.businessId)),
  }),
  practical: router({
    notices: publicProcedure.query(async () => ({
      pharmacyGuards: await mod.getPracticalData<{ text: string; updatedAt: string } | null>("pharmacy_guards", null),
      busNotices: await mod.getPracticalData<{ text: string; updatedAt: string } | null>("bus_notices", null),
      taxiTariff: await mod.getPracticalData<{ base: number; perKm: number } | null>("taxi_tariff", null),
    })),
    set: moderatorProcedure.input(z.object({ key: z.enum(PRACTICAL_KEYS), payload: z.union([z.object({ text: z.string().trim().max(5000) }), z.object({ base: z.number().min(0).max(1000), perKm: z.number().min(0).max(1000) })]) })).mutation(({ ctx, input }) => { if (input.key === "taxi_tariff" && ctx.user.role !== "admin") throw new Error("Réservé aux administrateurs"); return mod.setPracticalData(input.key, "text" in input.payload ? { ...input.payload, updatedAt: new Date().toISOString() } : input.payload, ctx.user.id); }),
  }),
  businessServices: router({
    get: publicProcedure
      .input(z.object({ businessId: z.number().int().positive() }))
      .query(({ input }) => getBusinessServiceConfig(input.businessId)),
    bookedTables: publicProcedure
      .input(z.object({
        businessId: z.number().int().positive(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        time: z.string().regex(/^\d{2}:\d{2}$/),
      }))
      .query(({ input }) => getBookedTablesForSlot(input.businessId, input.date, input.time)),
    save: protectedProcedure
      .input(z.object({
        businessId: z.number().int().positive(),
        config: businessServiceConfigSchema,
      }))
      .mutation(async ({ ctx, input }) => {
        const allowed = await canManageBusinessServices(ctx.user, input.businessId);
        if (!allowed) throw new Error("Accès refusé : vous devez être gérant ou administrateur de ce commerce.");
        return saveBusinessServiceConfig(input.businessId, input.config, ctx.user.id);
      }),
  }),
});

export type AppRouter = typeof appRouter;
