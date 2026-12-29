import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { ADHAN_EVENT, PRAYER_KEYS, claimAdhan, claimNotification, loadPrefs, prayerDue, reminderDue } from "@/lib/prayerPrefs";
import { getAfricaTunisDateParts, type PrayerKey } from "@/lib/prayerTimes";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";

/* Adhan à l'heure de la prière, sur toutes les pages. Le son vient du lecteur officiel YouTube, qui doit rester visible. */
const VIDEO = "O3eem7f0qjk";
const NAMES: Record<PrayerKey, T3> = { Fajr: ["Fajr", "الفجر", "Fajr"], Dhuhr: ["Dhuhr", "الظهر", "Dhuhr"], Asr: ["Asr", "العصر", "Asr"], Maghrib: ["Maghrib", "المغرب", "Maghrib"], Isha: ["Isha", "العشاء", "Isha"] };
const tunis = (now: Date) => {
  const p = getAfricaTunisDateParts(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  return { date: `${p.year}-${pad(p.month)}-${pad(p.day)}`, minutes: p.hour * 60 + p.minute };
};
const currentLocale = (): Locale => {
  try { return (localStorage.getItem("rj-locale") as Locale) || "ar"; } catch { return "ar"; }
};

async function showLocalPrayerNotification(prayer: PrayerKey, offsetMinutes: number, tag: string) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const locale = currentLocale();
  const name = NAMES[prayer];
  const title = tr([`🕌 Prière de ${name[0]}`, `🕌 صلاة ${name[1]}`, `🕌 ${name[2]} prayer`], locale);
  const body = offsetMinutes
    ? tr([`Dans ${offsetMinutes} minutes à Ras Jebel.`, `بعد ${offsetMinutes} دقيقة في رأس الجبل.`, `In ${offsetMinutes} minutes in Ras Jebel.`], locale)
    : tr(["C'est l'heure de la prière à Ras Jebel.", "حان وقت الصلاة في رأس الجبل.", "It is prayer time in Ras Jebel."], locale);
  const options: NotificationOptions = {
    body,
    icon: "/rj-digital-icon.svg",
    badge: "/rj-digital-icon.svg",
    tag,
    data: { url: offsetMinutes ? "/prieres" : `/prieres?adhan=${prayer}` },
  };
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return;
      }
    }
    new Notification(title, options);
  } catch {
    /* notification facultative si le navigateur bloque */
  }
}

export function Adhan() {
  const [playing, setPlaying] = useState<{ prayer: PrayerKey | null; id: number } | null>(null);
  const [active, setActive] = useState(() => { const p = loadPrefs(); return p.adhan || p.enabled; });
  const q = trpc.catalog.prayerTimes.useQuery(undefined, { enabled: active, staleTime: 1_800_000, refetchInterval: 1_800_000, refetchIntervalInBackground: true });
  const timings = q.data?.timings;

  useEffect(() => {
    const play = (e: Event) => setPlaying({ prayer: (e as CustomEvent<PrayerKey | null>).detail, id: Date.now() });
    window.addEventListener(ADHAN_EVENT, play);
    // Ouverture depuis la notification : /prieres?adhan=Maghrib
    const asked = new URLSearchParams(location.search).get("adhan"); if (PRAYER_KEYS.includes(asked as PrayerKey)) { setPlaying({ prayer: asked as PrayerKey, id: Date.now() }); history.replaceState(null, "", location.pathname); }
    return () => window.removeEventListener(ADHAN_EVENT, play);
  }, []);
  useEffect(() => {
    const check = () => {
      const prefs = loadPrefs();
      setActive(prefs.adhan || prefs.enabled);
      if (!timings || (!prefs.adhan && !prefs.enabled)) return;
      const { date, minutes } = tunis(new Date());
      if (prefs.adhan) {
        const prayer = prayerDue(timings, minutes, prefs.prayers);
        if (prayer && claimAdhan(date, prayer)) setPlaying({ prayer, id: Date.now() });
      }
      if (prefs.enabled && "Notification" in window && Notification.permission === "granted") {
        const due = reminderDue(timings, minutes, prefs.prayers, prefs.offsetMinutes);
        if (due && claimNotification(date, due, prefs.offsetMinutes)) {
          void showLocalPrayerNotification(due, prefs.offsetMinutes, `rj-prayer:${date}:${due}:${prefs.offsetMinutes}`);
        }
      }
    };
    check(); const timer = setInterval(check, 10_000); return () => clearInterval(timer);
  }, [timings]);

  if (!playing) return null;
  const locale = currentLocale();
  const t = (x: T3) => tr(x, locale); const name = playing.prayer && NAMES[playing.prayer];
  return (
    <section role="alert" dir={locale === "ar" ? "rtl" : "ltr"} style={{ fontFamily: '"Cairo", "Noto Sans Arabic", "Inter", sans-serif' }} className="fixed bottom-4 end-4 z-[100] w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-2xl bg-[#0b3742] text-white shadow-2xl" onKeyDown={e => { if (e.key === "Escape") setPlaying(null); }}>
      <div className="flex items-start justify-between gap-3 p-4"><div><p className="text-[17px] font-bold">{name ? t([`C'est l'heure de la prière : ${name[0]}`, `حان وقت صلاة ${name[1]}`, `It is time for ${name[2]}`]) : t(["Adhan", "الأذان", "Adhan"])}</p><p className="mt-0.5 text-[13px] text-white/80">{t(["Si le son ne démarre pas, touchez la vidéo.", "إذا لم يبدأ الصوت، اضغط على الفيديو.", "If the sound does not start, tap the video."])}</p></div>
        <button type="button" onClick={() => setPlaying(null)} aria-label={t(["Arrêter l'adhan", "إيقاف الأذان", "Stop the adhan"])} className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25 focus-visible:outline-3 focus-visible:outline-white"><X size={20} aria-hidden /></button></div>
      <iframe key={playing.id} title={t(["Adhan", "الأذان", "Adhan"])} src={`https://www.youtube-nocookie.com/embed/${VIDEO}?autoplay=1&playsinline=1&rel=0`} allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" className="block aspect-video min-h-[200px] w-full border-0" />
    </section>
  );
}
