import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { appointments, bookingDaysOff, bookingHours, bookingServices, bookingSettings, directoryEntries } from "../drizzle/schema";
import { getDb } from "./db";
import { fireAndForget, notifyUser } from "./notify";
import { appointmentsAllowed } from "./salonQueue";

export const BOOKABLE_VERTICALS = ["salons", "barbers", "doctors"] as const;
const ACTIVE = ["pending", "confirmed"] as const;
const TZ = "Africa/Tunis";

export type Settings = { slotStepMin: number; minNoticeMin: number; maxDaysAhead: number; capacity: number; autoConfirm: boolean };
export const DEFAULT_SETTINGS: Settings = { slotStepMin: 15, minNoticeMin: 60, maxDaysAhead: 30, capacity: 1, autoConfirm: false };
export type HoursRow = { weekday: number; openMin: number; closeMin: number };
export type Busy = { startMin: number; endMin: number };

/* ------------------------------ Temps (Tunis) ------------------------------ */
export function tunisNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "0";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, minutes: (Number(get("hour")) % 24) * 60 + Number(get("minute")) };
}
export const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
/** 0 = lundi … 6 = dimanche */
export const weekdayOf = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
export const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const formatMinutes = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const parseTime = (value: string) => { const m = /^(\d{2}):(\d{2})$/.exec(value); if (!m) return null; const h = Number(m[1]), min = Number(m[2]); return h < 24 && min < 60 ? h * 60 + min : null; };

/**
 * Créneaux de début possibles pour une date et une durée donnée (fonction pure).
 * Exclut : passé et préavis minimum, au-delà de l'horizon, jours de congé, chevauchements saturés (capacité).
 */
export function computeSlots(args: { date: string; durationMin: number; settings: Settings; hours: HoursRow[]; daysOff: string[]; busy: Busy[]; now: { date: string; minutes: number } }) {
  const { date, durationMin, settings, hours, daysOff, busy, now } = args;
  if (!isDate(date) || durationMin <= 0) return [] as number[];
  if (date < now.date || date > addDays(now.date, settings.maxDaysAhead)) return [];
  if (daysOff.includes(date)) return [];
  const weekday = weekdayOf(date);
  const step = Math.max(5, settings.slotStepMin);
  const slots: number[] = [];
  for (const window of hours.filter(h => h.weekday === weekday).sort((a, b) => a.openMin - b.openMin)) {
    for (let start = window.openMin; start + durationMin <= window.closeMin; start += step) {
      if (date === now.date && start < now.minutes + settings.minNoticeMin) continue;
      const overlapping = busy.filter(b => b.startMin < start + durationMin && b.endMin > start).length;
      if (overlapping >= settings.capacity) continue;
      slots.push(start);
    }
  }
  return Array.from(new Set(slots));
}

/* ------------------------------- Chargement ------------------------------- */
const toSettings = (row?: typeof bookingSettings.$inferSelect | null): Settings => row ? { slotStepMin: row.slotStepMin, minNoticeMin: row.minNoticeMin, maxDaysAhead: row.maxDaysAhead, capacity: row.capacity, autoConfirm: Boolean(row.autoConfirm) } : DEFAULT_SETTINGS;

async function loadSetup(entryId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const [settingsRow, services, hours, daysOff] = await Promise.all([
    db.select().from(bookingSettings).where(eq(bookingSettings.entryId, entryId)).limit(1),
    db.select().from(bookingServices).where(eq(bookingServices.entryId, entryId)).orderBy(asc(bookingServices.position), asc(bookingServices.id)),
    db.select().from(bookingHours).where(eq(bookingHours.entryId, entryId)).orderBy(asc(bookingHours.weekday), asc(bookingHours.openMin)),
    db.select().from(bookingDaysOff).where(eq(bookingDaysOff.entryId, entryId)).orderBy(asc(bookingDaysOff.date)),
  ]);
  return { db, settings: toSettings(settingsRow[0]), services, hours, daysOff };
}

export async function getBookingConfig(entryId: number) {
  const { db, settings, services, hours } = await loadSetup(entryId);
  const active = services.filter(s => s.active);
  return {
    today: tunisNow().date,
    settings,
    services: active.map(s => ({ id: s.id, name: s.name, durationMin: s.durationMin, priceLabel: s.priceLabel })),
    bookable: active.length > 0 && hours.length > 0 && (await appointmentsAllowed(db, entryId)),
  };
}

async function busyFor(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, entryId: number, dates: string[]) {
  if (!dates.length) return new Map<string, Busy[]>();
  const rows = await db.select({ date: appointments.date, startMin: appointments.startMin, endMin: appointments.endMin }).from(appointments).where(and(eq(appointments.entryId, entryId), inArray(appointments.date, dates), inArray(appointments.status, [...ACTIVE])));
  const map = new Map<string, Busy[]>();
  for (const r of rows) map.set(r.date, [...(map.get(r.date) ?? []), r]);
  return map;
}

export async function getSlots(entryId: number, serviceId: number, date: string) {
  const { db, settings, services, hours, daysOff } = await loadSetup(entryId);
  const service = services.find(s => s.id === serviceId && s.active);
  if (!service) throw new TRPCError({ code: "NOT_FOUND", message: "Service introuvable" });
  const busy = (await busyFor(db, entryId, [date])).get(date) ?? [];
  const slots = computeSlots({ date, durationMin: service.durationMin, settings, hours, daysOff: daysOff.map(d => d.date), busy, now: tunisNow() });
  return { slots: slots.map(formatMinutes), durationMin: service.durationMin };
}

/** Jours d'un mois ayant au moins un créneau libre (pour colorer le calendrier). */
export async function getAvailableDays(entryId: number, serviceId: number, month: string) {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new TRPCError({ code: "BAD_REQUEST", message: "Mois invalide" });
  const { db, settings, services, hours, daysOff } = await loadSetup(entryId);
  const service = services.find(s => s.id === serviceId && s.active);
  if (!service) throw new TRPCError({ code: "NOT_FOUND", message: "Service introuvable" });
  const now = tunisNow();
  const dates: string[] = [];
  for (let day = 1; day <= 31; day += 1) { const d = `${month}-${String(day).padStart(2, "0")}`; if (isDate(d) && d >= now.date && d <= addDays(now.date, settings.maxDaysAhead)) dates.push(d); }
  const busy = await busyFor(db, entryId, dates);
  const days = dates.filter(d => computeSlots({ date: d, durationMin: service.durationMin, settings, hours, daysOff: daysOff.map(x => x.date), busy: busy.get(d) ?? [], now }).length > 0);
  return { days, today: now.date, lastDay: addDays(now.date, settings.maxDaysAhead) };
}

/* ------------------------------ Prise de rendez-vous ------------------------------ */
const phoneDigits = (value: string) => value.replace(/\D/g, "");
const reference = () => `RV-${randomBytes(4).toString("hex").toUpperCase()}`;

export async function createAppointment(userId: number | null, input: { entryId: number; serviceId: number; date: string; time: string; name: string; phone: string; note?: string }) {
  const start = parseTime(input.time);
  if (start === null) throw new TRPCError({ code: "BAD_REQUEST", message: "Heure invalide" });
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const created = await db.transaction(async tx => {
    // Verrou sur la fiche : deux clients ne peuvent pas réserver le même créneau en même temps.
    const entry = (await tx.select().from(directoryEntries).where(and(eq(directoryEntries.id, input.entryId), eq(directoryEntries.status, "approved"))).limit(1).for("update"))[0];
    if (!entry) throw new TRPCError({ code: "NOT_FOUND", message: "Fiche introuvable" });
    if (!(await appointmentsAllowed(tx, entry.id))) throw new TRPCError({ code: "CONFLICT", message: "Ce salon fonctionne sans rendez-vous : prenez un ticket." });
    const [settingsRow, services, hours, daysOff] = await Promise.all([
      tx.select().from(bookingSettings).where(eq(bookingSettings.entryId, entry.id)).limit(1),
      tx.select().from(bookingServices).where(eq(bookingServices.entryId, entry.id)),
      tx.select().from(bookingHours).where(eq(bookingHours.entryId, entry.id)),
      tx.select().from(bookingDaysOff).where(eq(bookingDaysOff.entryId, entry.id)),
    ]);
    const settings = toSettings(settingsRow[0]);
    const service = services.find(s => s.id === input.serviceId && s.active);
    if (!service) throw new TRPCError({ code: "NOT_FOUND", message: "Service introuvable" });
    const busy = (await tx.select({ startMin: appointments.startMin, endMin: appointments.endMin }).from(appointments).where(and(eq(appointments.entryId, entry.id), eq(appointments.date, input.date), inArray(appointments.status, [...ACTIVE]))));
    const free = computeSlots({ date: input.date, durationMin: service.durationMin, settings, hours, daysOff: daysOff.map(d => d.date), busy, now: tunisNow() });
    if (!free.includes(start)) throw new TRPCError({ code: "CONFLICT", message: "Ce créneau vient d'être pris. Choisissez-en un autre." });
    const phone = phoneDigits(input.phone);
    const mine = (await tx.select({ phone: appointments.customerPhone }).from(appointments).where(and(eq(appointments.entryId, entry.id), gte(appointments.date, tunisNow().date), inArray(appointments.status, [...ACTIVE])))).filter(a => phoneDigits(a.phone) === phone).length;
    if (mine >= 3) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Vous avez déjà 3 rendez-vous à venir ici." });
    const ref = reference();
    const status = settings.autoConfirm ? "confirmed" : "pending";
    await tx.insert(appointments).values({ reference: ref, entryId: entry.id, serviceId: service.id, userId, customerName: input.name, customerPhone: input.phone, date: input.date, startMin: start, endMin: start + service.durationMin, status, note: input.note || null });
    return { reference: ref, status, entry, service };
  });
  const when = `${input.date} ${formatMinutes(start)}`;
  if (created.entry.ownerId) {
    fireAndForget(notifyUser(created.entry.ownerId, { title: `Nouveau rendez-vous — ${created.entry.title}`, body: `${input.name} · ${input.phone} · ${created.service.name} · ${when}`, url: "/pro/rendez-vous", kind: "appointment" }, { email: true }), "appointment: owner");
  }
  if (userId) fireAndForget(notifyUser(userId, { title: created.status === "confirmed" ? "Rendez-vous confirmé" : "Rendez-vous demandé", body: `${created.entry.title} · ${created.service.name} · ${when}`, url: "/compte/rendez-vous", kind: "appointment" }), "appointment: customer");
  return { reference: created.reference, status: created.status, entryTitle: created.entry.title, serviceName: created.service.name, date: input.date, time: formatMinutes(start), durationMin: created.service.durationMin };
}

async function describe(rows: (typeof appointments.$inferSelect)[]) {
  const db = await getDb();
  if (!db || !rows.length) return [];
  const entries = await db.select({ id: directoryEntries.id, title: directoryEntries.title, slug: directoryEntries.slug, address: directoryEntries.address, phone: directoryEntries.contactPhone, whatsapp: directoryEntries.contactWhatsapp }).from(directoryEntries).where(inArray(directoryEntries.id, Array.from(new Set(rows.map(r => r.entryId)))));
  const services = await db.select().from(bookingServices).where(inArray(bookingServices.id, Array.from(new Set(rows.map(r => r.serviceId)))));
  return rows.map(r => ({ ...r, time: formatMinutes(r.startMin), endTime: formatMinutes(r.endMin), entry: entries.find(e => e.id === r.entryId) ?? null, serviceName: services.find(s => s.id === r.serviceId)?.name ?? "" }));
}

export async function myAppointments(userId: number) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] as never[] };
  return { available: true as const, items: await describe(await db.select().from(appointments).where(eq(appointments.userId, userId)).orderBy(desc(appointments.date), desc(appointments.startMin)).limit(100)) };
}

export async function lookupAppointment(refValue: string, phone: string) {
  const db = await getDb();
  if (!db) return null;
  const row = (await db.select().from(appointments).where(eq(appointments.reference, refValue.trim().toUpperCase())).limit(1))[0];
  if (!row || phoneDigits(row.customerPhone) !== phoneDigits(phone)) return null;
  return (await describe([row]))[0] ?? null;
}

const isFuture = (a: { date: string; startMin: number }) => { const now = tunisNow(); return a.date > now.date || (a.date === now.date && a.startMin > now.minutes); };

export async function cancelAppointment(refValue: string, proof: { phone?: string; userId?: number }) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const row = (await db.select().from(appointments).where(eq(appointments.reference, refValue.trim().toUpperCase())).limit(1))[0];
  const allowed = row && ((proof.userId && row.userId === proof.userId) || (proof.phone && phoneDigits(row.customerPhone) === phoneDigits(proof.phone)));
  if (!row || !allowed) throw new TRPCError({ code: "NOT_FOUND", message: "Rendez-vous introuvable" });
  if (!(ACTIVE as readonly string[]).includes(row.status)) throw new TRPCError({ code: "CONFLICT", message: "Ce rendez-vous ne peut plus être annulé" });
  if (!isFuture(row)) throw new TRPCError({ code: "CONFLICT", message: "Ce rendez-vous est déjà passé" });
  await db.update(appointments).set({ status: "cancelled" }).where(eq(appointments.id, row.id));
  const entry = (await db.select().from(directoryEntries).where(eq(directoryEntries.id, row.entryId)).limit(1))[0];
  if (entry?.ownerId) fireAndForget(notifyUser(entry.ownerId, { title: "Rendez-vous annulé", body: `${row.customerName} — ${row.date} ${formatMinutes(row.startMin)}`, url: "/pro/rendez-vous", kind: "appointment" }), "appointment: cancelled");
  return { ok: true as const };
}

/* ------------------------------ Côté professionnel ------------------------------ */
async function ownedEntryIds(userId: number, role: string) {
  const db = await getDb();
  if (!db) return [] as { id: number; title: string; vertical: string }[];
  const filters = [inArray(directoryEntries.vertical, [...BOOKABLE_VERTICALS]), role === "admin" ? undefined : eq(directoryEntries.ownerId, userId)].filter(Boolean) as any[];
  return db.select({ id: directoryEntries.id, title: directoryEntries.title, vertical: directoryEntries.vertical }).from(directoryEntries).where(and(...filters)).orderBy(asc(directoryEntries.title));
}
export const ownerEntries = ownedEntryIds;

async function assertOwner(userId: number, role: string, entryId: number) {
  const owned = await ownedEntryIds(userId, role);
  if (!owned.some(e => e.id === entryId)) throw new TRPCError({ code: "FORBIDDEN", message: "Cette fiche n'est pas rattachée à votre compte" });
}

export async function ownerAgenda(userId: number, role: string, entryId: number, from?: string) {
  await assertOwner(userId, role, entryId);
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const start = from && isDate(from) ? from : addDays(tunisNow().date, -1);
  const rows = await db.select().from(appointments).where(and(eq(appointments.entryId, entryId), gte(appointments.date, start))).orderBy(asc(appointments.date), asc(appointments.startMin)).limit(300);
  return describe(rows);
}

export async function setAppointmentStatus(userId: number, role: string, id: number, status: "confirmed" | "declined" | "cancelled" | "completed" | "no_show") {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const row = (await db.select().from(appointments).where(eq(appointments.id, id)).limit(1))[0];
  if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Rendez-vous introuvable" });
  await assertOwner(userId, role, row.entryId);
  if (!["pending", "confirmed"].includes(row.status) && status !== "completed" && status !== "no_show") throw new TRPCError({ code: "CONFLICT", message: "Ce rendez-vous est déjà clôturé" });
  await db.update(appointments).set({ status }).where(eq(appointments.id, id));
  if (row.userId && ["confirmed", "declined", "cancelled"].includes(status)) {
    const entry = (await db.select({ title: directoryEntries.title }).from(directoryEntries).where(eq(directoryEntries.id, row.entryId)).limit(1))[0];
    const label = status === "confirmed" ? "confirmé" : status === "declined" ? "refusé" : "annulé par le professionnel";
    fireAndForget(notifyUser(row.userId, { title: `Rendez-vous ${label}`, body: `${entry?.title ?? ""} · ${row.date} ${formatMinutes(row.startMin)}`, url: "/compte/rendez-vous", kind: "appointment" }, { email: true }), "appointment: status");
  }
  return { ok: true as const };
}

export async function getOwnerSetup(userId: number, role: string, entryId: number) {
  await assertOwner(userId, role, entryId);
  const { settings, services, hours, daysOff } = await loadSetup(entryId);
  return { settings, services, hours: hours.map(h => ({ weekday: h.weekday, open: formatMinutes(h.openMin), close: formatMinutes(h.closeMin) })), daysOff };
}

export type SetupInput = {
  settings: Settings;
  services: { id?: number; name: string; durationMin: number; priceLabel?: string; active: boolean }[];
  hours: { weekday: number; open: string; close: string }[];
};

export async function saveOwnerSetup(userId: number, role: string, entryId: number, input: SetupInput) {
  await assertOwner(userId, role, entryId);
  const hours = input.hours.map(h => ({ weekday: h.weekday, openMin: parseTime(h.open), closeMin: parseTime(h.close) }));
  if (hours.some(h => h.openMin === null || h.closeMin === null || h.closeMin! <= h.openMin!)) throw new TRPCError({ code: "BAD_REQUEST", message: "Horaires invalides : la fermeture doit suivre l'ouverture." });
  const byDay = new Map<number, { o: number; c: number }[]>();
  for (const h of hours) byDay.set(h.weekday, [...(byDay.get(h.weekday) ?? []), { o: h.openMin!, c: h.closeMin! }]);
  for (const list of Array.from(byDay.values())) { const sorted = [...list].sort((a, b) => a.o - b.o); for (let i = 1; i < sorted.length; i += 1) if (sorted[i].o < sorted[i - 1].c) throw new TRPCError({ code: "BAD_REQUEST", message: "Deux plages horaires se chevauchent le même jour." }); }
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  await db.transaction(async tx => {
    await tx.insert(bookingSettings).values({ entryId, slotStepMin: input.settings.slotStepMin, minNoticeMin: input.settings.minNoticeMin, maxDaysAhead: input.settings.maxDaysAhead, capacity: input.settings.capacity, autoConfirm: input.settings.autoConfirm ? 1 : 0 })
      .onDuplicateKeyUpdate({ set: { slotStepMin: input.settings.slotStepMin, minNoticeMin: input.settings.minNoticeMin, maxDaysAhead: input.settings.maxDaysAhead, capacity: input.settings.capacity, autoConfirm: input.settings.autoConfirm ? 1 : 0 } });
    // Les services déjà utilisés par des rendez-vous sont désactivés au lieu d'être supprimés.
    const existing = await tx.select().from(bookingServices).where(eq(bookingServices.entryId, entryId));
    const keepIds = input.services.filter(s => s.id && existing.some(e => e.id === s.id)).map(s => s.id!);
    for (const old of existing.filter(e => !keepIds.includes(e.id))) await tx.update(bookingServices).set({ active: 0 }).where(eq(bookingServices.id, old.id));
    for (const [index, s] of input.services.entries()) {
      if (s.id && keepIds.includes(s.id)) await tx.update(bookingServices).set({ name: s.name, durationMin: s.durationMin, priceLabel: s.priceLabel || null, active: s.active ? 1 : 0, position: index }).where(and(eq(bookingServices.id, s.id), eq(bookingServices.entryId, entryId)));
      else await tx.insert(bookingServices).values({ entryId, name: s.name, durationMin: s.durationMin, priceLabel: s.priceLabel || null, active: s.active ? 1 : 0, position: index });
    }
    await tx.delete(bookingHours).where(eq(bookingHours.entryId, entryId));
    if (hours.length) await tx.insert(bookingHours).values(hours.map(h => ({ entryId, weekday: h.weekday, openMin: h.openMin!, closeMin: h.closeMin! })));
  });
  return { ok: true as const };
}

export async function addDayOff(userId: number, role: string, entryId: number, date: string, reason?: string) {
  await assertOwner(userId, role, entryId);
  if (!isDate(date)) throw new TRPCError({ code: "BAD_REQUEST", message: "Date invalide" });
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const dup = (await db.select().from(bookingDaysOff).where(and(eq(bookingDaysOff.entryId, entryId), eq(bookingDaysOff.date, date))).limit(1))[0];
  if (!dup) await db.insert(bookingDaysOff).values({ entryId, date, reason: reason || null });
  return { ok: true as const };
}

export async function removeDayOff(userId: number, role: string, entryId: number, id: number) {
  await assertOwner(userId, role, entryId);
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  await db.delete(bookingDaysOff).where(and(eq(bookingDaysOff.id, id), eq(bookingDaysOff.entryId, entryId)));
  return { ok: true as const };
}
