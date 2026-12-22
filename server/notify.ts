import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, inArray, isNull, isNotNull, sql } from "drizzle-orm";
import * as webpush from "web-push";
import { alertSubscriptions, notificationPrefs, notifications, offers, pushDevices, users } from "../drizzle/schema";
import { notifyOwner } from "./_core/notification";
import { getDb } from "./db";
import { visibleMerchant } from "./visibility";
import { getConfiguredVapidDetails, shouldRemoveExpiredSubscription } from "./prayerPush";

export type Notice = { title: string; body: string; url?: string; kind?: string };

/* ----------------------------- Configuration ----------------------------- */
const env = (name: string) => process.env[name]?.trim() ?? "";
export const baseUrl = () => env("PUBLIC_BASE_URL").replace(/\/+$/, "");

/** Canaux réellement utilisables avec la configuration actuelle du serveur. */
export function channelStatus() {
  return {
    inApp: true,
    push: Boolean(env("VAPID_PUBLIC_KEY") && env("VAPID_PRIVATE_KEY") && env("VAPID_SUBJECT")),
    email: Boolean(env("RESEND_API_KEY") && env("MAIL_FROM") && baseUrl()),
    sms: Boolean(env("TWILIO_ACCOUNT_SID") && env("TWILIO_AUTH_TOKEN") && env("TWILIO_FROM") && baseUrl()),
  };
}

/* ------------------------------- Utilitaires ------------------------------- */
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
export const isPhone = (value: string) => /^\+?[\d\s().-]{8,20}$/.test(value) && value.replace(/\D/g, "").length >= 8;
export type ContactKind = "email" | "phone" | "app";
export const contactKind = (contact: string): ContactKind => (contact.startsWith("app:") ? "app" : isEmail(contact) ? "email" : isPhone(contact) ? "phone" : "app");

/** +216 par défaut pour les numéros tunisiens à 8 chiffres. */
export function toE164(phone: string) {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.startsWith("00")) return `+${digits.slice(2)}`;
  if (digits.length === 8) return `+216${digits}`;
  if (digits.startsWith("216") && digits.length === 11) return `+${digits}`;
  return `+${digits}`;
}

/** « Ras Jebel → Bizerte » et « ras jebel bizerte » désignent la même ligne. */
export function normalizeLine(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();
}
export const louageTopic = (line: string) => `louage:${normalizeLine(line)}`;
export const newToken = () => randomBytes(24).toString("hex");
const hashEndpoint = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");

/** Les échecs de notification ne doivent jamais faire échouer l'action de l'utilisateur. */
export function fireAndForget(task: Promise<unknown>, label: string) {
  task.catch(error => console.warn(`[Notify] ${label} failed:`, error instanceof Error ? error.message : error));
}

/* ------------------------------ Canaux externes ------------------------------ */
export async function sendEmail(to: string, subject: string, text: string) {
  if (!channelStatus().email) return false;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env("RESEND_API_KEY")}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env("MAIL_FROM"), to: [to], subject, text }),
  });
  if (!response.ok) throw new Error(`E-mail provider answered ${response.status}`);
  return true;
}

export async function sendSms(to: string, body: string) {
  if (!channelStatus().sms) return false;
  const sid = env("TWILIO_ACCOUNT_SID");
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: { authorization: `Basic ${Buffer.from(`${sid}:${env("TWILIO_AUTH_TOKEN")}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: toE164(to), From: env("TWILIO_FROM"), Body: body }),
  });
  if (!response.ok) throw new Error(`SMS provider answered ${response.status}`);
  return true;
}

/* --------------------------------- Appareils push --------------------------------- */
export async function registerPushDevice(userId: number, device: { endpoint: string; p256dh: string; auth: string }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const endpointHash = hashEndpoint(device.endpoint);
  await db.insert(pushDevices).values({ userId, endpointHash, ...device }).onDuplicateKeyUpdate({ set: { userId, p256dh: device.p256dh, auth: device.auth, endpoint: device.endpoint } });
  return { ok: true as const };
}

export async function unregisterPushDevice(userId: number, endpoint: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.delete(pushDevices).where(and(eq(pushDevices.userId, userId), eq(pushDevices.endpointHash, hashEndpoint(endpoint))));
  return { ok: true as const };
}

async function pushToUser(userId: number, notice: Notice) {
  const db = await getDb();
  if (!db || !getConfiguredVapidDetails()) return 0;
  const devices = await db.select().from(pushDevices).where(eq(pushDevices.userId, userId));
  const payload = JSON.stringify({ title: notice.title, body: notice.body, url: notice.url ?? "/compte/notifications", tag: `${notice.kind ?? "n"}-${Date.now()}` });
  let delivered = 0;
  for (const device of devices) {
    try {
      await webpush.sendNotification({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } }, payload);
      delivered += 1;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (shouldRemoveExpiredSubscription(status)) await db.delete(pushDevices).where(eq(pushDevices.id, device.id));
      else console.warn("[Notify] push failed", status ?? error);
    }
  }
  return delivered;
}

/* ----------------------------- Notifier un compte ----------------------------- */
const PREF: Record<string, "requests" | "moderation" | "offerEnding"> = { request: "requests", moderation: "moderation", offer_ending: "offerEnding" };
async function wantsEmail(userId: number, kind?: string) {
  const pref = kind ? PREF[kind] : undefined;
  if (!pref) return true;
  const row = (await (await getDb())?.select().from(notificationPrefs).where(eq(notificationPrefs.userId, userId)).limit(1))?.[0];
  return row?.[pref] !== 0;
}

/** Boîte in-app (toujours) + Web Push sur les appareils enregistrés + e-mail optionnel. */
export async function notifyUser(userId: number, notice: Notice, options: { email?: boolean } = {}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(notifications).values({ userId, title: notice.title, message: notice.body, kind: notice.kind ?? null, url: notice.url ?? null });
  await pushToUser(userId, notice).catch(error => console.warn("[Notify] push", error));
  if (options.email && (await wantsEmail(userId, notice.kind))) {
    const user = (await db.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1))[0];
    if (user?.email && isEmail(user.email)) await sendEmail(user.email, notice.title, `${notice.body}\n\n${baseUrl()}${notice.url ?? "/compte/notifications"}`).catch(error => console.warn("[Notify] email", error));
  }
}

export async function notifyUsers(userIds: number[], notice: Notice, options: { email?: boolean } = {}) {
  for (const id of Array.from(new Set(userIds))) await notifyUser(id, notice, options).catch(error => console.warn("[Notify] user", id, error));
}

/** Alerte pour l'équipe (plateforme Manus). Silencieux si le service n'est pas configuré. */
export async function notifyAdmins(title: string, content: string) {
  try { await notifyOwner({ title, content }); } catch (error) { console.warn("[Notify] admin notice skipped:", error instanceof Error ? error.message : error); }
}

/* --------------------------------- Alertes --------------------------------- */
export type SubscribeResult = { status: "confirmed" | "pending_confirmation"; channel: ContactKind };

function confirmationText(topicLabel: string, token: string) {
  return `Confirmez votre alerte « ${topicLabel} » sur Ras Jebel Digital :\n${baseUrl()}/alertes/confirmer?token=${token}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.`;
}

export function topicLabel(topic: string) {
  if (topic === "emploi") return "Nouvelles offres d'emploi";
  if (topic === "offres") return "Nouvelles offres et promotions";
  if (topic.startsWith("louage:")) return `Louage — ${topic.slice(7)}`;
  return topic;
}

/**
 * Abonnement à une alerte. Compte connecté sans contact : notifications in-app/push (immédiat).
 * Contact e-mail/téléphone : double confirmation (lien envoyé au contact), pour éviter qu'on inscrive un tiers.
 */
export async function subscribeToAlert(user: { id: number; email: string | null } | null, input: { topic: string; contact?: string }): Promise<SubscribeResult> {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const rawContact = input.contact?.trim() ?? "";
  if (!rawContact && !user) throw new Error("Indiquez un e-mail ou un téléphone, ou connectez-vous pour recevoir les notifications dans l'application.");
  const contact = rawContact || `app:${user!.id}`;
  const kind = contactKind(contact);
  if (rawContact && kind === "app") throw new Error("Contact invalide : saisissez une adresse e-mail ou un numéro de téléphone.");
  const status = channelStatus();
  if (kind === "email" && !status.email) throw new Error("L'envoi d'e-mails n'est pas activé sur ce site. Connectez-vous pour recevoir les alertes dans l'application.");
  if (kind === "phone" && !status.sms) throw new Error("L'envoi de SMS n'est pas activé sur ce site. Connectez-vous pour recevoir les alertes dans l'application.");

  const normalizedContact = kind === "email" ? contact.toLowerCase() : kind === "phone" ? toE164(contact) : contact;
  const existing = (await db.select().from(alertSubscriptions).where(and(eq(alertSubscriptions.contact, normalizedContact), eq(alertSubscriptions.topic, input.topic))).limit(1))[0];
  if (existing) return { status: existing.confirmedAt ? "confirmed" : "pending_confirmation", channel: kind };

  const count = Number((await db.select({ n: sql<number>`count(*)` }).from(alertSubscriptions).where(eq(alertSubscriptions.contact, normalizedContact)))[0]?.n ?? 0);
  if (count >= 10) throw new Error("Trop d'alertes pour ce contact.");

  const token = newToken();
  const autoConfirmed = kind === "app" || (kind === "email" && user?.email?.toLowerCase() === normalizedContact);
  await db.insert(alertSubscriptions).values({ userId: user?.id ?? null, contact: normalizedContact, topic: input.topic, token, confirmedAt: autoConfirmed ? new Date() : null });
  if (!autoConfirmed) {
    const text = confirmationText(topicLabel(input.topic), token);
    if (kind === "email") await sendEmail(normalizedContact, "Confirmez votre alerte — Ras Jebel Digital", text);
    else await sendSms(normalizedContact, text);
  }
  return { status: autoConfirmed ? "confirmed" : "pending_confirmation", channel: kind };
}

export async function confirmAlert(token: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const row = (await db.select().from(alertSubscriptions).where(eq(alertSubscriptions.token, token)).limit(1))[0];
  if (!row) return { ok: false as const };
  if (!row.confirmedAt) await db.update(alertSubscriptions).set({ confirmedAt: new Date() }).where(eq(alertSubscriptions.id, row.id));
  return { ok: true as const, topic: row.topic };
}

export async function unsubscribeAlert(token: string) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const row = (await db.select().from(alertSubscriptions).where(eq(alertSubscriptions.token, token)).limit(1))[0];
  if (!row) return { ok: false as const };
  await db.delete(alertSubscriptions).where(eq(alertSubscriptions.id, row.id));
  return { ok: true as const, topic: row.topic };
}

/** Envoie une alerte à tous les abonnés confirmés d'un sujet (app + push pour les comptes, e-mail/SMS pour les contacts). */
export async function notifyAlertSubscribers(topic: string, notice: Notice) {
  const db = await getDb();
  if (!db) return { recipients: 0 };
  const subs = await db.select().from(alertSubscriptions).where(and(eq(alertSubscriptions.topic, topic), isNotNull(alertSubscriptions.confirmedAt)));
  const userIds = subs.filter(s => s.userId).map(s => s.userId!) ;
  await notifyUsers(userIds, { ...notice, kind: notice.kind ?? "alert" });
  const status = channelStatus();
  for (const sub of subs) {
    const kind = contactKind(sub.contact);
    const unsubscribe = `${baseUrl()}/alertes/desabonnement?token=${sub.token}`;
    try {
      if (kind === "email" && status.email) await sendEmail(sub.contact, notice.title, `${notice.body}\n\n${baseUrl()}${notice.url ?? ""}\n\nSe désabonner : ${unsubscribe}`);
      else if (kind === "phone" && status.sms) await sendSms(sub.contact, `${notice.title} — ${notice.body}\nStop : ${unsubscribe}`);
    } catch (error) {
      console.warn("[Notify] alert delivery failed:", error instanceof Error ? error.message : error);
    }
  }
  return { recipients: subs.length };
}

/* ------------------------------- Boîte de réception ------------------------------- */
export async function listInbox(userId: number) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] as never[], unread: 0 };
  const items = await db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(100);
  return { available: true as const, items, unread: items.filter(i => !i.readAt).length };
}

export async function unreadCount(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  return Number((await db.select({ n: sql<number>`count(*)` }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt))))[0]?.n ?? 0);
}

export async function markRead(userId: number, ids?: number[]) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const scope = ids?.length ? and(eq(notifications.userId, userId), inArray(notifications.id, ids), isNull(notifications.readAt)) : and(eq(notifications.userId, userId), isNull(notifications.readAt));
  await db.update(notifications).set({ readAt: new Date() }).where(scope);
  return { ok: true as const };
}

/* ------------------------------ Nouvelles offres ------------------------------ */
/** Notifie les abonnés « offres » des offres approuvées et en cours qui n'ont pas encore été annoncées. */
export async function announceNewOffers() {
  const db = await getDb();
  if (!db) return 0;
  const now = new Date();
  const fresh = await db.select().from(offers).where(and(eq(offers.status, "approved"), isNull(offers.notifiedAt), visibleMerchant(offers.merchantName), sql`${offers.startsAt} <= ${now}`, sql`${offers.expiresAt} >= ${now}`)).orderBy(offers.createdAt).limit(20);
  if (!fresh.length) return 0;
  const shown = fresh.slice(0, 3);
  for (const offer of shown) {
    await notifyAlertSubscribers("offres", { title: `Nouvelle offre : ${offer.title}`, body: `${offer.merchantName}${offer.discountPercentage ? ` — -${offer.discountPercentage}%` : ""}`, url: `/offres/${offer.slug}`, kind: "offer" });
  }
  if (fresh.length > shown.length) await notifyAlertSubscribers("offres", { title: `${fresh.length - shown.length} autres nouvelles offres`, body: "Découvrez toutes les offres du moment à Ras Jebel.", url: "/offres", kind: "offer" });
  await db.update(offers).set({ notifiedAt: now }).where(inArray(offers.id, fresh.map(o => o.id)));
  return fresh.length;
}

export function startNotificationScheduler() {
  const tick = () => fireAndForget(announceNewOffers(), "offers sweep");
  const first = setTimeout(tick, 60_000);
  const timer = setInterval(tick, 10 * 60_000);
  first.unref?.(); timer.unref?.();
  return timer;
}
