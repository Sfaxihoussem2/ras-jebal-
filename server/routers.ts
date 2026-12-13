import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import {
  getBusinessBySlug,
  getBusinesses,
  getCatalogStats,
  getCatalogues,
  getCategories,
  getProductBySlug,
  getProducts,
  getServices,
  globalSearch,
  removePrayerSubscription,
  savePrayerSubscription,
} from "./db";
import {
  addCommunityNews,
  getRasJebelBonsPlans,
  getRasJebelBuses,
  getRasJebelHeritage,
  getRasJebelInfluencers,
  getRasJebelNearbyCommunity,
  getRasJebelNews,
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
          sort: z.enum(["relevance", "name", "store"]).optional(),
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
    news: publicProcedure.query(() => getRasJebelNews()),
    submitNews: publicProcedure
      .input(
        z.object({
          sourceName: z.string().trim().min(2).max(120),
          sourceUrl: z.string().trim().url().max(300),
          network: z.enum(["Facebook", "Instagram", "Web", "Communauté"]),
          title: z.string().trim().min(4).max(180),
          summary: z.string().trim().min(8).max(600),
          mediaType: z.enum(["none", "photo", "video"]).default("none"),
          mediaUrl: z.string().trim().url().max(400).optional().or(z.literal("")),
          originalPostUrl: z.string().trim().url().max(400),
        })
      )
      .mutation(({ input }) => addCommunityNews(input)),
    heritage: publicProcedure.query(() => getRasJebelHeritage()),
    bonsPlans: publicProcedure.query(() => getRasJebelBonsPlans()),
    subscribeNewsletter: publicProcedure
      .input(z.object({ email: z.string().trim().email().max(160) }))
      .mutation(({ input }) => ({ subscribed: true, email: input.email } as const)),
  }),
});

export type AppRouter = typeof appRouter;
