import { useState } from "react";
import { Check, Compass, Navigation, Sunrise } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { formatCountdown, getNextPrayer, type PrayerTimings } from "@/lib/prayerTimes";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { EmptyState, Skeleton } from "../listing";
import { TileMap } from "../TileMap";
import { L, PRAYERS, Page, Source, maps, toMinutes, tunisMinutes, useNow } from "./Guide";
import { PrayerReminders } from "./PrayerReminders";

/* Horaires de prière : cadran de 24 heures (midi en haut), prière suivante au centre. */
const KEYS = Object.keys(PRAYERS) as (keyof PrayerTimings)[];
const point = (min: number, r: number) => { const a = (min / 1440) * 2 * Math.PI + Math.PI / 2; return [150 + r * Math.cos(a), 150 + r * Math.sin(a)]; };
const arc = (from: number, to: number, r: number) => { const [x1, y1] = point(from, r); const [x2, y2] = point(to, r); const len = (to - from + 1440) % 1440; return `M${x1} ${y1}A${r} ${r} 0 ${len > 720 ? 1 : 0} 1 ${x2} ${y2}`; };
/** Direction de La Mecque depuis Ras Jebel, en degrés depuis le nord. */
export const QIBLA = (() => { const rad = Math.PI / 180; const [a, b] = [37.215 * rad, 21.4225 * rad]; const d = (39.8262 - 10.124) * rad; return Math.round((Math.atan2(Math.sin(d), Math.cos(a) * Math.tan(b) - Math.sin(a) * Math.cos(d)) / rad + 360) % 360); })();

function Dial({ timings, minutes, next, countdown, locale }: { timings: PrayerTimings; minutes: number; next: { key: keyof PrayerTimings; time: string }; countdown: string; locale: Locale }) {
  const [nx, ny] = point(minutes, 118);
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[360px]" dir="ltr">
      <svg viewBox="-16 -8 332 316" className="size-full" aria-hidden>
        <circle cx="150" cy="150" r="118" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="14" /><path d={arc(toMinutes(timings.Sunrise), toMinutes(timings.Maghrib), 118)} fill="none" stroke="#ffd27a" strokeOpacity=".55" strokeWidth="14" strokeLinecap="round" />
        {Array.from({ length: 24 }, (_, h) => { const [x1, y1] = point(h * 60, 100); const [x2, y2] = point(h * 60, h % 6 ? 104 : 108); return <path key={h} d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#fff" strokeOpacity={h % 6 ? 0.3 : 0.8} strokeWidth="1.5" />; })}
        {KEYS.map(k => { const [x, y] = point(toMinutes(timings[k]), 118); const [tx, ty] = point(toMinutes(timings[k]), 141); const on = k === next.key; return <g key={k}><circle cx={x} cy={y} r={on ? 9 : 5.5} fill={on ? "var(--nd-promo)" : "#fff"} stroke="#0b3742" strokeWidth="2.5" />{k !== "Sunrise" && <text x={tx} y={ty + 3} textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight={on ? 800 : 500}>{timings[k]}</text>}</g>; })}
        <circle cx={nx} cy={ny} r="4" fill="#0b3742" stroke="#fff" strokeWidth="2" /><path d={`M${point(minutes, 92).join(" ")}L${nx} ${ny}`} stroke="#fff" strokeWidth="2" />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center" dir={locale === "ar" ? "rtl" : "ltr"}><span className="text-[13px] text-white/75">{tr(["Prochaine prière", "الصلاة القادمة", "Next prayer"], locale)}</span><strong className="text-[27px] font-extrabold leading-tight">{tr(PRAYERS[next.key], locale)}</strong><span dir="ltr" className="text-[21px] font-bold text-[#ffd27a]">{next.time}</span><span dir="ltr" className="mt-1 font-mono text-[16px] tabular-nums" aria-live="off">− {countdown}</span></div>
    </div>
  );
}

export function NdPrayers() {
  const now = useNow(); const minutes = tunisMinutes(now); const q = trpc.catalog.prayerTimes.useQuery(); const [mosque, setMosque] = useState<number | null>(null);
  return (
    <Page here={["Horaires de prière", "مواقيت الصلاة", "Prayer times"]} title={["Horaires de prière", "مواقيت الصلاة", "Prayer times"]}>
      {locale => {
        const t = (x: T3) => tr(x, locale); const d = q.data; if (q.isLoading) return <Skeleton h="h-96" />;
        if (!d?.timings) return <EmptyState text={t(["Horaires indisponibles pour le moment.", "المواقيت غير متاحة حاليًا.", "Times unavailable right now."])} locale={locale} />;
        const timings = d.timings; const next = getNextPrayer(now, timings); const today = new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Tunis" }).format(now);
        const pins = d.mosques.map((m, i) => ({ id: i + 1, lat: m.lat, lng: m.lng, label: L(m.name, locale) }));
        return (
          <>
            <section className="relative isolate overflow-hidden rounded-2xl bg-[#0b3742] p-6 text-white sm:p-9">
              <svg aria-hidden className="absolute inset-0 -z-10 size-full opacity-[.07]"><defs><pattern id="nd-star" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M36 8l8 12 14-2-2 14 12 8-12 8 2 14-14-2-8 12-8-12-14 2 2-14L4 40l12-8-2-14 14 2z" fill="none" stroke="#fff" strokeWidth="1.5" /></pattern></defs><rect width="100%" height="100%" fill="url(#nd-star)" /></svg>
              <div className="grid items-center gap-8 lg:grid-cols-[1fr_380px]">
                <div><p className="text-[15px] font-semibold text-white/80">{L(d.city, locale)}</p><p className="mt-1 text-[25px] font-extrabold first-letter:uppercase sm:text-[31px]">{today}</p>{d.hijriDate && <p className="mt-1 text-[17px] text-[#ffd27a]"><bdi>{d.hijriDate}</bdi></p>}
                  <dl className="mt-6 grid max-w-md grid-cols-2 gap-3"><div className="rounded-xl bg-white/10 p-3.5"><dt className="flex items-center gap-1.5 text-[13px] text-white/75"><Sunrise size={15} aria-hidden />{t(PRAYERS.Sunrise)}</dt><dd dir="ltr" className="text-[21px] font-extrabold rtl:text-right">{timings.Sunrise}</dd></div><div className="flex items-center justify-between rounded-xl bg-white/10 p-3.5"><div><dt className="flex items-center gap-1.5 text-[13px] text-white/75"><Compass size={15} aria-hidden />{t(["Qibla", "القبلة", "Qibla"])}</dt><dd className="text-[21px] font-extrabold"><bdi dir="ltr">{QIBLA}°</bdi></dd></div><svg viewBox="0 0 40 40" aria-hidden className="size-11"><circle cx="20" cy="20" r="18" fill="none" stroke="#fff" strokeOpacity=".4" /><text x="20" y="9.5" textAnchor="middle" fill="#fff" fontSize="7">N</text><path d="M20 6l5 14h-10z" fill="var(--nd-promo)" transform={`rotate(${QIBLA} 20 20)`} /></svg></div></dl>
                  <p className="mt-2 text-[12.5px] text-white/70">{t(["Qibla : angle depuis le nord, vers l'est.", "القبلة: الزاوية انطلاقًا من الشمال نحو الشرق.", "Qibla: angle from north, clockwise."])}</p></div>
                <Dial timings={timings} minutes={minutes} next={next} countdown={formatCountdown(next.target.getTime() - now.getTime())} locale={locale} />
              </div>
            </section>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label={t(["Prières du jour", "صلوات اليوم", "Today's prayers"])}>{KEYS.filter(k => k !== "Sunrise").map(k => { const on = k === next.key; const past = !on && toMinutes(timings[k]) <= minutes; return <li key={k} aria-current={on ? "time" : undefined} className={`flex items-center justify-between gap-3 rounded-2xl border p-4 lg:flex-col lg:items-start ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white"}`}><span><span className="block text-[16px] font-bold">{t(PRAYERS[k])}</span><span className={`flex items-center gap-1 text-[13px] ${on ? "text-white/85" : "text-[var(--nd-muted)]"}`}>{on ? t(next.isNextDay ? ["Demain", "غدًا", "Tomorrow"] : ["Prochaine", "القادمة", "Next"]) : past ? <><Check size={14} aria-hidden />{t(["Passée", "انتهت", "Passed"])}</> : t(["À venir", "لاحقًا", "Later"])}</span></span><strong dir="ltr" className={`text-[27px] font-extrabold ${past ? "text-[var(--nd-muted)]" : ""}`}>{timings[k]}</strong></li>; })}</ol>
            <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
              {d.mosques.length > 0 && <section className="nd-card overflow-hidden"><h2 className="p-5 pb-3 text-[19px] font-bold">{t(["Mosquées de Ras Jebel", "مساجد رأس الجبل", "Mosques in Ras Jebel"])}</h2><TileMap pins={pins} selected={mosque} onSelect={setMosque} locale={locale} className="h-[260px] !rounded-none !border-x-0" /><ul className="divide-y divide-[var(--nd-line-soft)] px-5">{d.mosques.map((m, i) => <li key={m.id} className="flex items-center justify-between gap-3 py-3"><button type="button" onClick={() => setMosque(i + 1)} className="min-w-0 text-start hover:text-[var(--nd-brand)]"><bdi className="block font-bold">{L(m.name, locale)}</bdi><bdi className="text-[13px] text-[var(--nd-muted)]">{L(m.address, locale)}</bdi></button><a href={maps(m.lat, m.lng)} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--soft !h-9 shrink-0"><Navigation size={15} aria-hidden />{t(["Y aller", "الاتجاه", "Go"])}</a></li>)}</ul></section>}
              <PrayerReminders locale={locale} />
            </div>
            <Source>{t(["Source", "المصدر", "Source"])} : {d.methodName} · {t(["mise à jour", "آخر تحديث", "updated"])} {formatDate(d.updatedAt, locale)}</Source>
          </>
        );
      }}
    </Page>
  );
}
