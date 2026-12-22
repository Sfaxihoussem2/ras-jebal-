import { randomBytes } from "node:crypto";
import { and, asc, eq, gte, inArray, isNull, lt, lte, ne, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { ACTIVE_STATUSES, applyAction, fastestBarber, isHairBusiness, nextTicket, publicName, waitMinutes, type TicketAction } from "@shared/salon";
import { bookingDaysOff, bookingHours, bookingServices, businesses, businessOwners, directoryEntries, salonBarbers, salonMedia, salonSettings, salonSlides, salonTickets, users } from "../drizzle/schema";
import { addDays, ownerEntries, tunisNow, weekdayOf } from "./booking";
import { getDb } from "./db";
import { getRasJebelWeather } from "./weather";
import { fireAndForget, notifyUser, sendEmail } from "./notify";

const SALON_VERTICALS = ["salons", "barbers"];
const MAX_WAITING = 80;
const MAX_MEDIA_PER_SALON = 60;

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Settings = typeof salonSettings.$inferSelect;
type Ticket = typeof salonTickets.$inferSelect;
type User = { id: number; role: string };

const fail = (code: TRPCError["code"], message: string) => new TRPCError({ code, message });
async function database(): Promise<Db> {
  const db = await getDb();
  if (!db) throw fail("INTERNAL_SERVER_ERROR", "Base de données indisponible");
  return db;
}
const newToken = () => randomBytes(16).toString("hex");
const phoneDigits = (value: string) => value.replace(/\D/g, "").replace(/^(00)?216(?=\d{8}$)/, "");
const mediaUrl = (id: number | null) => (id ? `/api/salon/media/${id}` : null);

/* ------------------------------- Chargement ------------------------------- */
async function publicEntry(slug: string) {
  const db = await database();
  const entry = (await db.select().from(directoryEntries).where(and(eq(directoryEntries.slug, slug), eq(directoryEntries.status, "approved"), inArray(directoryEntries.vertical, SALON_VERTICALS))).limit(1))[0];
  if (!entry) throw fail("NOT_FOUND", "Salon introuvable");
  const settings = (await db.select().from(salonSettings).where(eq(salonSettings.entryId, entry.id)).limit(1))[0];
  return { db, entry, settings };
}

export const salonEntries = async (user: User) => (await ownerEntries(user.id, user.role)).filter(e => SALON_VERTICALS.includes(e.vertical));

/** Vérifie que le compte gère ce salon et crée ses réglages au premier accès. */
async function ownedSalon(user: User, entryId: number) {
  if (!(await salonEntries(user)).some(e => e.id === entryId)) throw fail("FORBIDDEN", "Ce salon n'est pas rattaché à votre compte");
  const db = await database();
  const load = async () => (await db.select().from(salonSettings).where(eq(salonSettings.entryId, entryId)).limit(1))[0];
  let settings = await load();
  if (!settings) {
    await db.insert(salonSettings).values({ entryId, tvToken: newToken() }).onDuplicateKeyUpdate({ set: { entryId } });
    settings = await load();
  }
  return { db, settings };
}

/* --------------------------- Fiches « commerces » --------------------------- */
/** Un commerce et son salon partagent le même slug : c'est leur seul lien. */
async function hairBusiness(slug: string) {
  const db = await database();
  const business = (await db.select().from(businesses).where(eq(businesses.slug, slug)).limit(1))[0];
  if (!business || !isHairBusiness(business)) return null;
  const owners = await db.select({ userId: businessOwners.userId }).from(businessOwners).where(eq(businessOwners.businessId, business.id));
  const entry = (await db.select().from(directoryEntries).where(eq(directoryEntries.slug, slug)).limit(1))[0];
  return { db, business, entry, owners: owners.map(o => o.userId) };
}

export async function businessQueueInfo(slug: string, user: User | null) {
  const found = await hairBusiness(slug);
  if (!found) return null;
  return { linked: Boolean(found.entry), canManage: Boolean(user && (user.role === "admin" || found.owners.includes(user.id))) };
}

/** Ouvre l'espace salon d'un commerce : crée sa fiche beauté au premier accès (la file reste désactivée). */
export async function openBusinessSalon(user: User, slug: string) {
  const found = await hairBusiness(slug);
  if (!found) throw fail("NOT_FOUND", "Ce commerce n'est pas un salon de coiffure.");
  const { db, business, owners } = found;
  if (user.role !== "admin" && !owners.includes(user.id)) throw fail("FORBIDDEN", "Ce salon n'est pas rattaché à votre compte. Demandez le rattachement à l'administration.");
  const ownerId = owners.includes(user.id) ? user.id : owners[0] ?? null;
  const known = (value: string | null, max: number) => (value && !/^non trouv/i.test(value) ? value.slice(0, max) : null);
  await db.insert(directoryEntries).values({
    slug, vertical: /barb|homme|حلاق/i.test(`${business.name} ${business.subcategory ?? ""}`) ? "barbers" : "salons", title: business.name, ownerId, city: "Ras Jebel", status: "approved", publishedAt: new Date(),
    address: known(business.address, 500), contactPhone: known(business.phone, 80), contactWhatsapp: known(business.whatsapp, 80),
  }).onDuplicateKeyUpdate({ set: { slug } });
  const entry = (await db.select().from(directoryEntries).where(eq(directoryEntries.slug, slug)).limit(1))[0];
  // Le gérant peut être rattaché au commerce après l'ouverture du salon par l'administration.
  if (ownerId && (!entry.ownerId || !owners.includes(entry.ownerId))) await db.update(directoryEntries).set({ ownerId }).where(eq(directoryEntries.id, entry.id));
  return { entryId: entry.id };
}

const barbersOf = (db: Db | Tx, entryId: number) => db.select().from(salonBarbers).where(and(eq(salonBarbers.entryId, entryId), eq(salonBarbers.deleted, 0))).orderBy(asc(salonBarbers.id));
const ticketsOf = (db: Db | Tx, entryId: number) => db.select().from(salonTickets).where(and(eq(salonTickets.entryId, entryId), eq(salonTickets.day, tunisNow().date))).orderBy(asc(salonTickets.number));
const servicesOf = (db: Db | Tx, entryId: number) => db.select().from(bookingServices).where(and(eq(bookingServices.entryId, entryId), eq(bookingServices.active, 1))).orderBy(asc(bookingServices.position), asc(bookingServices.id));

/** Sérialise les écritures d'un salon : numéros uniques et un seul client par fauteuil. */
async function lockSalon(tx: Tx, entryId: number) {
  const settings = (await tx.select().from(salonSettings).where(eq(salonSettings.entryId, entryId)).limit(1).for("update"))[0];
  if (!settings) throw fail("NOT_FOUND", "Salon introuvable");
  return settings;
}

type HoursRow = { weekday: number; openMin: number; closeMin: number };
/** Sans horaires saisis, seuls les réglages « activée » et « pause » décident. */
export function openState(settings: Pick<Settings, "enabled" | "paused"> | undefined, hours: HoursRow[], daysOff: string[], now: { date: string; minutes: number }) {
  if (!settings?.enabled) return "disabled" as const;
  if (settings.paused) return "paused" as const;
  if (daysOff.includes(now.date)) return "closed" as const;
  if (hours.length && !hours.some(h => h.weekday === weekdayOf(now.date) && now.minutes >= h.openMin && now.minutes < h.closeMin)) return "closed" as const;
  return "open" as const;
}
async function loadOpenState(db: Db | Tx, entryId: number, settings: Settings | undefined) {
  const now = tunisNow();
  const hours = await db.select().from(bookingHours).where(eq(bookingHours.entryId, entryId));
  const daysOff = await db.select().from(bookingDaysOff).where(and(eq(bookingDaysOff.entryId, entryId), eq(bookingDaysOff.date, now.date)));
  return openState(settings, hours, daysOff.map(d => d.date), now);
}

const brand = (entry: { title: string; slug: string; address: string | null; city: string | null }, s?: Settings) => ({
  title: entry.title, slug: entry.slug, address: [entry.address, entry.city].filter(Boolean).join(", "),
  accent: s?.accent ?? "#004e89", theme: s?.theme ?? ("light" as const), logo: mediaUrl(s?.logoMediaId ?? null),
});

/* --------------------------------- Client --------------------------------- */
export async function salonPage(slug: string) {
  const { db, entry, settings } = await publicEntry(slug);
  const [state, barbers, tickets, services] = await Promise.all([loadOpenState(db, entry.id, settings), barbersOf(db, entry.id), ticketsOf(db, entry.id), servicesOf(db, entry.id)]);
  const now = Date.now();
  const active = barbers.filter(b => b.active);
  return {
    ...brand(entry, settings), state: state === "open" && !active.length ? ("closed" as const) : state, welcome: settings?.welcome ?? null,
    services: services.map(s => ({ id: s.id, name: s.name, durationMin: s.durationMin, priceLabel: s.priceLabel })),
    barbers: active.map(b => ({
      id: b.id, name: b.name, photo: mediaUrl(b.photoMediaId),
      busy: tickets.some(t => t.barberId === b.id && t.status === "serving"),
      waiting: tickets.filter(t => t.barberId === b.id && t.status === "waiting").length,
      waitMin: waitMinutes(tickets, b.id, now),
    })),
  };
}

export type JoinInput = { barberId: number | null; phone?: string; people: { name: string; serviceId: number | null; child: boolean }[] };

/** Crée les tickets (le client et, au besoin, ses enfants) chez le même barbier. */
async function createTickets(entryId: number, input: JoinInput, options: { staff: boolean; userId: number | null }) {
  const db = await database();
  return db.transaction(async tx => {
    const settings = await lockSalon(tx, entryId);
    if (!options.staff) {
      const state = await loadOpenState(tx, entryId, settings);
      if (state !== "open") throw fail("CONFLICT", state === "paused" ? "La file est en pause pour le moment." : "Le salon est fermé pour le moment.");
    }
    const barbers = (await barbersOf(tx, entryId)).filter(b => b.active);
    const tickets = await ticketsOf(tx, entryId);
    const services = await servicesOf(tx, entryId);
    if (!barbers.length) throw fail("CONFLICT", "Aucun barbier n'est disponible pour le moment.");
    const phone = input.phone ? phoneDigits(input.phone) : null;
    const active = tickets.filter(t => ACTIVE_STATUSES.includes(t.status));
    if (phone && active.some(t => t.phone === phone)) throw fail("CONFLICT", "Ce numéro a déjà un ticket en cours.");
    if (!options.staff && active.filter(t => t.status === "waiting").length + input.people.length > MAX_WAITING) throw fail("CONFLICT", "La file est complète. Réessayez plus tard.");
    if (input.barberId && !barbers.some(b => b.id === input.barberId)) throw fail("CONFLICT", "Ce barbier n'est plus disponible. Choisissez-en un autre.");
    const now = Date.now();
    const barberId = input.barberId ?? fastestBarber(tickets, barbers.map(b => b.id), now)!;
    const token = newToken();
    const last = tickets.reduce((max, t) => Math.max(max, t.number), 0);
    const rows = input.people.map((person, index) => {
      const service = services.find(s => s.id === person.serviceId);
      if (person.serviceId && !service) throw fail("CONFLICT", "Cette prestation n'est plus proposée.");
      return {
        entryId, day: tunisNow().date, number: last + index + 1, token, barberId, anyBarber: input.barberId ? 0 : 1,
        serviceId: service?.id ?? null, serviceName: service?.name ?? null, durationMin: service?.durationMin ?? settings.defaultDurationMin,
        name: person.name, phone, child: person.child ? 1 : 0, userId: options.userId, createdAt: now,
      };
    });
    await tx.insert(salonTickets).values(rows);
    return { token, numbers: rows.map(r => r.number) };
  });
}

export async function joinQueue(slug: string, input: JoinInput & { phone: string }, userId: number | null) {
  const { entry, settings } = await publicEntry(slug);
  if (!settings) throw fail("CONFLICT", "Le salon est fermé pour le moment.");
  return createTickets(entry.id, input, { staff: false, userId });
}

export async function ticketStatus(token: string) {
  const db = await database();
  const mine = await db.select().from(salonTickets).where(eq(salonTickets.token, token)).orderBy(asc(salonTickets.number));
  if (!mine.length) return null;
  const { entryId, day } = mine[0];
  const entry = (await db.select().from(directoryEntries).where(eq(directoryEntries.id, entryId)).limit(1))[0];
  const settings = (await db.select().from(salonSettings).where(eq(salonSettings.entryId, entryId)).limit(1))[0];
  if (!entry || !settings) return null;
  const today = day === tunisNow().date;
  const tickets = today ? await ticketsOf(db, entryId) : [];
  const barbers = await db.select().from(salonBarbers).where(eq(salonBarbers.entryId, entryId));
  const now = Date.now();
  return {
    ...brand(entry, settings), reviewUrl: settings.reviewUrl, expired: !today,
    tickets: mine.map(t => {
      const barber = barbers.find(b => b.id === t.barberId);
      return {
        id: t.id, number: t.number, name: t.name, child: Boolean(t.child), status: t.status, calledAt: t.calledAt, serviceName: t.serviceName,
        barber: barber?.name ?? "", photo: mediaUrl(barber?.photoMediaId ?? null),
        ahead: tickets.filter(x => x.barberId === t.barberId && x.status === "waiting" && x.number < t.number).length,
        waitMin: t.status === "waiting" ? waitMinutes(tickets, t.barberId, now, t) : 0,
      };
    }),
  };
}

export async function cancelTicket(token: string, id: number) {
  const db = await database();
  const result = await db.update(salonTickets).set({ status: "cancelled", finishedAt: Date.now() }).where(and(eq(salonTickets.id, id), eq(salonTickets.token, token), inArray(salonTickets.status, ["waiting", "called"])));
  if (!result[0].affectedRows) throw fail("CONFLICT", "Ce ticket ne peut plus être annulé.");
  return { ok: true as const };
}

/* -------------------------------- Écran TV -------------------------------- */
export async function tvBoard(slug: string, token: string) {
  const { db, entry, settings } = await publicEntry(slug);
  if (!settings || settings.tvToken !== token) throw fail("FORBIDDEN", "Lien d'écran invalide ou remplacé");
  const today = tunisNow().date;
  const [state, barbers, tickets, slides, weather] = await Promise.all([
    loadOpenState(db, entry.id, settings), barbersOf(db, entry.id), ticketsOf(db, entry.id),
    db.select().from(salonSlides).where(and(eq(salonSlides.entryId, entry.id), eq(salonSlides.active, 1))).orderBy(asc(salonSlides.position), asc(salonSlides.id)),
    getRasJebelWeather().then(w => (w ? { temperature: w.temperature, fr: w.conditionFr, ar: w.conditionAr, en: w.conditionEn } : null)).catch(() => null),
  ]);
  const show = (t: Ticket) => ({ id: t.id, number: t.number, name: publicName(t.name), child: Boolean(t.child), service: t.serviceName, calledAt: t.calledAt });
  const hasClients = (id: number) => tickets.some(t => t.barberId === id && ACTIVE_STATUSES.includes(t.status));
  return {
    ...brand(entry, settings), state, weather,
    // Un barbier désactivé reste affiché tant qu'il a des clients.
    barbers: barbers.filter(b => b.active || hasClients(b.id)).map(b => {
      const pick = (status: Ticket["status"]) => tickets.filter(t => t.barberId === b.id && t.status === status).map(show);
      return { id: b.id, name: b.name, photo: mediaUrl(b.photoMediaId), serving: pick("serving"), called: pick("called"), waiting: pick("waiting") };
    }),
    slides: slides.filter(s => (!s.startDate || s.startDate <= today) && (!s.endDate || s.endDate >= today))
      .map(s => ({ id: s.id, kind: s.kind, title: s.title, body: s.body, image: mediaUrl(s.mediaId), layout: s.layout, seconds: s.seconds })),
  };
}

/* ------------------------------ Espace salon ------------------------------ */
export async function salonQueue(user: User, entryId: number) {
  const { db, settings } = await ownedSalon(user, entryId);
  const [state, barbers, tickets, services, entries] = await Promise.all([
    loadOpenState(db, entryId, settings), barbersOf(db, entryId), ticketsOf(db, entryId), servicesOf(db, entryId),
    db.select().from(directoryEntries).where(eq(directoryEntries.id, entryId)).limit(1),
  ]);
  const now = Date.now();
  return {
    state, now, slug: entries[0].slug, title: entries[0].title, published: entries[0].status === "approved",
    settings: { ...settings, logo: mediaUrl(settings.logoMediaId) },
    services: services.map(s => ({ id: s.id, name: s.name, durationMin: s.durationMin })),
    barbers: barbers.map(b => ({ id: b.id, name: b.name, active: Boolean(b.active), photo: mediaUrl(b.photoMediaId), waitMin: waitMinutes(tickets, b.id, now) })),
    tickets,
  };
}

export async function addWalkIn(user: User, entryId: number, input: JoinInput) {
  await ownedSalon(user, entryId);
  return createTickets(entryId, input, { staff: true, userId: null });
}

async function announceCall(db: Db, ticket: Ticket) {
  if (!ticket.userId) return;
  const entry = (await db.select({ title: directoryEntries.title }).from(directoryEntries).where(eq(directoryEntries.id, ticket.entryId)).limit(1))[0];
  await notifyUser(ticket.userId, { title: "C'est votre tour !", body: `${entry?.title ?? ""} — ticket n° ${ticket.number}`, url: `/ticket/${ticket.token}`, kind: "salon" });
}

const occupied = (tickets: Ticket[], barberId: number, except?: number) => tickets.some(t => t.id !== except && t.barberId === barberId && (t.status === "called" || t.status === "serving"));

export async function callNext(user: User, entryId: number, barberId: number) {
  const { db } = await ownedSalon(user, entryId);
  const ticket = await db.transaction(async tx => {
    await lockSalon(tx, entryId);
    if (!(await barbersOf(tx, entryId)).some(b => b.id === barberId)) throw fail("NOT_FOUND", "Barbier introuvable");
    const tickets = await ticketsOf(tx, entryId);
    if (occupied(tickets, barberId)) throw fail("CONFLICT", "Terminez d'abord le client en cours.");
    const next = nextTicket(tickets, barberId);
    if (!next) throw fail("NOT_FOUND", "Personne n'attend.");
    await tx.update(salonTickets).set({ status: "called", barberId, calledAt: Date.now() }).where(eq(salonTickets.id, next.id));
    return next;
  });
  fireAndForget(announceCall(db, ticket), "salon: call");
  return { id: ticket.id, number: ticket.number };
}

export async function actOnTicket(user: User, entryId: number, ticketId: number, action: TicketAction) {
  const { db } = await ownedSalon(user, entryId);
  const ticket = await db.transaction(async tx => {
    await lockSalon(tx, entryId);
    const tickets = await ticketsOf(tx, entryId);
    const current = tickets.find(t => t.id === ticketId);
    if (!current) throw fail("NOT_FOUND", "Ticket introuvable");
    const status = applyAction(current.status, action);
    if (!status) throw fail("CONFLICT", "Ce ticket a déjà changé d'état.");
    if ((status === "called" || status === "serving") && occupied(tickets, current.barberId, ticketId)) throw fail("CONFLICT", "Terminez d'abord le client en cours.");
    if (status === "waiting" && current.phone && tickets.some(t => t.token !== current.token && t.phone === current.phone && ACTIVE_STATUSES.includes(t.status))) throw fail("CONFLICT", "Ce numéro a déjà un autre ticket en cours.");
    const now = Date.now();
    const times = status === "called" ? { calledAt: now }
      : status === "serving" ? { calledAt: current.calledAt ?? now, startedAt: now }
      : status === "waiting" ? { calledAt: null, startedAt: null, finishedAt: null }
      : { finishedAt: now };
    await tx.update(salonTickets).set({ status, ...times }).where(eq(salonTickets.id, ticketId));
    return current;
  });
  if (action === "call") fireAndForget(announceCall(db, ticket), "salon: call");
  return { ok: true as const };
}

export async function transferTicket(user: User, entryId: number, ticketId: number, barberId: number) {
  const { db } = await ownedSalon(user, entryId);
  await db.transaction(async tx => {
    await lockSalon(tx, entryId);
    if (!(await barbersOf(tx, entryId)).some(b => b.id === barberId && b.active)) throw fail("CONFLICT", "Ce barbier n'est pas disponible.");
    const result = await tx.update(salonTickets).set({ barberId, anyBarber: 0 }).where(and(eq(salonTickets.id, ticketId), eq(salonTickets.entryId, entryId), eq(salonTickets.status, "waiting")));
    if (!result[0].affectedRows) throw fail("CONFLICT", "Seul un client en attente peut changer de barbier.");
  });
  return { ok: true as const };
}

/* --------------------------------- Images --------------------------------- */
const IMAGE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
/** `undefined` : inchangée ; `null` : retirée ; data URL : nouvelle image (réduite par le navigateur). */
async function storeImage(tx: Db | Tx, entryId: number, image: string | null | undefined, previous: number | null) {
  if (image === undefined) return previous;
  let id: number | null = null;
  if (image) {
    const match = IMAGE.exec(image);
    if (!match) throw fail("BAD_REQUEST", "Image invalide : utilisez un fichier JPG, PNG ou WebP.");
    const used = await tx.select({ id: salonMedia.id }).from(salonMedia).where(eq(salonMedia.entryId, entryId));
    if (used.length >= MAX_MEDIA_PER_SALON) throw fail("CONFLICT", "Trop d'images : supprimez-en avant d'en ajouter.");
    id = (await tx.insert(salonMedia).values({ entryId, mime: match[1], data: match[2] }))[0].insertId;
  }
  if (previous) await tx.delete(salonMedia).where(and(eq(salonMedia.id, previous), eq(salonMedia.entryId, entryId)));
  return id;
}
export async function readMedia(id: number) {
  const row = (await (await database()).select().from(salonMedia).where(eq(salonMedia.id, id)).limit(1))[0];
  return row ? { mime: row.mime, data: Buffer.from(row.data, "base64") } : null;
}

/* -------------------------------- Barbiers -------------------------------- */
/** Les clients « sans préférence » d'un barbier qui s'arrête rejoignent la file la plus rapide. */
async function releaseAnyTickets(tx: Tx, entryId: number, barberId: number, others: number[]) {
  if (!others.length) return;
  const tickets = await ticketsOf(tx, entryId);
  for (const t of tickets.filter(x => x.barberId === barberId && x.status === "waiting" && x.anyBarber)) {
    t.barberId = fastestBarber(tickets, others, Date.now())!;
    await tx.update(salonTickets).set({ barberId: t.barberId }).where(eq(salonTickets.id, t.id));
  }
}

export async function saveBarber(user: User, entryId: number, input: { id?: number; name: string; active: boolean; photo?: string | null }) {
  const { db } = await ownedSalon(user, entryId);
  await db.transaction(async tx => {
    await lockSalon(tx, entryId);
    const barbers = await barbersOf(tx, entryId);
    const existing = barbers.find(b => b.id === input.id);
    if (input.id && !existing) throw fail("NOT_FOUND", "Barbier introuvable");
    if (!existing && barbers.length >= 20) throw fail("CONFLICT", "20 barbiers au maximum.");
    const values = { name: input.name, active: Number(input.active), photoMediaId: await storeImage(tx, entryId, input.photo, existing?.photoMediaId ?? null) };
    if (!existing) { await tx.insert(salonBarbers).values({ entryId, ...values }); return; }
    await tx.update(salonBarbers).set(values).where(eq(salonBarbers.id, existing.id));
    if (existing.active && !input.active) await releaseAnyTickets(tx, entryId, existing.id, barbers.filter(b => b.active && b.id !== existing.id).map(b => b.id));
  });
  return { ok: true as const };
}

export async function deleteBarber(user: User, entryId: number, id: number) {
  const { db } = await ownedSalon(user, entryId);
  await db.transaction(async tx => {
    await lockSalon(tx, entryId);
    const barbers = await barbersOf(tx, entryId);
    const barber = barbers.find(b => b.id === id);
    if (!barber) throw fail("NOT_FOUND", "Barbier introuvable");
    await releaseAnyTickets(tx, entryId, id, barbers.filter(b => b.active && b.id !== id).map(b => b.id));
    if ((await ticketsOf(tx, entryId)).some(t => t.barberId === id && ACTIVE_STATUSES.includes(t.status))) throw fail("CONFLICT", "Ce barbier a encore des clients : terminez ou transférez-les d'abord.");
    await storeImage(tx, entryId, null, barber.photoMediaId);
    await tx.update(salonBarbers).set({ deleted: 1, active: 0, photoMediaId: null }).where(eq(salonBarbers.id, id));
  });
  return { ok: true as const };
}

/* -------------------------------- Réglages -------------------------------- */
export type SettingsInput = { enabled: boolean; appointments: boolean; accent: string; theme: "light" | "dark"; welcome: string; defaultDurationMin: number; reviewUrl: string; dailyReport: boolean; logo?: string | null };
export async function saveSettings(user: User, entryId: number, input: SettingsInput) {
  const { db } = await ownedSalon(user, entryId);
  await db.transaction(async tx => {
    const settings = await lockSalon(tx, entryId);
    const { logo, ...rest } = input;
    await tx.update(salonSettings).set({
      ...rest, enabled: Number(rest.enabled), appointments: Number(rest.appointments), dailyReport: Number(rest.dailyReport),
      welcome: rest.welcome || null, reviewUrl: rest.reviewUrl || null, logoMediaId: await storeImage(tx, entryId, logo, settings.logoMediaId),
    }).where(eq(salonSettings.entryId, entryId));
  });
  return { ok: true as const };
}
export async function setPaused(user: User, entryId: number, paused: boolean) {
  const { db } = await ownedSalon(user, entryId);
  await db.update(salonSettings).set({ paused: Number(paused) }).where(eq(salonSettings.entryId, entryId));
  return { ok: true as const };
}
export async function regenerateTvToken(user: User, entryId: number) {
  const { db } = await ownedSalon(user, entryId);
  await db.update(salonSettings).set({ tvToken: newToken() }).where(eq(salonSettings.entryId, entryId));
  return { ok: true as const };
}

/* ------------------------------- Contenus TV ------------------------------- */
export async function listSlides(user: User, entryId: number) {
  const { db } = await ownedSalon(user, entryId);
  const rows = await db.select().from(salonSlides).where(eq(salonSlides.entryId, entryId)).orderBy(asc(salonSlides.position), asc(salonSlides.id));
  return rows.map(s => ({ ...s, active: Boolean(s.active), image: mediaUrl(s.mediaId) }));
}
export type SlideInput = { id?: number; kind: "offer" | "partner" | "ticker"; title: string; body: string; layout: "split" | "full"; startDate: string; endDate: string; seconds: number; active: boolean; image?: string | null };
export async function saveSlide(user: User, entryId: number, input: SlideInput) {
  const { db } = await ownedSalon(user, entryId);
  if (input.startDate && input.endDate && input.endDate < input.startDate) throw fail("BAD_REQUEST", "La date de fin doit suivre la date de début.");
  await db.transaction(async tx => {
    await lockSalon(tx, entryId);
    const slides = await tx.select().from(salonSlides).where(eq(salonSlides.entryId, entryId));
    const existing = slides.find(s => s.id === input.id);
    if (input.id && !existing) throw fail("NOT_FOUND", "Contenu introuvable");
    if (!existing && slides.length >= 30) throw fail("CONFLICT", "30 contenus au maximum.");
    const values = {
      kind: input.kind, title: input.title, body: input.body || null, layout: input.layout, startDate: input.startDate || null, endDate: input.endDate || null,
      seconds: input.seconds, active: Number(input.active), mediaId: await storeImage(tx, entryId, input.image, existing?.mediaId ?? null),
    };
    if (existing) await tx.update(salonSlides).set(values).where(eq(salonSlides.id, existing.id));
    else await tx.insert(salonSlides).values({ entryId, ...values, position: slides.reduce((m, s) => Math.max(m, s.position + 1), 0) });
  });
  return { ok: true as const };
}
export async function deleteSlide(user: User, entryId: number, id: number) {
  const { db } = await ownedSalon(user, entryId);
  await db.transaction(async tx => {
    await lockSalon(tx, entryId);
    const slide = (await tx.select().from(salonSlides).where(and(eq(salonSlides.id, id), eq(salonSlides.entryId, entryId))).limit(1))[0];
    if (!slide) return;
    await storeImage(tx, entryId, null, slide.mediaId);
    await tx.delete(salonSlides).where(eq(salonSlides.id, id));
  });
  return { ok: true as const };
}
export async function orderSlides(user: User, entryId: number, ids: number[]) {
  const { db } = await ownedSalon(user, entryId);
  await db.transaction(async tx => {
    for (const [position, id] of Array.from(ids.entries())) await tx.update(salonSlides).set({ position }).where(and(eq(salonSlides.id, id), eq(salonSlides.entryId, entryId)));
  });
  return { ok: true as const };
}

/* ------------------------------ Statistiques ------------------------------ */
type StatTicket = Pick<Ticket, "day" | "status" | "barberId" | "serviceName" | "createdAt" | "calledAt" | "startedAt" | "finishedAt">;
const averageMin = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length / 60_000) : null);
function tally<T, K>(items: T[], key: (item: T) => K) {
  const map = new Map<K, number>();
  for (const item of items) map.set(key(item), (map.get(key(item)) ?? 0) + 1);
  return map;
}
const ranked = <K>(map: Map<K, number>) => Array.from(map.entries()).sort((a, b) => b[1] - a[1]);

export function computeStats(tickets: StatTicket[], days: string[], barberNames: Map<number, string>) {
  const done = tickets.filter(t => t.status === "done");
  const noShow = tickets.filter(t => t.status === "no_show").length;
  const cancelled = tickets.filter(t => t.status === "cancelled").length;
  const closed = done.length + noShow + cancelled;
  const percent = (n: number) => (closed ? Math.round((n / closed) * 100) : null);
  const hours = tally(tickets, t => Math.floor(tunisNow(new Date(t.createdAt)).minutes / 60));
  const weekdays = tally(tickets, t => weekdayOf(t.day));
  const perDay = tally(tickets, t => t.day);
  const byBarber = (rows: StatTicket[]) => ranked(tally(rows, t => t.barberId)).map(([id, n]) => ({ name: barberNames.get(id) ?? "—", n }));
  const serviceOf = (t: StatTicket) => t.serviceName ?? "—";
  const services = ranked(tally(done, serviceOf)).map(([name]) => name);
  return {
    total: tickets.length, done: done.length, noShow, cancelled, completionRate: percent(done.length), noShowRate: percent(noShow),
    serviceMin: averageMin(done.filter(t => t.startedAt && t.finishedAt).map(t => t.finishedAt! - t.startedAt!)),
    waitMin: averageMin(tickets.filter(t => t.calledAt).map(t => t.calledAt! - t.createdAt)),
    barbers: byBarber(done), services,
    hours: Array.from({ length: 24 }, (_, hour) => ({ hour, n: hours.get(hour) ?? 0 })),
    weekdays: Array.from({ length: 7 }, (_, weekday) => ({ weekday, n: weekdays.get(weekday) ?? 0 })),
    days: days.map(day => ({ day, n: perDay.get(day) ?? 0 })),
    table: days.map(day => {
      const rows = done.filter(t => t.day === day);
      return { day, total: rows.length, byService: services.map(s => rows.filter(r => serviceOf(r) === s).length), byBarber: byBarber(rows) };
    }).reverse(),
  };
}

async function statsFor(db: Db, entryId: number, from: string, to: string) {
  const [tickets, barbers] = await Promise.all([
    db.select().from(salonTickets).where(and(eq(salonTickets.entryId, entryId), gte(salonTickets.day, from), lte(salonTickets.day, to))),
    db.select({ id: salonBarbers.id, name: salonBarbers.name }).from(salonBarbers).where(eq(salonBarbers.entryId, entryId)),
  ]);
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return computeStats(tickets, days, new Map(barbers.map(b => [b.id, b.name])));
}
export async function salonStats(user: User, entryId: number, period: number) {
  const { db } = await ownedSalon(user, entryId);
  const today = tunisNow().date;
  return statsFor(db, entryId, addDays(today, 1 - period), today);
}

/** Rapport de la veille, une seule fois par salon et par jour, à partir de 7 h (heure de Tunis). */
export async function sendDailyReports() {
  const db = await getDb();
  const now = tunisNow();
  if (!db || now.minutes < 7 * 60) return 0;
  const day = addDays(now.date, -1);
  const due = or(isNull(salonSettings.lastReportDate), lt(salonSettings.lastReportDate, day));
  const rows = await db.select({ entryId: salonSettings.entryId, title: directoryEntries.title, email: users.email }).from(salonSettings)
    .innerJoin(directoryEntries, eq(directoryEntries.id, salonSettings.entryId)).innerJoin(users, eq(users.id, directoryEntries.ownerId))
    .where(and(eq(salonSettings.dailyReport, 1), due));
  let sent = 0;
  for (const row of rows) {
    const claim = await db.update(salonSettings).set({ lastReportDate: day }).where(and(eq(salonSettings.entryId, row.entryId), due));
    if (!claim[0].affectedRows || !row.email) continue;
    const s = await statsFor(db, row.entryId, day, day);
    if (!s.total) continue;
    const lines = [`Tickets : ${s.total}`, `Terminés : ${s.done}`, `Absents : ${s.noShow}`, `Annulés : ${s.cancelled}`, `Attente moyenne : ${s.waitMin ?? "—"} min`, `Service moyen : ${s.serviceMin ?? "—"} min`, "", ...s.barbers.map(b => `${b.name} : ${b.n}`)];
    await sendEmail(row.email, `${row.title} — rapport du ${day}`, lines.join("\n")).catch(error => console.warn("[Salon] report", error));
    sent += 1;
  }
  return sent;
}

/** Faux uniquement si le salon a choisi « file d'attente seulement ». */
export async function appointmentsAllowed(db: Db | Tx, entryId: number) {
  const queueOnly = await db.select({ id: salonSettings.entryId }).from(salonSettings).where(and(eq(salonSettings.entryId, entryId), ne(salonSettings.appointments, 1))).limit(1);
  return !queueOnly.length;
}
