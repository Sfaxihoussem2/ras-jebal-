import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { getBusinessBySlug, getBusinesses, getCatalogStats, getCatalogues, getCategories, getProductBySlug, getProducts, getServices, globalSearch } from "./db";
import { getRasJebelBuses, getRasJebelPharmacies, getRasJebelWeather } from "./externalData";

const searchText = z.string().trim().max(100).optional();
const pageInput = z.object({ page: z.number().int().min(1).max(10_000).default(1), pageSize: z.number().int().min(1).max(50).default(12) });

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => { const cookieOptions = getSessionCookieOptions(ctx.req); ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 }); return { success: true } as const; }),
  }),
  catalog: router({
    stats: publicProcedure.query(() => getCatalogStats()),
    categories: publicProcedure.query(() => getCategories()),
    businesses: publicProcedure.input(pageInput.extend({ q: searchText, category: searchText, verified: z.boolean().optional(), sort: z.enum(["name", "category"]).optional() })).query(({ input }) => getBusinesses(input)),
    businessBySlug: publicProcedure.input(z.object({ slug: z.string().min(1) })).query(({ input }) => getBusinessBySlug(input.slug)),
    products: publicProcedure.input(pageInput.extend({ q: searchText, category: searchText, store: searchText, sort: z.enum(["relevance", "name", "store"]).optional() })).query(({ input }) => getProducts(input)),
    productBySlug: publicProcedure.input(z.object({ slug: z.string().min(1) })).query(({ input }) => getProductBySlug(input.slug)),
    services: publicProcedure.input(pageInput.extend({ q: searchText })).query(({ input }) => getServices(input)),
    catalogues: publicProcedure.input(pageInput.extend({ q: searchText })).query(({ input }) => getCatalogues(input)),
    search: publicProcedure.input(z.object({ q: z.string().trim().min(1).max(100) })).query(({ input }) => globalSearch(input.q)),
    pharmacies: publicProcedure.query(() => getRasJebelPharmacies()),
    weather: publicProcedure.query(() => getRasJebelWeather()),
    buses: publicProcedure.query(() => getRasJebelBuses()),
    subscribeNewsletter: publicProcedure.input(z.object({ email: z.string().trim().email().max(160) })).mutation(({ input }) => ({ subscribed: true, email: input.email } as const)),
  }),
});

export type AppRouter = typeof appRouter;
