import { randomBytes } from "node:crypto";
import { and, asc, eq, gte, isNull, like, ne, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { businessPhotos, businessServiceConfig, businessTables, businesses, deliveryStores, tableBookings } from "../drizzle/schema";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { access } from "./proTeam";

/** Une table reste prise pendant cette durée après l'heure réservée. */
const DURATION_MIN = 90;
const fail = (code: "NOT_FOUND" | "CONFLICT" | "BAD_REQUEST", message: string) => new TRPCError({ code, message });
const database = async () => { const db = await getDb(); if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" }); return db; };
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const overlaps = (a: string, b: string) => Math.abs(minutes(a) - minutes(b)) < DURATION_MIN;
/** Heure de Tunis (UTC+1, sans heure d'été). */
const now = () => new Date(Date.now() + 3_600_000).toISOString().slice(0, 16);
const DEFAULT = { reservation: 0, delivery: 0, dineIn: 0, takeaway: 0, slots: "12:00,13:00,19:00,19:30,20:00,20:30,21:00", pickupSlots: "ASAP,12:30,13:00,13:30,19:30,20:00,20:30" };

const id = z.number().int().positive();
const slug = z.string().trim().min(1).max(280);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

async function bySlug(value: string) {
  const db = await database();
  const b = (await db.select({ id: businesses.id, slug: businesses.slug, name: businesses.name, category: businesses.category, description: businesses.description, address: businesses.address, phone: businesses.phone, hours: businesses.hours }).from(businesses)
    .where(and(eq(businesses.slug, value), isNull(businesses.hiddenAt), isNull(businesses.pausedAt))).limit(1))[0];
  if (!b) throw fail("NOT_FOUND", "Établissement introuvable");
  const config = (await db.select().from(businessServiceConfig).where(eq(businessServiceConfig.businessId, b.id)).limit(1))[0] ?? { businessId: b.id, ...DEFAULT };
  return { db, b, config };
}

export const tableRouter = router({
  /** Restaurants, cafés et pâtisseries, avec les services que chacun a activés. */
  restaurants: publicProcedure.query(async () => {
    const db = await database();
    const [rows, configs, stores, photos] = await Promise.all([
      db.select({ id: businesses.id, slug: businesses.slug, name: businesses.name, category: businesses.category, address: businesses.address, logo: businesses.logoUrl }).from(businesses)
        .where(and(isNull(businesses.hiddenAt), isNull(businesses.pausedAt), or(like(businesses.category, "%estaura%"), like(businesses.category, "%af_s%"), like(businesses.category, "%tisserie%")))).orderBy(asc(businesses.name)),
      db.select().from(businessServiceConfig),
      db.select({ id: deliveryStores.id, businessId: deliveryStores.businessId, slug: deliveryStores.slug, name: deliveryStores.name, cover: deliveryStores.cover, address: deliveryStores.address }).from(deliveryStores).where(eq(deliveryStores.status, "approved")),
      db.select({ businessId: businessPhotos.businessId, url: businessPhotos.url }).from(businessPhotos).orderBy(asc(businessPhotos.position)),
    ]);
    const items = rows.map(b => {
      const c = configs.find(x => x.businessId === b.id); const store = stores.find(s => s.businessId === b.id);
      return { key: `b${b.id}`, id: b.id, slug: b.slug, category: b.category, href: `/commerces/${b.slug}`, name: b.name, address: b.address, cover: photos.find(p => p.businessId === b.id)?.url ?? store?.cover ?? b.logo,
        storeId: store?.id ?? null, storeSlug: store?.slug ?? null, reservation: !!c?.reservation, delivery: !!(c?.delivery && store), dineIn: !!c?.dineIn, takeaway: !!c?.takeaway };
    });
    // Un établissement de livraison sans fiche dans l'annuaire reste visible.
    const alone = stores.filter(s => !s.businessId).map(s => ({ key: `s${s.slug}`, id: null, slug: s.slug, category: "Livraison", href: `/restaurants-et-cafes/${s.slug}`, name: s.name, address: s.address, cover: s.cover, storeId: s.id, storeSlug: s.slug, reservation: false, delivery: true, dineIn: false, takeaway: false }));
    const score = (r: { reservation: boolean; delivery: boolean; takeaway: boolean }) => Number(r.reservation) + Number(r.delivery) + Number(r.takeaway);
    return [...items, ...alone].sort((a, b) => score(b) - score(a));
  }),

  setServices: adminProcedure.input(z.object({ businessId: id, reservation: z.boolean(), delivery: z.boolean(), dineIn: z.boolean(), takeaway: z.boolean() })).mutation(async ({ input }) => {
    const db = await database();
    const business = (await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1))[0];
    if (!business) throw fail("NOT_FOUND", "Fiche commerce introuvable");
    const values = { reservation: +input.reservation, delivery: +input.delivery, dineIn: +input.dineIn, takeaway: +input.takeaway };
    await db.insert(businessServiceConfig).values({ businessId: input.businessId, ...DEFAULT, ...values }).onDuplicateKeyUpdate({ set: values });
    return { ok: true };
  }),

  linkDeliveryStore: adminProcedure.input(z.object({ storeId: id, businessId: id })).mutation(async ({ input }) => {
    const db = await database();
    const store = (await db.select({ id: deliveryStores.id }).from(deliveryStores).where(eq(deliveryStores.id, input.storeId)).limit(1))[0];
    if (!store) throw fail("NOT_FOUND", "Établissement de livraison introuvable");
    const business = (await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1))[0];
    if (!business) throw fail("NOT_FOUND", "Fiche commerce introuvable");
    const duplicate = (await db.select({ id: deliveryStores.id }).from(deliveryStores).where(and(eq(deliveryStores.businessId, input.businessId), ne(deliveryStores.id, input.storeId))).limit(1))[0];
    if (duplicate) throw fail("CONFLICT", "Une carte de livraison est déjà liée à cette fiche.");
    await db.update(deliveryStores).set({ businessId: input.businessId }).where(eq(deliveryStores.id, input.storeId));
    return { ok: true };
  }),

  page: publicProcedure.input(z.object({ slug })).query(async ({ input }) => {
    const { db, b, config } = await bySlug(input.slug);
    const [tables, store, photos] = await Promise.all([
      db.select().from(businessTables).where(and(eq(businessTables.businessId, b.id), eq(businessTables.active, 1))).orderBy(asc(businessTables.zone), asc(businessTables.id)),
      db.select({ slug: deliveryStores.slug }).from(deliveryStores).where(and(eq(deliveryStores.businessId, b.id), eq(deliveryStores.status, "approved"))).limit(1),
      db.select().from(businessPhotos).where(eq(businessPhotos.businessId, b.id)).limit(3),
    ]);
    return { business: b, config, tables, storeSlug: store[0]?.slug ?? null, photos };
  }),

  /** Tables déjà prises à cette date et cette heure. */
  taken: publicProcedure.input(z.object({ slug, date, time })).query(async ({ input }) => {
    const { db, b } = await bySlug(input.slug);
    const rows = await db.select({ tableId: tableBookings.tableId, time: tableBookings.time }).from(tableBookings)
      .where(and(eq(tableBookings.businessId, b.id), eq(tableBookings.date, input.date), eq(tableBookings.status, "confirmed")));
    return rows.filter(r => overlaps(r.time, input.time)).map(r => r.tableId);
  }),

  book: publicProcedure.input(z.object({ slug, tableId: id, date, time, people: z.number().int().min(1).max(30), name: z.string().trim().min(2).max(80),
    phone: z.string().trim().max(30).refine(v => v.replace(/\D/g, "").length >= 8, "Numéro de téléphone invalide") })).mutation(async ({ ctx, input }) => {
    const { db, b, config } = await bySlug(input.slug);
    if (!config.reservation) throw fail("BAD_REQUEST", "La réservation n'est pas activée.");
    const last = new Date(Date.now() + 61 * 86_400_000).toISOString().slice(0, 10);
    if (`${input.date}T${input.time}` <= now() || input.date > last || !config.slots.split(",").includes(input.time)) throw fail("BAD_REQUEST", "Créneau indisponible.");
    const reference = `T-${randomBytes(4).toString("hex").toUpperCase()}`;
    await db.transaction(async tx => {
      // Le verrou sur la table empêche deux réservations simultanées.
      const table = (await tx.select().from(businessTables).where(and(eq(businessTables.id, input.tableId), eq(businessTables.businessId, b.id), eq(businessTables.active, 1))).for("update"))[0];
      if (!table) throw fail("NOT_FOUND", "Table introuvable");
      if (input.people > table.seats) throw fail("BAD_REQUEST", "Cette table est trop petite.");
      const same = await tx.select({ time: tableBookings.time }).from(tableBookings).where(and(eq(tableBookings.tableId, table.id), eq(tableBookings.date, input.date), eq(tableBookings.status, "confirmed"))).for("update");
      if (same.some(r => overlaps(r.time, input.time))) throw fail("CONFLICT", "Cette table vient d'être réservée.");
      await tx.insert(tableBookings).values({ reference, businessId: b.id, tableId: table.id, userId: ctx.user?.id ?? null, date: input.date, time: input.time, people: input.people, name: input.name, phone: input.phone });
    });
    return { reference };
  }),

  manage: protectedProcedure.input(z.object({ businessId: id })).query(async ({ ctx, input }) => {
    const { db } = await access(ctx.user, input.businessId, "member");
    const [config, tables, bookings] = await Promise.all([
      db.select().from(businessServiceConfig).where(eq(businessServiceConfig.businessId, input.businessId)).limit(1),
      db.select().from(businessTables).where(and(eq(businessTables.businessId, input.businessId), eq(businessTables.active, 1))),
      db.select().from(tableBookings).where(and(eq(tableBookings.businessId, input.businessId), gte(tableBookings.date, now().slice(0, 10)))).orderBy(asc(tableBookings.date), asc(tableBookings.time)).limit(100),
    ]);
    return { config: config[0] ?? { businessId: input.businessId, ...DEFAULT }, tables, bookings };
  }),

  save: protectedProcedure.input(z.object({ businessId: id, reservation: z.boolean(), delivery: z.boolean(), dineIn: z.boolean(), takeaway: z.boolean(), slots: z.array(time).min(1).max(40), pickupSlots: z.array(z.union([time, z.literal("ASAP")])).min(1).max(40),
    tables: z.array(z.object({ id: id.optional(), label: z.string().trim().min(1).max(40), zone: z.string().trim().min(1).max(60), seats: z.number().int().min(1).max(30) })).max(60) })).mutation(async ({ ctx, input }) => {
    const { db } = await access(ctx.user, input.businessId, "member");
    const values = { reservation: +input.reservation, delivery: +input.delivery, dineIn: +input.dineIn, takeaway: +input.takeaway, slots: Array.from(new Set(input.slots)).sort().join(","), pickupSlots: Array.from(new Set(input.pickupSlots)).sort().join(",") };
    await db.transaction(async tx => {
      await tx.insert(businessServiceConfig).values({ businessId: input.businessId, ...values }).onDuplicateKeyUpdate({ set: values });
      // Une table retirée est désactivée : ses réservations restent consultables.
      await tx.update(businessTables).set({ active: 0 }).where(eq(businessTables.businessId, input.businessId));
      for (const { id: tableId, ...t } of input.tables) {
        if (tableId) await tx.update(businessTables).set({ ...t, active: 1 }).where(and(eq(businessTables.id, tableId), eq(businessTables.businessId, input.businessId)));
        else await tx.insert(businessTables).values({ ...t, businessId: input.businessId });
      }
    });
  }),

  cancel: protectedProcedure.input(z.object({ businessId: id, bookingId: id })).mutation(async ({ ctx, input }) => {
    const { db } = await access(ctx.user, input.businessId, "member");
    await db.update(tableBookings).set({ status: "cancelled" }).where(and(eq(tableBookings.id, input.bookingId), eq(tableBookings.businessId, input.businessId)));
  }),
});
