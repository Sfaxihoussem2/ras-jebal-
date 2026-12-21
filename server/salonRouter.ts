import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as salon from "./salonQueue";

const id = z.number().int().positive();
const slug = z.string().trim().min(1).max(240);
const token = z.string().regex(/^[a-f0-9]{32}$/);
const image = z.string().max(900_000).nullable().optional();
const date = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/);
const people = z.array(z.object({ name: z.string().trim().min(2).max(80), serviceId: id.nullable(), child: z.boolean() })).min(1).max(5);
const phone = z.string().trim().max(30).refine(v => { const n = v.replace(/\D/g, "").length; return n >= 8 && n <= 15; }, "Numéro de téléphone invalide");
const httpsUrl = z.string().trim().max(500).refine(v => !v || /^https:\/\/\S+$/.test(v), "Le lien doit commencer par https://");

export const salonRouter = router({
  page: publicProcedure.input(z.object({ slug })).query(({ input }) => salon.salonPage(input.slug)),
  join: publicProcedure.input(z.object({ slug, barberId: id.nullable(), phone, people })).mutation(({ ctx, input }) => salon.joinQueue(input.slug, input, ctx.user?.id ?? null)),
  ticket: publicProcedure.input(z.object({ token })).query(({ input }) => salon.ticketStatus(input.token)),
  cancel: publicProcedure.input(z.object({ token, id })).mutation(({ input }) => salon.cancelTicket(input.token, input.id)),
  board: publicProcedure.input(z.object({ slug, token: z.string().max(64) })).query(({ input }) => salon.tvBoard(input.slug, input.token)),

  forBusiness: publicProcedure.input(z.object({ slug })).query(({ ctx, input }) => salon.businessQueueInfo(input.slug, ctx.user)),
  openForBusiness: protectedProcedure.input(z.object({ slug })).mutation(({ ctx, input }) => salon.openBusinessSalon(ctx.user, input.slug)),

  entries: protectedProcedure.query(({ ctx }) => salon.salonEntries(ctx.user)),
  queue: protectedProcedure.input(z.object({ entryId: id })).query(({ ctx, input }) => salon.salonQueue(ctx.user, input.entryId)),
  addWalkIn: protectedProcedure.input(z.object({ entryId: id, barberId: id.nullable(), phone: phone.optional(), people })).mutation(({ ctx, input }) => salon.addWalkIn(ctx.user, input.entryId, input)),
  callNext: protectedProcedure.input(z.object({ entryId: id, barberId: id })).mutation(({ ctx, input }) => salon.callNext(ctx.user, input.entryId, input.barberId)),
  act: protectedProcedure.input(z.object({ entryId: id, ticketId: id, action: z.enum(["call", "start", "done", "no_show", "cancel", "requeue"]) }))
    .mutation(({ ctx, input }) => salon.actOnTicket(ctx.user, input.entryId, input.ticketId, input.action)),
  transfer: protectedProcedure.input(z.object({ entryId: id, ticketId: id, barberId: id })).mutation(({ ctx, input }) => salon.transferTicket(ctx.user, input.entryId, input.ticketId, input.barberId)),
  pause: protectedProcedure.input(z.object({ entryId: id, paused: z.boolean() })).mutation(({ ctx, input }) => salon.setPaused(ctx.user, input.entryId, input.paused)),

  saveBarber: protectedProcedure.input(z.object({ entryId: id, id: id.optional(), name: z.string().trim().min(2).max(80), active: z.boolean(), photo: image }))
    .mutation(({ ctx, input }) => salon.saveBarber(ctx.user, input.entryId, input)),
  deleteBarber: protectedProcedure.input(z.object({ entryId: id, id })).mutation(({ ctx, input }) => salon.deleteBarber(ctx.user, input.entryId, input.id)),

  saveSettings: protectedProcedure.input(z.object({
    entryId: id, enabled: z.boolean(), appointments: z.boolean(), accent: z.string().regex(/^#[0-9a-fA-F]{6}$/), theme: z.enum(["light", "dark"]),
    welcome: z.string().trim().max(200), defaultDurationMin: z.number().int().min(5).max(240), reviewUrl: httpsUrl, dailyReport: z.boolean(), logo: image,
  })).mutation(({ ctx, input: { entryId, ...input } }) => salon.saveSettings(ctx.user, entryId, input)),
  regenerateTv: protectedProcedure.input(z.object({ entryId: id })).mutation(({ ctx, input }) => salon.regenerateTvToken(ctx.user, input.entryId)),

  slides: protectedProcedure.input(z.object({ entryId: id })).query(({ ctx, input }) => salon.listSlides(ctx.user, input.entryId)),
  saveSlide: protectedProcedure.input(z.object({
    entryId: id, id: id.optional(), kind: z.enum(["offer", "partner", "ticker"]), title: z.string().trim().min(2).max(160), body: z.string().trim().max(500),
    layout: z.enum(["split", "full"]), startDate: date, endDate: date, seconds: z.number().int().min(4).max(120), active: z.boolean(), image,
  })).mutation(({ ctx, input }) => salon.saveSlide(ctx.user, input.entryId, input)),
  deleteSlide: protectedProcedure.input(z.object({ entryId: id, id })).mutation(({ ctx, input }) => salon.deleteSlide(ctx.user, input.entryId, input.id)),
  orderSlides: protectedProcedure.input(z.object({ entryId: id, ids: z.array(id).max(30) })).mutation(({ ctx, input }) => salon.orderSlides(ctx.user, input.entryId, input.ids)),
  stats: protectedProcedure.input(z.object({ entryId: id, period: z.union([z.literal(7), z.literal(30), z.literal(90)]) })).query(({ ctx, input }) => salon.salonStats(ctx.user, input.entryId, input.period)),
});
