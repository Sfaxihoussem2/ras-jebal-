import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { AlertTriangle, Bell, Building2, Bus, CalendarDays, Info, Moon, Navigation, Phone, Pill, Sun } from "lucide-react";
import type { LocalizedText, LocalNewsItem, PublicServiceItem } from "@shared/rasJebelTypes";
import type { Locale } from "@/lib/i18n";
import { formatCountdown, getAfricaTunisDateParts, getNextPrayer, type PrayerTimings } from "@/lib/prayerTimes";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { NdShell } from "../Layout";
import { PrayerReminders } from "./PrayerReminders";
import { Breadcrumb, EmptyState, SearchBox, SectionTitle, Skeleton } from "../listing";

/* Guide de la ville (maquettes 05.10 et 05.04 pharmacies de garde). */

export const L = (t: LocalizedText, locale: Locale) => t[locale] || t.fr;
const HOME: T3 = ["Accueil", "الرئيسية", "Home"];
const GUIDE: T3 = ["Guide de la ville", "دليل المدينة", "City guide"];
const crumbs = (locale: Locale, here?: T3): [string | null, string][] => [["/", tr(HOME, locale)], [here ? "/guide" : null, tr(GUIDE, locale)], ...(here ? [[null, tr(here, locale)] as [null, string]] : [])];
const PRAYERS: Record<keyof PrayerTimings, T3> = { Fajr: ["Fajr", "الفجر", "Fajr"], Sunrise: ["Lever du soleil", "الشروق", "Sunrise"], Dhuhr: ["Dhuhr", "الظهر", "Dhuhr"], Asr: ["Asr", "العصر", "Asr"], Maghrib: ["Maghrib", "المغرب", "Maghrib"], Isha: ["Isha", "العشاء", "Isha"] };
export const maps = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export function useNow(ms = 1000) { const [now, setNow] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => setNow(new Date()), ms); return () => clearInterval(t); }, [ms]); return now; }

export function Page({ here, title, intro, children }: { here?: T3; title: T3; intro?: T3; children: (locale: Locale) => ReactNode }) {
  return (
    <NdShell>
      {({ locale }) => (
        <div className="nd-container flex flex-col gap-5 pb-14 pt-5">
          <Breadcrumb items={crumbs(locale, here)} locale={locale} />
          <div><h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]">{tr(title, locale)}</h1>{intro && <p className="mt-1 text-[15px] text-[var(--nd-muted)]">{tr(intro, locale)}</p>}</div>
          {children(locale)}
        </div>
      )}
    </NdShell>
  );
}
export const Source = ({ children }: { children: ReactNode }) => <p className="flex items-center gap-2 rounded-lg bg-[var(--nd-bg)] px-3 py-2 text-[12.5px] text-[var(--nd-muted)]"><Info size={14} aria-hidden />{children}</p>;

/** Avis publié par l'administration (Infos pratiques) : gardes de pharmacie, perturbations de bus. */
export function CityNotice({ kind, locale }: { kind: "pharmacyGuards" | "busNotices"; locale: Locale }) {
  const notice = trpc.practical.notices.useQuery(undefined, { staleTime: 300_000 }).data?.[kind];
  if (!notice?.text?.trim()) return null;
  return <section aria-label={tr(["Avis", "إعلان", "Notice"], locale)} className="flex items-start gap-3 rounded-xl border border-[#f5b78f] bg-[#fff1e6] p-4"><Bell size={18} className="mt-0.5 shrink-0 text-[var(--nd-promo)]" aria-hidden /><div className="min-w-0"><p className="whitespace-pre-line text-[15px] font-semibold" dir="auto">{notice.text}</p>{notice.updatedAt && <p className="mt-1 text-[12.5px] text-[var(--nd-muted)]">{tr(["Mis à jour le", "آخر تحديث", "Updated"], locale)} {formatDate(notice.updatedAt, locale)}</p>}</div></section>;
}

/* Heures à l'heure de Tunis, quel que soit le fuseau du visiteur. */
export const toMinutes = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
export const tunisMinutes = (now: Date) => { const p = getAfricaTunisDateParts(now); return p.hour * 60 + p.minute; };
export const isSummerTimetable = (now: Date) => { const { month } = getAfricaTunisDateParts(now); return month >= 6 && month <= 9; };

/* Prochain bus au départ de Ras Jebel (horaires d'été de juin à septembre). */
function nextBus(items: { servesRasJebel: boolean; departuresWinter: string[]; departuresSummer: string[]; destinationFr: string; destinationAr: string; destinationEn: string }[], now: Date) {
  const summer = isSummerTimetable(now); const mins = tunisMinutes(now);
  let best: { time: string; to: LocalizedText; at: number } | null = null;
  for (const r of items.filter(x => x.servesRasJebel)) for (const t of summer ? r.departuresSummer : r.departuresWinter) {
    const at = toMinutes(t);
    if (at >= mins && (!best || at < best.at)) best = { time: t, at, to: { fr: r.destinationFr, ar: r.destinationAr, en: r.destinationEn } };
  }
  return best;
}

/* --------------------------------- Accueil (05.10) --------------------------------- */
export function NdGuide() {
  const now = useNow(30_000);
  const prayer = trpc.catalog.prayerTimes.useQuery(undefined, { staleTime: 3_600_000 });
  const weather = trpc.catalog.weather.useQuery(undefined, { staleTime: 1_800_000 });
  const pharmacies = trpc.catalog.pharmacies.useQuery(undefined, { staleTime: 3_600_000 });
  const buses = trpc.catalog.buses.useQuery(undefined, { staleTime: 3_600_000 });
  const news = trpc.catalog.news.useQuery(undefined, { staleTime: 600_000 });
  return (
    <Page title={["Guide de la ville de Ras Jebel", "دليل مدينة رأس الجبل", "Ras Jebel city guide"]} intro={["Toutes les infos pratiques au même endroit, avec la source et la date de mise à jour.", "كل المعلومات العملية في مكان واحد، مع ذكر المصدر وتاريخ التحديث.", "All practical info in one place, with source and update date."]}>
      {locale => {
        const timings = prayer.data?.timings; const np = timings ? getNextPrayer(now, timings) : null;
        const pharma = pharmacies.data?.items.find(p => p.type === (tunisMinutes(now) >= 19 * 60 || tunisMinutes(now) < 8 * 60 ? "nuit" : "garde")) ?? pharmacies.data?.items[0];
        const bus = buses.data ? nextBus(buses.data.items, now) : null;
        const w = weather.data;
        const kpis: [string, ReactNode, T3, string, string][] = [
          ["/prieres", <Moon size={16} aria-hidden />, ["Prochaine prière", "الصلاة القادمة", "Next prayer"], np ? `${tr(PRAYERS[np.key], locale)} ${np.time}` : "—", np ? tr([`dans ${formatCountdown(np.target.getTime() - now.getTime()).slice(0, 5).replace(":", " h ")}`, `بعد ${formatCountdown(np.target.getTime() - now.getTime()).slice(0, 5).replace(":", " س ")} د`, `in ${formatCountdown(np.target.getTime() - now.getTime()).slice(0, 5).replace(":", " h ")}`], locale) : ""],
          ["/buses", <Bus size={16} aria-hidden />, ["Prochain bus", "الحافلة القادمة", "Next bus"], bus ? `${L(bus.to, locale)} ${bus.time}` : "—", bus ? tr(["Depuis Ras Jebel", "من رأس الجبل", "From Ras Jebel"], locale) : tr(["Plus de départ aujourd'hui", "لا رحلات أخرى اليوم", "No more departures today"], locale)],
          ["/pharmacies", <Pill size={16} aria-hidden />, ["Pharmacie de garde", "صيدلية الاستمرار", "On-duty pharmacy"], pharma ? (locale === "ar" ? pharma.nameAr : pharma.nameFr) : "—", pharma ? (locale === "ar" ? pharma.hoursAr : pharma.hoursFr) : ""],
          ["/meteo", <Sun size={16} aria-hidden />, ["Météo", "الطقس", "Weather"], w ? `${Math.round(w.temperature)}°` : "—", w ? (locale === "ar" ? w.conditionAr : locale === "en" ? w.conditionEn : w.conditionFr) : ""],
        ];
        const tiles: [string, ReactNode, T3][] = [
          ["/prieres", <Moon size={22} aria-hidden />, ["Horaires de prière", "مواقيت الصلاة", "Prayer times"]],
          ["/buses", <Bus size={22} aria-hidden />, ["Horaires de bus", "أوقات الحافلات", "Bus times"]],
          ["/pharmacies", <Pill size={22} aria-hidden />, ["Pharmacies de garde", "صيدليات الاستمرار", "On-duty pharmacies"]],
          ["/services-publics", <Building2 size={22} aria-hidden />, ["Services publics", "الخدمات العمومية", "Public services"]],
          ["/numeros-utiles", <Phone size={22} aria-hidden />, ["Numéros utiles", "أرقام مفيدة", "Useful numbers"]],
          ["/actualites", <Bell size={22} aria-hidden />, ["Actualité locale", "أخبار محلية", "Local news"]],
          ["/evenements", <CalendarDays size={22} aria-hidden />, ["Agenda", "الأجندة", "Events"]],
          ["/transport", <Navigation size={22} aria-hidden />, ["Taxis et louages", "التاكسي واللواج", "Taxis and louages"]],
        ];
        return (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{kpis.map(([href, icon, label, value, sub]) => <Link key={href} href={href} className="nd-card flex flex-col gap-1.5 p-5 hover:border-[var(--nd-brand)]"><span className="flex items-center gap-2 text-[13px] text-[var(--nd-muted)]">{icon}{tr(label, locale)}</span><bdi className="text-[22px] font-extrabold text-[var(--nd-brand)]">{value}</bdi><span className="text-[12.5px] text-[var(--nd-muted)]">{sub}</span></Link>)}</section>
            <section className="-mx-4 bg-[var(--nd-bg)] px-4 py-8 sm:-mx-6 sm:px-6"><h2 className="mb-5 text-[24px] font-bold sm:text-[28px]">{tr(["Rubriques", "الأقسام", "Sections"], locale)}</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{tiles.map(([href, icon, label]) => <Link key={href} href={href} className="nd-card flex flex-col items-center gap-3 p-5 text-center hover:border-[var(--nd-brand)]"><span className="grid size-12 place-items-center rounded-full bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]">{icon}</span><span className="text-[15px] font-semibold">{tr(label, locale)}</span></Link>)}</div></section>
            <section><SectionTitle title={tr(["Actualité locale", "أخبار محلية", "Local news"], locale)} href="/actualites" more={["Toutes les actus", "كل الأخبار", "All news"]} locale={locale} />{news.isLoading ? <div className="grid gap-4 md:grid-cols-3">{[1, 2, 3].map(i => <Skeleton key={i} h="h-36" />)}</div> : <div className="grid gap-4 md:grid-cols-3">{(news.data?.items ?? []).slice(0, 3).map(n => <NewsCard key={n.id} item={n} locale={locale} />)}</div>}</section>
          </>
        );
      }}
    </Page>
  );
}

function NewsCard({ item, locale, full }: { item: LocalNewsItem; locale: Locale; full?: boolean }) {
  return (
    <article className="nd-card flex flex-col gap-2 p-5">
      <p className="text-[12.5px] text-[var(--nd-muted)]"><bdi>{item.sourceName}</bdi> · {formatDate(item.publishedAt, locale)}{item.category ? ` · ${item.category}` : ""}</p>
      <h3 className="text-[17px] font-bold leading-snug" dir="auto">{L(item.title, locale)}</h3>
      {full && <p className="text-[14px] leading-6 text-[var(--nd-ink-2)]" dir="auto">{L(item.summary, locale)}</p>}
      <a href={item.originalPostUrl} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--outline mt-auto !h-8 self-start !px-3 !text-[13px]">{tr(["Lire à la source", "اقرأ", "Read at source"], locale)} ↗</a>
    </article>
  );
}

/* --------------------------------- Prières --------------------------------- */
export function NdPrayers() {
  const now = useNow();
  const q = trpc.catalog.prayerTimes.useQuery();
  return (
    <Page here={["Horaires de prière", "مواقيت الصلاة", "Prayer times"]} title={["Horaires de prière", "مواقيت الصلاة", "Prayer times"]}>
      {locale => {
        const d = q.data; if (q.isLoading) return <Skeleton h="h-96" />;
        if (!d?.timings) return <EmptyState text={tr(["Horaires indisponibles pour le moment.", "المواقيت غير متاحة حاليًا.", "Times unavailable right now."], locale)} locale={locale} />;
        const np = getNextPrayer(now, d.timings);
        return (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            <div className="flex flex-col gap-4">
              <p className="text-[15px] text-[var(--nd-muted)]">{d.dateReadable} · <bdi>{d.hijriDate}</bdi> · {L(d.city, locale)}</p>
              <table className="nd-card w-full overflow-hidden text-[15px]"><thead className="bg-[var(--nd-bg)] text-[var(--nd-muted)]"><tr><th scope="col" className="p-3 text-start font-semibold">{tr(["Prière", "الصلاة", "Prayer"], locale)}</th><th scope="col" className="p-3 text-start font-semibold">{tr(["Heure", "الوقت", "Time"], locale)}</th></tr></thead>
                <tbody>{(Object.keys(PRAYERS) as (keyof PrayerTimings)[]).map(k => { const next = k === np.key; return <tr key={k} aria-current={next ? "time" : undefined} className={`border-t border-[var(--nd-line-soft)] ${next ? "bg-[var(--nd-brand-soft)] font-bold text-[var(--nd-brand)]" : ""}`}><td className="p-3">{tr(PRAYERS[k], locale)}</td><td className="p-3" dir="ltr">{d.timings![k]}</td></tr>; })}</tbody></table>
              <Source>{tr(["Source", "المصدر", "Source"], locale)} : {d.methodName} · {tr(["mise à jour", "آخر تحديث", "updated"], locale)} {formatDate(d.updatedAt, locale)}{!d.liveFetched && ` · ${tr(["horaires calculés", "مواقيت محسوبة", "calculated times"], locale)}`}</Source>
            </div>
            <aside className="flex flex-col gap-4">
              <div className="nd-card flex flex-col items-center gap-1 p-6 text-center"><span className="text-[13px] text-[var(--nd-muted)]">{tr(["Prochaine prière", "الصلاة القادمة", "Next prayer"], locale)}</span><span className="text-[26px] font-extrabold text-[var(--nd-brand)]">{tr(PRAYERS[np.key], locale)} · <span dir="ltr">{np.time}</span></span><span className="font-mono text-[20px]" dir="ltr" aria-live="off">{formatCountdown(np.target.getTime() - now.getTime())}</span></div>
              <PrayerReminders locale={locale} />
              {d.mosques.length > 0 && <div className="nd-card p-5"><h2 className="mb-2 text-[17px] font-bold">{tr(["Mosquées", "المساجد", "Mosques"], locale)}</h2><ul className="divide-y divide-[var(--nd-line-soft)]">{d.mosques.map(m => <li key={m.id} className="flex items-center justify-between gap-2 py-2.5"><span><bdi className="block font-semibold">{L(m.name, locale)}</bdi><bdi className="text-[12.5px] text-[var(--nd-muted)]">{L(m.address, locale)}</bdi></span><a href={maps(m.lat, m.lng)} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--outline !h-8 !px-3 !text-[13px]"><Navigation size={14} aria-hidden />{tr(["Y aller", "الاتجاه", "Go"], locale)}</a></li>)}</ul></div>}
            </aside>
          </div>
        );
      }}
    </Page>
  );
}

/* ------------------------------ Numéros utiles ------------------------------ */
export const CAT: Record<PublicServiceItem["category"], T3> = { emergency: ["Urgences", "الطوارئ", "Emergencies"], health: ["Santé", "الصحة", "Health"], administration: ["Services publics", "خدمات عمومية", "Public services"], utilities: ["Eau et électricité", "ماء وكهرباء", "Water and power"], postal: ["Poste", "البريد", "Post"], transport: ["Transport", "النقل", "Transport"] };
export function NdUsefulNumbers() {
  const q = trpc.catalog.publicServices.useQuery();
  return (
    <Page here={["Numéros utiles", "أرقام مفيدة", "Useful numbers"]} title={["Numéros utiles", "أرقام مفيدة", "Useful numbers"]}>
      {locale => {
        const items = (q.data ?? []) as PublicServiceItem[];
        return (
          <>
            <section className="flex flex-col gap-3 rounded-xl border border-[#fecdca] bg-[#fef3f2] p-4"><h2 className="flex items-center gap-2 font-bold text-[var(--nd-danger)]"><AlertTriangle size={18} aria-hidden />{tr(["Urgence ?", "حالة طارئة؟", "Emergency?"], locale)}</h2><div className="flex flex-wrap gap-2">{([["197", ["Police", "الشرطة", "Police"]], ["198", ["Protection civile", "الحماية المدنية", "Civil protection"]], ["190", ["SAMU", "الإسعاف", "Ambulance"]]] as [string, T3][]).map(([n, l]) => <a key={n} href={`tel:${n}`} className="nd-btn nd-btn--m nd-btn--outline !border-[var(--nd-danger)] !text-[var(--nd-danger)]"><Phone size={15} aria-hidden /><span dir="ltr">{n}</span> · {tr(l, locale)}</a>)}</div></section>
            {q.isLoading ? <Skeleton /> : (Object.keys(CAT) as PublicServiceItem["category"][]).map(c => { const list = items.filter(i => i.category === c && i.phone); return list.length > 0 && <section key={c}><h2 className="mb-2 text-[19px] font-bold text-[var(--nd-brand)]">{tr(CAT[c], locale)}</h2><ul className="nd-card divide-y divide-[var(--nd-line-soft)]">{list.map(i => <li key={i.id} className="flex items-center justify-between gap-3 p-4"><span className="min-w-0"><bdi className="block font-semibold">{L(i.name, locale)}</bdi><span className="text-[13px] text-[var(--nd-muted)]" dir="ltr">{i.phone}</span></span><a href={`tel:${i.phone}`} className="nd-btn nd-btn--m nd-btn--outline !h-9 shrink-0"><Phone size={15} aria-hidden />{tr(["Appeler", "اتصل", "Call"], locale)}</a></li>)}</ul></section>; })}
            <Source>{tr(["Numéros vérifiés auprès des services concernés. Signalez une erreur via la page Contact.", "أرقام تم التحقق منها لدى المصالح المعنية. أبلغ عن خطأ عبر صفحة الاتصال.", "Numbers checked with the services. Report errors through the Contact page."], locale)}</Source>
          </>
        );
      }}
    </Page>
  );
}

/* ------------------------- Pharmacies de garde (05.04) ------------------------- */
export function NdPharmacies() {
  const q = trpc.catalog.pharmacies.useQuery();
  const [type, setType] = useState<"all" | "garde" | "nuit" | "jour">("all");
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <Page here={["Pharmacies de garde", "صيدليات الاستمرار", "On-duty pharmacies"]} title={["Pharmacies de garde", "صيدليات الاستمرار", "On-duty pharmacies"]}>
      {locale => {
        const items = (q.data?.items ?? []).filter(p => type === "all" || p.type === type);
        const focus = items.find(p => p.id === selected) ?? items[0];
        const TYPES: ["all" | "garde" | "nuit" | "jour", T3][] = [["all", ["Toutes", "الكل", "All"]], ["garde", ["De garde", "مناوبة", "On duty"]], ["nuit", ["La nuit", "الليلة", "Tonight"]], ["jour", ["Le jour", "النهار", "Daytime"]]];
        return (
          <>
            <CityNotice kind="pharmacyGuards" locale={locale} />
            <div role="group" aria-label={tr(["Type", "النوع", "Type"], locale)} className="flex flex-wrap gap-2">{TYPES.map(([k, l]) => <button key={k} type="button" aria-pressed={type === k} onClick={() => setType(k)} className={`h-9 rounded-full border px-4 text-[14px] font-semibold ${type === k ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white"}`}>{tr(l, locale)}</button>)}</div>
            {q.data && <Source>{tr(["Source", "المصدر", "Source"], locale)} : <a href={q.data.medTnUrl} target="_blank" rel="noreferrer" className="nd-link">med.tn</a> · {tr(["mise à jour", "آخر تحديث", "updated"], locale)} {formatDate(q.data.updatedAt, locale)}</Source>}
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_420px]">
              <div className="flex flex-col gap-3">
                {q.isLoading ? <Skeleton /> : items.length ? items.map(p => <article key={p.id} className={`nd-card flex flex-wrap items-center justify-between gap-3 p-4 ${focus?.id === p.id ? "!border-[var(--nd-brand)]" : ""}`}><button type="button" onClick={() => setSelected(p.id)} className="flex min-w-0 items-start gap-3 text-start"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]">{p.type === "nuit" ? <Moon size={18} aria-hidden /> : <Pill size={18} aria-hidden />}</span><span className="min-w-0"><bdi className="block font-bold">{locale === "ar" ? p.nameAr : p.nameFr}</bdi><bdi className="block text-[13px] text-[var(--nd-muted)]">{locale === "ar" ? p.addressAr : p.addressFr}</bdi><bdi className="block text-[13px] font-semibold text-[var(--nd-brand)]">{locale === "ar" ? p.hoursAr : p.hoursFr}</bdi></span></button><span className="flex gap-2"><a href={`tel:${p.phone}`} className="nd-btn nd-btn--m nd-btn--outline !h-9"><Phone size={15} aria-hidden />{tr(["Appeler", "اتصل", "Call"], locale)}</a><a href={maps(p.lat, p.lng)} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m !h-9 !border-[var(--nd-line)] !bg-white !text-[var(--nd-ink)]"><Navigation size={15} aria-hidden />{tr(["Itinéraire", "الاتجاه", "Directions"], locale)}</a></span></article>) : <EmptyState text={tr(["Aucune pharmacie pour ce filtre.", "لا توجد صيدلية لهذا الاختيار.", "No pharmacy for this filter."], locale)} locale={locale} />}
                <p className="flex items-center gap-2 rounded-lg bg-[var(--nd-brand-soft)] px-3 py-2.5 text-[13px] text-[var(--nd-brand-dark)]"><Info size={15} aria-hidden />{tr(["Les gardes peuvent changer : appelez la pharmacie avant de vous déplacer.", "قد تتغيّر المناوبات، يُنصح بالاتصال بالصيدلية قبل التنقّل.", "Duty rosters can change: call the pharmacy before going."], locale)}</p>
              </div>
              {focus && <a href={maps(focus.lat, focus.lng)} target="_blank" rel="noreferrer" className="relative grid h-80 place-items-center overflow-hidden rounded-xl border border-[var(--nd-line)] bg-[#dfe7ea] bg-[linear-gradient(#ffffff80_1px,transparent_1px),linear-gradient(90deg,#ffffff80_1px,transparent_1px)] bg-[size:48px_48px] lg:sticky lg:top-4 lg:h-[440px]"><span className="flex flex-col items-center gap-2 px-4 text-center"><span className="grid size-11 place-items-center rounded-full bg-[var(--nd-brand)] text-white"><Pill size={20} aria-hidden /></span><span className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold"><bdi>{locale === "ar" ? focus.nameAr : focus.nameFr}</bdi> · {tr(["Ouvrir la carte", "افتح الخريطة", "Open map"], locale)}</span></span></a>}
            </div>
          </>
        );
      }}
    </Page>
  );
}

/* ------------------------------ Actualité locale ------------------------------ */
export function NdNews() {
  const q = trpc.catalog.news.useQuery();
  const [search, setSearch] = useState(""); const [category, setCategory] = useState(""); const [sent, setSent] = useState(false);
  const submit = trpc.catalog.submitNews.useMutation({ onSuccess: () => setSent(true) });
  return (
    <Page here={["Actualité locale", "أخبار محلية", "Local news"]} title={["Actualité locale", "أخبار محلية", "Local news"]} intro={["Informations de Ras Jebel avec leur source. Les propositions sont publiées après vérification.", "أخبار رأس الجبل مع مصدرها. تُنشر المقترحات بعد التحقق.", "Ras Jebel news with their source. Proposals are published after review."]}>
      {locale => {
        const all = q.data?.items ?? [];
        const cats = Array.from(new Set(all.map(i => i.category).filter((c): c is string => Boolean(c))));
        const items = all.filter(i => (!category || i.category === category) && (!search || `${L(i.title, locale)} ${L(i.summary, locale)} ${i.sourceName}`.toLowerCase().includes(search.toLowerCase())));
        const onSubmit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); const url = String(f.get("sourceUrl")); submit.mutate({ sourceName: String(f.get("sourceName")), sourceUrl: url, network: "Web", title: String(f.get("title")), summary: String(f.get("summary")), category: String(f.get("category") || ""), location: "", submitterName: String(f.get("submitterName") || ""), submitterContact: String(f.get("submitterContact") || ""), mediaType: "none", mediaUrl: "", originalPostUrl: url }); };
        const input = (name: string, label: T3, props: Record<string, unknown> = {}) => <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(label, locale)}</span><input name={name} className="nd-input !h-11" {...props} /></label>;
        return (
          <>
            <div className="flex flex-wrap items-center gap-3"><SearchBox value={search} onSearch={setSearch} placeholder={tr(["Rechercher une actualité", "ابحث عن خبر", "Search news"], locale)} locale={locale} />{cats.length > 0 && <div className="flex flex-wrap gap-2">{["", ...cats].map(c => <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={`h-9 rounded-full border px-4 text-[14px] font-semibold ${category === c ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white"}`}>{c || tr(["Toutes", "الكل", "All"], locale)}</button>)}</div>}</div>
            {q.isLoading ? <div className="grid gap-4 md:grid-cols-2">{[1, 2].map(i => <Skeleton key={i} h="h-44" />)}</div> : items.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map(i => <NewsCard key={i.id} item={i} locale={locale} full />)}</div> : <EmptyState text={tr(["Aucune actualité trouvée.", "لم يتم العثور على أخبار.", "No news found."], locale)} locale={locale} />}
            <section className="nd-card mt-4 p-6"><h2 className="text-[20px] font-bold">{tr(["Proposer une actu", "اقترح خبرًا", "Suggest a story"], locale)}</h2>
              {sent ? <p role="status" className="mt-3 rounded-lg bg-[#ecfdf3] p-4 text-[#067647]">{tr(["Merci ! Votre proposition attend la validation d'un modérateur.", "شكرًا! اقتراحك في انتظار مراجعة المشرف.", "Thanks! Your suggestion is awaiting moderation."], locale)}</p> : (
                <form onSubmit={onSubmit} className="mt-4 grid gap-3 md:grid-cols-2">
                  {input("title", ["Titre", "العنوان", "Title"], { required: true, minLength: 5 })}
                  {input("sourceName", ["Nom de la source", "اسم المصدر", "Source name"], { required: true, minLength: 2 })}
                  {input("sourceUrl", ["Lien de la source", "رابط المصدر", "Source link"], { required: true, type: "url", dir: "ltr" })}
                  {input("category", ["Catégorie (facultatif)", "الصنف (اختياري)", "Category (optional)"])}
                  {input("submitterName", ["Votre nom (facultatif)", "اسمك (اختياري)", "Your name (optional)"])}
                  {input("submitterContact", ["Contact (facultatif)", "وسيلة الاتصال (اختياري)", "Contact (optional)"])}
                  <label className="flex flex-col gap-1.5 md:col-span-2"><span className="nd-label">{tr(["Résumé avec vos mots", "ملخّص بكلماتك", "Summary in your own words"], locale)}</span><textarea name="summary" required minLength={20} rows={4} className="nd-input !h-auto py-2" /></label>
                  {submit.error && <p role="alert" className="text-[14px] text-[var(--nd-danger)] md:col-span-2">{submit.error.message}</p>}
                  <button disabled={submit.isPending} className="nd-btn md:col-span-2 md:justify-self-start">{submit.isPending ? "…" : tr(["Envoyer pour validation", "أرسل للمراجعة", "Send for review"], locale)}</button>
                </form>
              )}
            </section>
          </>
        );
      }}
    </Page>
  );
}
