import * as webpush from "web-push";
import { claimPrayerNotification, getPrayerSubscriptions, removePrayerSubscription } from "./db";
import { getRasJebelPrayerTimes } from "./externalData";

export function prayerNotificationKey(dateKey: string, prayer: string, offsetMinutes: number, subscriptionId: string | number) {
  return `${dateKey}:${prayer}:${offsetMinutes}:${subscriptionId}`;
}

export function isPrayerSendDue(prayerTime: string, offsetMinutes: number, now: Date, timeZone: string) {
  const [prayerHour, prayerMinute] = prayerTime.split(":").map(Number);
  const targetMinutes = ((prayerHour * 60 + prayerMinute - offsetMinutes) % 1440 + 1440) % 1440;
  const local = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(local.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(local.find((part) => part.type === "minute")?.value ?? "0");
  return hour * 60 + minute === targetMinutes;
}

const ARABIC: Record<string, string> = { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };
export function prayerMessage(prayer: string, offsetMinutes: number, locale: string) {
  if (locale === "ar") return { title: `🕌 صلاة ${ARABIC[prayer] ?? prayer}`, body: offsetMinutes ? `بعد ${offsetMinutes} دقيقة في رأس الجبل.` : "حان وقت الصلاة في رأس الجبل." };
  if (locale === "en") return { title: `🕌 ${prayer} prayer`, body: offsetMinutes ? `In ${offsetMinutes} minutes in Ras Jebel.` : "It is prayer time in Ras Jebel." };
  return { title: `🕌 Prière de ${prayer}`, body: offsetMinutes ? `Dans ${offsetMinutes} minutes à Ras Jebel.` : "C'est l'heure de la prière à Ras Jebel." };
}

const sentKeys = new Set<string>();

export function claimPrayerNotificationKey(key: string) {
  if (sentKeys.has(key)) return false;
  sentKeys.add(key);
  return true;
}

export function shouldRemoveExpiredSubscription(statusCode: number | undefined) {
  return statusCode === 404 || statusCode === 410;
}

export function getConfiguredVapidDetails() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return null;
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
  } catch (error) {
    console.warn("[Prayer Push] Web Push is disabled: invalid VAPID configuration.", error);
    return null;
  }
  return { publicKey, privateKey, subject };
}

export function startPrayerPushScheduler() {
  if (!getConfiguredVapidDetails()) {
    console.warn("[Prayer Push] Web Push is disabled: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT are required.");
    return null;
  }

  const run = async () => {
    const now = new Date();
    const prayerData = await getRasJebelPrayerTimes();
    if (!prayerData.liveFetched || !prayerData.timings) {
      console.warn("[Prayer Push] Skipped: live prayer times unavailable.", prayerData.fallbackReason || "");
      return;
    }

    const dateKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Tunis",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
    const subscriptions = await getPrayerSubscriptions();

    for (const subscription of subscriptions) {
      if (!subscription.enabled) continue;
      let prayers: string[] = [];
      try {
        prayers = JSON.parse(subscription.prayers);
      } catch {
        continue;
      }
      for (const prayer of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]) {
        if (!prayers.includes(prayer)) continue;
        const prayerTime = prayerData.timings[prayer as keyof typeof prayerData.timings];
        if (!isPrayerSendDue(prayerTime, subscription.offsetMinutes, now, "Africa/Tunis")) continue;

        const key = prayerNotificationKey(dateKey, prayer, subscription.offsetMinutes, subscription.id);
        const persistedClaim = await claimPrayerNotification(key);
        if (persistedClaim === false) continue;
        if (persistedClaim === null && !claimPrayerNotificationKey(key)) continue;

        const payload = JSON.stringify({
          ...prayerMessage(prayer, subscription.offsetMinutes, subscription.locale),
          tag: key,
          url: subscription.offsetMinutes ? "/prieres" : `/prieres?adhan=${prayer}`,
        });
        try {
          await webpush.sendNotification(
            { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
            payload
          );
        } catch (error) {
          const statusCode = (error as { statusCode?: number }).statusCode;
          if (shouldRemoveExpiredSubscription(statusCode)) {
            await removePrayerSubscription(subscription.endpoint);
          }
          console.warn("[Prayer Push] Delivery failed.", statusCode ?? error);
        }
      }
    }
  };

  // Une erreur (base ou réseau) ne doit pas arrêter le serveur. Deux passages par minute : aucune minute sautée, l'envoi reste unique.
  const tick = () => void run().catch(error => console.warn("[Prayer Push] run failed:", error instanceof Error ? error.message : error));
  tick();
  const timer = setInterval(tick, 30_000);
  timer.unref();
  return timer;
}
