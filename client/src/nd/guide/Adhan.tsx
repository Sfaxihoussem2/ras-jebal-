import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { ADHAN_EVENT, PRAYER_KEYS, claimAdhan, loadPrefs, prayerDue } from "@/lib/prayerPrefs";
import type { PrayerKey } from "@/lib/prayerTimes";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";

/* Adhan à l'heure de la prière, sur toutes les pages. Le son vient du lecteur officiel YouTube, qui doit rester visible. */
const VIDEO = "O3eem7f0qjk";
const NAMES: Record<PrayerKey, T3> = { Fajr: ["Fajr", "الفجر", "Fajr"], Dhuhr: ["Dhuhr", "الظهر", "Dhuhr"], Asr: ["Asr", "العصر", "Asr"], Maghrib: ["Maghrib", "المغرب", "Maghrib"], Isha: ["Isha", "العشاء", "Isha"] };
const tunis = (now: Date) => { const [date, time] = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Tunis", dateStyle: "short", timeStyle: "short" }).format(now).split(" "); const [h, m] = time.split(":").map(Number); return { date, minutes: h * 60 + m }; };

export function Adhan() {
  const [playing, setPlaying] = useState<{ prayer: PrayerKey | null; id: number } | null>(null); const [on, setOn] = useState(() => loadPrefs().adhan);
  const q = trpc.catalog.prayerTimes.useQuery(undefined, { enabled: on, staleTime: 1_800_000, refetchInterval: 1_800_000, refetchIntervalInBackground: true }); const timings = q.data?.timings;

  useEffect(() => {
    const play = (e: Event) => setPlaying({ prayer: (e as CustomEvent<PrayerKey | null>).detail, id: Date.now() });
    window.addEventListener(ADHAN_EVENT, play);
    // Ouverture depuis la notification : /prieres?adhan=Maghrib
    const asked = new URLSearchParams(location.search).get("adhan"); if (PRAYER_KEYS.includes(asked as PrayerKey)) { setPlaying({ prayer: asked as PrayerKey, id: Date.now() }); history.replaceState(null, "", location.pathname); }
    return () => window.removeEventListener(ADHAN_EVENT, play);
  }, []);
  useEffect(() => {
    const check = () => {
      const prefs = loadPrefs(); setOn(prefs.adhan); if (!prefs.adhan || !timings) return;
      const { date, minutes } = tunis(new Date()); const prayer = prayerDue(timings, minutes, prefs.prayers);
      if (prayer && claimAdhan(date, prayer)) setPlaying({ prayer, id: Date.now() });
    };
    check(); const timer = setInterval(check, 10_000); return () => clearInterval(timer);
  }, [timings]);

  if (!playing) return null;
  let locale: Locale = "ar"; try { locale = (localStorage.getItem("rj-locale") as Locale) || "ar"; } catch { /* arabe par défaut */ }
  const t = (x: T3) => tr(x, locale); const name = playing.prayer && NAMES[playing.prayer];
  return (
    <section role="alert" dir={locale === "ar" ? "rtl" : "ltr"} style={{ fontFamily: '"Cairo", "Noto Sans Arabic", "Inter", sans-serif' }} className="fixed bottom-4 end-4 z-[100] w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-2xl bg-[#0b3742] text-white shadow-2xl" onKeyDown={e => { if (e.key === "Escape") setPlaying(null); }}>
      <div className="flex items-start justify-between gap-3 p-4"><div><p className="text-[17px] font-bold">{name ? t([`C'est l'heure de la prière : ${name[0]}`, `حان وقت صلاة ${name[1]}`, `It is time for ${name[2]}`]) : t(["Adhan", "الأذان", "Adhan"])}</p><p className="mt-0.5 text-[13px] text-white/80">{t(["Si le son ne démarre pas, touchez la vidéo.", "إذا لم يبدأ الصوت، اضغط على الفيديو.", "If the sound does not start, tap the video."])}</p></div>
        <button type="button" onClick={() => setPlaying(null)} aria-label={t(["Arrêter l'adhan", "إيقاف الأذان", "Stop the adhan"])} className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25 focus-visible:outline-3 focus-visible:outline-white"><X size={20} aria-hidden /></button></div>
      <iframe key={playing.id} title={t(["Adhan", "الأذان", "Adhan"])} src={`https://www.youtube-nocookie.com/embed/${VIDEO}?autoplay=1&playsinline=1&rel=0`} allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" className="block aspect-video min-h-[200px] w-full border-0" />
    </section>
  );
}
