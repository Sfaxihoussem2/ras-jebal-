import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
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
  updateOrderStatus,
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
  getRasJebelWeather,
} from "./externalData";
import { validatePrayerPreferences } from "./prayerPreferences";

const searchText = z.string().trim().max(100).optional();
const pageInput = z.object({
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(1).max(50).default(12),
});

const projectInput = z.object({
  title: z.string().trim().min(3).max(255), shortDescription: z.string().trim().min(10).max(500), description: z.string().trim().min(20).max(20_000), category: z.string().trim().min(2).max(120), location: z.string().trim().min(2).max(180), images: z.array(z.string().url()).max(12), objectives: z.string().trim().max(5000).optional(), requirements: z.string().trim().max(5000).optional(), contactName: z.string().trim().max(160).optional(), contactPhone: z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/).optional().or(z.literal("")), contactEmail: z.string().trim().email().max(320).optional().or(z.literal("")), status: z.enum(["planned", "active", "completed", "archived"]),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  catalog: router({
    stats: publicProcedure.query(() => getCatalogStats()),
    categories: publicProcedure.query(() => getCategories()),
    businesses: publicProcedure
      .input(
        pageInput.extend({
          q: searchText,
          category: searchText,
          verified: z.boolean().optional(),
          openNow: z.boolean().optional(),
          delivery: z.boolean().optional(),
          reservation: z.boolean().optional(),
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
          verified: z.boolean().optional(),
          delivery: z.boolean().optional(),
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
      }))
      .mutation(({ input }) => createMerchantRegistration(input)),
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
    createOrder: protectedProcedure.input(z.object({ customerName: z.string().trim().min(2).max(160), phone: z.string().trim().min(6).max(80), deliveryAddress: z.string().trim().min(5).max(2000), deliveryInstructions: z.string().trim().max(1000).optional(), paymentMethod: z.literal("cash_on_delivery") })).mutation(({ ctx, input }) => createOrder(ctx.user.id, input)),
    orders: protectedProcedure.query(({ ctx }) => getOrders(ctx.user.id)),
    orderByReference: protectedProcedure.input(z.object({ reference: z.string().trim().min(5).max(40) })).query(({ ctx, input }) => getOrderByReference(ctx.user.id, input.reference)),
    updateOrderStatus: adminProcedure.input(z.object({ reference: z.string().trim().min(5).max(40), status: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]) })).mutation(({ input }) => updateOrderStatus(input.reference, input.status)),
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
      title: z.string().trim().min(5).max(255), description: z.string().trim().min(20).max(10000), category: z.literal("immobilier"), address: z.string().trim().min(3).max(1000), price: z.string().regex(/^\d+(\.\d{1,3})?$/).optional().or(z.literal("")), currency: z.literal("TND"), city: z.string().trim().min(2).max(120), neighborhood: z.string().trim().min(2).max(160), surfaceArea: z.string().regex(/^\d+(\.\d{1,2})?$/).optional().or(z.literal("")), landArea: z.string().regex(/^\d+(\.\d{1,2})?$/).optional().or(z.literal("")), bedrooms: z.number().int().min(0).max(50).optional(), bathrooms: z.number().int().min(0).max(50).optional(), propertyType: z.enum(["Appartement", "Maison", "Villa", "Terrain", "Studio", "Local commercial", "Bureau"]), transactionType: z.enum(["sale", "rent"]), sellerType: z.enum(["individual", "agency"]), contactName: z.string().trim().min(2).max(160), contactPhone: z.string().trim().min(6).max(80), contactWhatsapp: z.string().trim().max(80).optional().or(z.literal("")), images: z.array(z.string().url()).max(12), mainImageIndex: z.number().int().min(0).max(11),
    })).mutation(({ ctx, input }) => createProperty(ctx.user.id, input)),
    update: protectedProcedure.input(z.object({ id: z.number().int().positive(), title: z.string().trim().min(5).max(255), description: z.string().trim().min(20).max(10000), price: z.string().regex(/^\d+(\.\d{1,3})?$/).optional().or(z.literal("")), contactPhone: z.string().trim().min(6).max(80), contactWhatsapp: z.string().trim().max(80).optional().or(z.literal("")) })).mutation(({ ctx, input }) => updateProperty(ctx.user.id, input.id, input)),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => deleteProperty(ctx.user.id, input.id)),
    report: publicProcedure.input(z.object({ listingId: z.number().int().positive(), reporterEmail: z.string().email().max(320).optional().or(z.literal("")), reason: z.string().trim().min(10).max(2000) })).mutation(({ input }) => reportProperty(input.listingId, input.reporterEmail, input.reason)),
  }),
});

export type AppRouter = typeof appRouter;
