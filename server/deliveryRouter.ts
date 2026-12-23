import { z } from "zod";
import { DELIVERY_STATUSES, PLACE_KINDS, STORE_KINDS, VEHICLES } from "../shared/delivery";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as d from "./delivery";
import { imageRef } from "./imageRef";

const id = z.number().int().positive();
const reference = z.string().trim().regex(/^LV-[A-F0-9]{8}$/);
const name = z.string().trim().min(2).max(160);
const phone = z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/, "Numéro de téléphone invalide");
const lat = z.number().min(-90).max(90); const lng = z.number().min(-180).max(180);
const address = z.string().trim().min(3).max(300);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const price = z.number().min(0).max(1000);
const key = z.string().trim().min(1).max(40).regex(/^[\w-]+$/);
/** Photo livrée avec le site (/delivery/…), envoyée, ou lien https. */
const photo = z.union([z.string().regex(/^\/(delivery|restaurants)\/[\w/-]+\.(webp|jpg|png)$/), imageRef.pipe(z.string().max(500))]);
const optionGroup = z.object({ id: key, name: z.string().trim().min(1).max(80), min: z.number().int().min(0).max(10), max: z.number().int().min(1).max(20), sections: z.array(z.string().max(80)).max(30), choices: z.array(z.object({ id: key, name: z.string().trim().min(1).max(80), price })).min(1).max(30) }).refine(g => g.min <= g.max && g.min <= g.choices.length, "Le minimum dépasse le nombre de choix.");

export const deliveryRouter = router({
  stores: publicProcedure.query(() => d.listStores()),
  store: publicProcedure.input(z.object({ slug: z.string().trim().min(1).max(160) })).query(({ input }) => d.getStore(input.slug)),

  addresses: protectedProcedure.query(({ ctx }) => d.myAddresses(ctx.user.id)),
  saveAddress: protectedProcedure.input(z.object({ kind: z.enum(PLACE_KINDS), address, details: z.string().trim().max(500).optional(), lat, lng })).mutation(({ ctx, input }) => d.saveAddress(ctx.user.id, input)),
  deleteAddress: protectedProcedure.input(z.object({ id })).mutation(({ ctx, input }) => d.deleteAddress(ctx.user.id, input.id)),

  place: protectedProcedure.input(z.object({
    customerName: name, phone, address, addressDetails: z.string().trim().max(500).optional(), lat, lng, expectedTotal: z.number().min(0),
    lines: z.array(z.object({ itemId: id, quantity: z.number().int().min(1).max(20), extras: z.array(z.string().max(90)).max(40), removed: z.array(z.string().max(80)).max(30), note: z.string().trim().max(300).optional() })).min(1).max(40),
  })).mutation(({ ctx, input }) => d.placeOrder(ctx.user, input)),
  orders: protectedProcedure.query(({ ctx }) => d.myOrders(ctx.user.id)),
  track: protectedProcedure.input(z.object({ reference })).query(({ ctx, input }) => d.trackOrder(ctx.user.id, input.reference)),
  cancel: protectedProcedure.input(z.object({ reference })).mutation(({ ctx, input }) => d.cancelMine(ctx.user.id, input.reference)),
  rate: protectedProcedure.input(z.object({ reference, rating: z.number().int().min(1).max(5) })).mutation(({ ctx, input }) => d.rateOrder(ctx.user.id, input.reference, input.rating)),

  courier: router({
    me: protectedProcedure.query(({ ctx }) => d.myCourier(ctx.user.id)),
    join: protectedProcedure.input(z.object({ name, phone, vehicle: z.enum(VEHICLES), plate: z.string().trim().max(40).optional() })).mutation(({ ctx, input }) => d.applyCourier(ctx.user.id, input)),
    state: protectedProcedure.input(z.object({ online: z.boolean(), lat: lat.optional(), lng: lng.optional() })).mutation(({ ctx, input }) => d.setCourierState(ctx.user.id, input)),
    board: protectedProcedure.query(({ ctx }) => d.courierBoard(ctx.user.id)),
    accept: protectedProcedure.input(z.object({ reference })).mutation(({ ctx, input }) => d.acceptDelivery(ctx.user.id, input.reference)),
    release: protectedProcedure.input(z.object({ reference })).mutation(({ ctx, input }) => d.releaseDelivery(ctx.user.id, input.reference)),
    collect: protectedProcedure.input(z.object({ partId: id })).mutation(({ ctx, input }) => d.collectPart(ctx.user.id, input.partId)),
    complete: protectedProcedure.input(z.object({ reference })).mutation(({ ctx, input }) => d.completeDelivery(ctx.user.id, input.reference)),
  }),

  partner: router({
    stores: protectedProcedure.query(({ ctx }) => d.myStores(ctx.user)),
    join: protectedProcedure.input(z.object({ name, kind: z.enum(STORE_KINDS), tagline: z.string().trim().max(200).optional(), phone, address, lat: lat.optional(), lng: lng.optional() })).mutation(({ ctx, input }) => d.applyStore(ctx.user.id, input)),
    board: protectedProcedure.input(z.object({ storeId: id })).query(({ ctx, input }) => d.storeBoard(ctx.user, input.storeId)),
    setPart: protectedProcedure.input(z.object({ partId: id, status: z.enum(["accepted", "ready", "rejected"]), reason: z.string().trim().max(200).optional() })).mutation(({ ctx, input }) => d.setPart(ctx.user, input.partId, input.status, input.reason)),
    items: protectedProcedure.input(z.object({ storeId: id })).query(({ ctx, input }) => d.storeItems(ctx.user, input.storeId)),
    saveItem: protectedProcedure.input(z.object({ storeId: id, item: z.object({ id: id.optional(), section: z.string().trim().min(2).max(80), name, ingredients: z.array(z.string().trim().min(1).max(80)).max(30), price: price.min(0.1), image: photo.optional().or(z.literal("")), popular: z.boolean(), available: z.boolean() }) })).mutation(({ ctx, input }) => d.saveItem(ctx.user, input.storeId, input.item)),
    deleteItem: protectedProcedure.input(z.object({ storeId: id, id })).mutation(({ ctx, input }) => d.deleteItem(ctx.user, input.storeId, input.id)),
    saveStore: protectedProcedure.input(z.object({ storeId: id, data: z.object({ accepting: z.boolean().optional(), phone: phone.optional(), address: address.optional(), tagline: z.string().trim().max(200).optional(), prepMin: z.number().int().min(5).max(180).optional(), prepMax: z.number().int().min(5).max(240).optional(), hours: z.array(z.tuple([time, time]).nullable()).length(7).optional(), options: z.array(optionGroup).max(12).optional(), lat: lat.optional(), lng: lng.optional() }) })).mutation(({ ctx, input }) => d.saveStore(ctx.user, input.storeId, input.data)),
  }),

  admin: router({
    board: adminProcedure.input(z.object({ status: z.enum(DELIVERY_STATUSES).optional() })).query(({ input }) => d.adminBoard(input.status)),
    setCourier: adminProcedure.input(z.object({ id, status: z.enum(["approved", "suspended"]) })).mutation(({ input }) => d.adminSetCourier(input.id, input.status)),
    setStore: adminProcedure.input(z.object({ id, status: z.enum(["approved", "suspended"]) })).mutation(({ input }) => d.adminSetStore(input.id, input.status)),
    assign: adminProcedure.input(z.object({ reference, courierId: id })).mutation(({ input }) => d.adminAssign(input.reference, input.courierId)),
    cancel: adminProcedure.input(z.object({ reference, reason: z.string().trim().min(3).max(200) })).mutation(({ input }) => d.adminCancel(input.reference, input.reason)),
  }),
});
