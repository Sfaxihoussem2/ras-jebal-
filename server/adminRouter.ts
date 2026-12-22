import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { users } from "../drizzle/schema";
import { GPS } from "../shared/registration";
import { settingsSchema, townSchema } from "../shared/siteSettings";
import { adminProcedure, moderatorProcedure, router } from "./_core/trpc";
import * as content from "./adminContent";
import { adminOverview } from "./adminOverview";
import { readAudit } from "./audit";
import { getDb } from "./db";
import { imageRef } from "./imageRef";
import { entryForAdmin, eventsForModerator } from "./modules";
import { escalate, REVIEW_KINDS, reviewItem, reviewQueue } from "./reviewQueue";
import { setUserRole } from "./roles";
import { getSettings, getTowns, saveSettings, saveTowns } from "./siteSettings";

const id = z.number().int().positive(); const ids = z.array(id).min(1).max(500);
const t = (max: number) => z.string().trim().max(max); const image = imageRef.or(z.literal(""));
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(Date.parse(v)), "Date incorrecte");
const reason = t(500).min(3);
const labels = { labelFr: t(160).min(2), labelAr: t(160), labelEn: t(160) };
const link = t(500).refine(v => !v || /^https?:\/\//i.test(v) || !/^\w+:/.test(v), "Lien incorrect");

/** Administration (08). Les modérateurs gèrent offres et événements ; le reste est réservé au super administrateur. */
export const adminRouter = router({
  overview: moderatorProcedure.query(() => adminOverview()),

  businesses: adminProcedure.query(() => content.listBusinesses()),
  saveBusiness: adminProcedure.input(z.object({ id: id.optional(), name: t(255).min(2).optional(), category: t(255).min(1), subcategory: t(1000), description: t(5000), address: t(1000), phone: t(255), whatsapp: t(255), hours: t(2000), website: link, facebook: link, instagram: link, gps: t(60).refine(v => !v || GPS.test(v), "Position incorrecte (exemple : 37.2138,10.1281)") })).mutation(({ input }) => content.saveBusiness(input)),
  setBusinesses: adminProcedure.input(z.object({ ids, hidden: z.boolean().optional(), category: t(255).min(1).optional(), reason: reason.optional() })).mutation(({ input }) => content.setBusinesses(input)),

  categories: adminProcedure.query(() => content.listCategories()),
  addCategory: adminProcedure.input(z.object(labels)).mutation(({ input }) => content.addCategory(input)),
  setCategory: adminProcedure.input(z.object({ id, ...labels, hidden: z.boolean() })).mutation(({ input }) => content.setCategory(input)),
  orderCategories: adminProcedure.input(z.object({ ids })).mutation(({ input }) => content.orderCategories(input.ids)),
  deleteCategory: adminProcedure.input(z.object({ id })).mutation(({ input }) => content.deleteCategory(input.id)),

  products: adminProcedure.query(() => content.listProducts()),
  saveProduct: adminProcedure.input(z.object({ id, category: t(255), price: t(100), oldPrice: t(100), promotion: t(1000), availability: t(1000), description: t(5000), image: image.or(t(1000)), stock: z.number().int().min(0).max(1_000_000).nullable() })).mutation(({ input }) => content.saveProduct(input)),
  setProducts: adminProcedure.input(z.object({ ids, hidden: z.boolean() })).mutation(({ input }) => content.setProducts(input.ids, input.hidden)),

  offers: moderatorProcedure.query(() => content.listOffers()),
  shops: moderatorProcedure.query(async () => (await content.listBusinesses()).filter(b => !b.hiddenAt).map(b => ({ id: b.id, name: b.name, category: b.category }))),
  saveOffer: moderatorProcedure.input(z.object({ id: id.optional(), requestId: id.optional(), businessId: id, title: t(255).min(4), description: t(5000).min(5), category: t(160).min(2), image, originalPrice: t(100), discountedPrice: t(100), from: date, to: date })).mutation(({ input }) => content.saveOffer(input)),
  setOffer: moderatorProcedure.input(z.object({ id, status: z.enum(["approved", "unavailable"]) })).mutation(({ input }) => content.setOffer(input.id, input.status)),
  refuseProposal: moderatorProcedure.input(z.object({ id, reason })).mutation(({ input }) => content.refuseProposal(input.id, input.reason)),

  queue: moderatorProcedure.query(({ ctx }) => reviewQueue(ctx.user.id)),
  reviewItem: moderatorProcedure.input(z.object({ kind: z.enum(["entry", "property", "review", "news", "project"]), id })).query(({ input }) => reviewItem(input.kind, input.id)),
  escalate: moderatorProcedure.input(z.object({ kind: z.enum(REVIEW_KINDS), id, title: t(255), note: t(500).optional() })).mutation(({ ctx, input }) => escalate(ctx.user, input)),
  events: moderatorProcedure.query(() => eventsForModerator()),
  entry: adminProcedure.input(z.object({ id })).query(({ input }) => entryForAdmin(input.id)),

  stats: adminProcedure.input(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]) })).query(({ input }) => content.platformStats(input.days)),
  towns: adminProcedure.query(async () => { const [towns, counts] = await Promise.all([getTowns(), content.townCounts()]); return towns.map(x => ({ ...x, listings: counts[x.fr.toLowerCase()] ?? 0 })); }),
  saveTowns: adminProcedure.input(z.object({ towns: townSchema.array().min(1).max(30) })).mutation(({ ctx, input }) => {
    if (!input.towns.some(x => x.open)) throw new TRPCError({ code: "BAD_REQUEST", message: "Gardez au moins une ville active." });
    if (new Set(input.towns.map(x => x.fr.toLowerCase())).size < input.towns.length) throw new TRPCError({ code: "CONFLICT", message: "Cette ville existe déjà." });
    return saveTowns(input.towns, ctx.user.id);
  }),
  settings: adminProcedure.query(() => getSettings()),
  saveSettings: adminProcedure.input(settingsSchema).mutation(({ ctx, input }) => saveSettings(input, ctx.user.id)),
  audit: adminProcedure.input(z.object({ days: z.number().int().min(1).max(365), userId: id.optional() })).query(({ input }) => readAudit(input)),
  addStaff: adminProcedure.input(z.object({ email: z.string().trim().toLowerCase().email().max(320), role: z.enum(["moderator", "admin"]) })).mutation(async ({ ctx, input }) => {
    const user = (await (await getDb())?.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1))?.[0];
    if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "Aucun compte n'utilise cet e-mail. La personne doit d'abord créer son compte sur le site." });
    return setUserRole(ctx.user.id, user.id, input.role);
  }),
});
