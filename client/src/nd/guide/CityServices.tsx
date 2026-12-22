import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { AlertTriangle, Bell, Building2, Bus, Car, Clock, Cloud, CloudLightning, CloudRain, CloudSun, Droplets, ExternalLink, HeartPulse, Info, Landmark, Mail, MapPin, Navigation, Phone, Search, ShieldCheck, Sun, Wind, Zap, type LucideIcon } from "lucide-react";
import type { BusRouteItem, PublicServiceItem } from "@shared/rasJebelTypes";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { EmptyState, InfoRow, Skeleton } from "../listing";
import { CAT, CityNotice, L, Page, Source, isSummerTimetable, maps, toMinutes, tunisMinutes, useNow } from "./Guide";

/* Horaires de bus (maquette 05.10), services publics et météo. */

const pill = (on: boolean) => `h-9 shrink-0 rounded-full border px-4 text-[14px] font-semibold ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white hover:border-[var(--nd-brand)]"}`;
const plus = (time: string, min: number) => { const t = (toMinutes(time) + min) % 1440; return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
const origin = (r: BusRouteItem, l: Locale) => (l === "ar" ? r.originAr : l === "en" ? r.originEn : r.originFr);
const destination = (r: BusRouteItem, l: Locale) => (l === "ar" ? r.destinationAr : l === "en" ? r.destinationEn : r.destinationFr);
const via = (r: BusRouteItem, l: Locale) => (l === "ar" ? r.viaAr : l === "en" ? r.viaEn : r.viaFr);
/** « Bizerte (Gare routière) » → « Bizerte » pour les onglets. */
const short = (s: string) => s.replace(/\s*\(.*\)\s*$/, "");
const wait = (min: number, l: Locale) => { const h = Math.floor(min / 60), m = min % 60; const d = h ? `${h} ${l === "ar" ? "س" : "h"}${m ? ` ${m}` : ""}` : `${m} ${l === "ar" ? "دق" : "min"}`; return tr([`dans ${d}`, `بعد ${d}`, `in ${d}`], l); };

/* ------------------------------ Horaires de bus ------------------------------ */
export function NdBuses() {
  const q = trpc.catalog.buses.useQuery(undefined, { staleTime: 600_000 });
  const now = useNow(30_000); const minutes = tunisMinutes(now);
  const [path, navigate] = useLocation(); const asked = new URLSearchParams(useSearch()).get("ligne");
  const [season, setSeason] = useState<"winter" | "summer">(() => (isSummerTimetable(new Date()) ? "summer" : "winter"));
  const go = (id: string) => navigate(`${path}?ligne=${encodeURIComponent(id)}`, { replace: true });
  const TITLE: T3 = ["Horaires des bus et louages", "أوقات الحافلات واللواجات", "Bus and louage times"];
  return (
    <Page here={["Horaires de bus", "أوقات الحافلات", "Bus times"]} title={TITLE}>
      {locale => {
        const d = q.data;
        if (q.isLoading) return <Skeleton h="h-96" />;
        if (!d?.items.length) return <EmptyState text={tr(["Horaires indisponibles pour le moment.", "المواقيت غير متاحة حاليًا.", "Times unavailable right now."], locale)} locale={locale} />;
        const louage = asked === "louage"; const route = d.items.find(r => r.id === asked) ?? d.items[0];
        const times = season === "summer" ? route.departuresSummer : route.departuresWinter;
        const next = times.findIndex(t => toMinutes(t) >= minutes);
        const tabCls = (on: boolean) => `-mb-px shrink-0 border-b-[3px] px-1 pb-2.5 text-[15px] font-semibold ${on ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)] hover:text-[var(--nd-brand)]"}`;
        return (
          <>
            <CityNotice kind="busNotices" locale={locale} />
            <div role="tablist" aria-label={tr(["Lignes", "الخطوط", "Lines"], locale)} className="flex gap-6 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">
              {d.items.map(r => <button key={r.id} type="button" role="tab" aria-selected={!louage && r.id === route.id} onClick={() => go(r.id)} className={tabCls(!louage && r.id === route.id)}><bdi>{short(destination(r, locale))}</bdi></button>)}
              <button type="button" role="tab" aria-selected={louage} onClick={() => go("louage")} className={tabCls(louage)}>{tr(["Louages", "لواج", "Louages"], locale)}</button>
            </div>
            {louage ? <Louages locale={locale} /> : (
              <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
                <div className="flex min-w-0 flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h2 className="text-[20px] font-bold"><bdi>{origin(route, locale)}</bdi> <span aria-hidden className="inline-block rtl:rotate-180">→</span> <bdi>{destination(route, locale)}</bdi></h2><p className="text-[13px] text-[var(--nd-muted)]">{via(route, locale)}</p></div>
                    <div role="group" aria-label={tr(["Saison", "الموسم", "Season"], locale)} className="flex gap-2">{([["winter", ["Hiver", "الشتاء", "Winter"]], ["summer", ["Été", "الصيف", "Summer"]]] as ["winter" | "summer", T3][]).map(([k, l]) => <button key={k} type="button" aria-pressed={season === k} onClick={() => setSeason(k)} className={pill(season === k)}>{tr(l, locale)}</button>)}</div>
                  </div>
                  <div className="nd-card overflow-hidden"><table className="w-full text-[15px]"><thead className="bg-[var(--nd-line-soft)] text-[13px] text-[var(--nd-muted)]"><tr>{([["Départ", "الانطلاق", "Departure"], ["Arrivée estimée", "الوصول التقديري", "Estimated arrival"], ["Remarque", "ملاحظة", "Note"]] as T3[]).map(h => <th key={h[0]} scope="col" className="p-3 text-start font-semibold">{tr(h, locale)}</th>)}</tr></thead>
                    <tbody>{times.map((t, i) => { const on = i === next; const past = toMinutes(t) < minutes; return <tr key={t} aria-current={on ? "time" : undefined} className={`border-t border-[var(--nd-line-soft)] ${on ? "bg-[var(--nd-brand-soft)] font-bold text-[var(--nd-brand)]" : past ? "text-[var(--nd-muted)]" : ""}`}><td className="p-3"><span dir="ltr">{t}</span></td><td className="p-3"><span dir="ltr">{plus(t, route.durationMin)}</span></td><td className="p-3 text-[13.5px]">{on ? `${tr(["Prochain bus", "الحافلة القادمة", "Next bus"], locale)} · ${wait(toMinutes(t) - minutes, locale)}` : past ? tr(["Parti", "انطلقت", "Departed"], locale) : ""}</td></tr>; })}</tbody></table></div>
                  {next === -1 && times.length > 0 && <p className="rounded-lg bg-[var(--nd-bg)] text-[14px]">{tr(["Plus de départ aujourd'hui. Premier bus demain à", "لا رحلات أخرى اليوم. أول حافلة غدًا على", "No more departures today. First bus tomorrow at"], locale)} <strong dir="ltr">{times[0]}</strong></p>}
                  <p className="flex items-start gap-2 rounded-lg bg-[var(--nd-brand-soft)] px-3 py-2.5 text-[13.5px] text-[var(--nd-brand-dark)]"><Info size={16} className="mt-0.5 shrink-0" aria-hidden />{tr(["Horaires indicatifs, qui peuvent changer le dimanche et les jours fériés. Vérifiez auprès de la société avant de partir.", "أوقات استرشادية قد تتغيّر أيام الأحد والأعياد. تأكّد لدى الشركة قبل التنقّل.", "Indicative times that may change on Sundays and holidays. Check with the company before leaving."], locale)}</p>
                  {route.stops.length > 0 && <section><h2 className="mb-3 text-[19px] font-bold">{tr(["Arrêts", "المحطات", "Stops"], locale)}</h2><ol className="nd-card divide-y divide-[var(--nd-line-soft)]">{route.stops.map((s, i) => <li key={s.id} className="flex items-center gap-3 p-3.5"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--nd-brand)] text-[12px] font-bold text-white">{i + 1}</span><span className="min-w-0 flex-1"><bdi className="block font-semibold">{L(s.name, locale)}</bdi><span className="block text-[12.5px] text-[var(--nd-muted)]"><bdi>{L(s.address, locale)}</bdi>{s.offsetMin > 0 && <> · <span dir="ltr">+{s.offsetMin} min</span></>}</span></span><a href={maps(s.lat, s.lng)} target="_blank" rel="noreferrer" aria-label={`${tr(["Itinéraire vers", "الاتجاه إلى", "Directions to"], locale)} ${L(s.name, locale)}`} className="nd-btn nd-btn--m nd-btn--outline !h-9 !px-3 shrink-0"><Navigation size={15} aria-hidden /></a></li>)}</ol></section>}
                </div>
                <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
                  <section className="nd-card p-5"><h2 className="mb-1 text-[18px] font-bold">{tr(["Infos sur la ligne", "معلومات الخط", "Line information"], locale)}</h2>
                    <InfoRow icon="tag" label={tr(["Ligne", "الخط", "Line"], locale)} value={<><span dir="ltr">{route.lineCode}</span> · {route.operator}</>} />
                    {route.stops[0] && <InfoRow icon="pin-brand" label={tr(["Point de départ", "نقطة الانطلاق", "Departure point"], locale)} value={<bdi>{L(route.stops[0].name, locale)}</bdi>} />}
                    <InfoRow icon="clock-brand" label={tr(["Durée du trajet", "مدة الرحلة", "Journey time"], locale)} value={tr([`Environ ${route.durationMin} minutes`, `حوالي ${route.durationMin} دقيقة`, `About ${route.durationMin} minutes`], locale)} />
                    <div className="mt-2 rounded-lg bg-[var(--nd-line-soft)] p-3 text-[13px]"><p className="font-bold">{tr(["Pour le retour", "رحلة العودة", "Return trip"], locale)}</p><p className="mt-1 text-[var(--nd-ink-2)]">{L(route.returnNote, locale)}</p></div>
                  </section>
                  <section className="nd-card flex flex-col gap-3 p-5"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><Bus size={18} aria-hidden /></span><div><h2 className="font-bold">{locale === "ar" ? d.agency.nameAr : locale === "en" ? d.agency.nameEn : d.agency.nameFr}</h2><p className="text-[13px] text-[var(--nd-muted)]">{locale === "ar" ? d.agency.addressAr : locale === "en" ? d.agency.addressEn : d.agency.addressFr}</p></div></div><div className="flex gap-2"><a href={`tel:${d.agency.phone.replace(/\s+/g, "")}`} className="nd-btn nd-btn--m flex-1"><Phone size={15} aria-hidden />{tr(["Appeler", "اتصل", "Call"], locale)}</a><a href={maps(d.agency.lat, d.agency.lng)} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--outline flex-1"><Navigation size={15} aria-hidden />{tr(["Y aller", "الاتجاه", "Directions"], locale)}</a></div></section>
                  <Source><span>{tr(["Sources", "المصادر", "Sources"], locale)} : <a href={d.srtbUrl} target="_blank" rel="noreferrer" className="nd-link">SRTB</a> · <a href={d.bizerteConnectUrl} target="_blank" rel="noreferrer" className="nd-link">BizerteConnect</a>. {tr(["Pas de suivi GPS en direct.", "لا يوجد تتبع مباشر.", "No live GPS tracking."], locale)}</span></Source>
                </aside>
              </div>
            )}
          </>
        );
      }}
    </Page>
  );
}

function Louages({ locale }: { locale: Locale }) {
  const links: [string, LucideIcon, T3, T3][] = [
    ["/transport/louages", Car, ["Louages en direct", "اللواج مباشر", "Live louages"], ["Les départs annoncés par les chauffeurs.", "الرحلات التي يعلنها السائقون.", "Departures announced by drivers."]],
    ["/transport/alertes", Bell, ["Alertes louage", "تنبيهات اللواج", "Louage alerts"], ["Soyez prévenu quand un louage part pour votre ville.", "تنبيه عند انطلاق لواج نحو مدينتك.", "Be told when a louage leaves for your town."]],
    ["/transport/taxi", Navigation, ["Commander un taxi", "اطلب تاكسي", "Order a taxi"], ["Pour un trajet en ville ou autour.", "لرحلة داخل المدينة أو حولها.", "For a trip in or around town."]],
  ];
  return <><p className="text-[15px] text-[var(--nd-muted)]">{tr(["Les louages n'ont pas d'horaire fixe : ils partent quand ils sont pleins.", "لا توجد مواقيت ثابتة للواج: ينطلق عندما يمتلئ.", "Louages have no fixed timetable: they leave when full."], locale)}</p><div className="grid gap-4 md:grid-cols-3">{links.map(([href, I, title, text]) => <Link key={href} href={href} className="nd-card flex flex-col gap-2 p-5 hover:border-[var(--nd-brand)]"><span className="grid size-11 place-items-center rounded-full bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><I size={20} aria-hidden /></span><span className="text-[17px] font-bold">{tr(title, locale)}</span><span className="text-[14px] text-[var(--nd-muted)]">{tr(text, locale)}</span></Link>)}</div></>;
}

/* ------------------------------ Services publics ------------------------------ */
const ICONS: Record<PublicServiceItem["category"], LucideIcon> = { administration: Landmark, health: HeartPulse, utilities: Zap, postal: Mail, transport: Bus, emergency: AlertTriangle };

export function NdPublicServices() {
  const q = trpc.catalog.publicServices.useQuery();
  const [cat, setCat] = useState<PublicServiceItem["category"] | null>(null); const [text, setText] = useState("");
  return (
    <Page here={["Services publics", "الخدمات العمومية", "Public services"]} title={["Services publics à Ras Jebel", "الخدمات العمومية في رأس الجبل", "Public services in Ras Jebel"]} intro={["Adresses, téléphones et horaires de la municipalité, de l'hôpital, de la poste, de la STEG et de la SONEDE.", "عناوين وهواتف وأوقات عمل البلدية والمستشفى والبريد والستاغ والصوناد.", "Addresses, phones and hours of the town hall, hospital, post office, STEG and SONEDE."]}>
      {locale => {
        const all = (q.data ?? []) as PublicServiceItem[]; const needle = text.trim().toLowerCase();
        const items = all.filter(i => (!cat || i.category === cat) && (!needle || [i.name, i.description, i.address].flatMap(x => [x.ar, x.fr, x.en]).concat(i.phone ?? "").join(" ").toLowerCase().includes(needle)));
        const cats = (Object.keys(CAT) as PublicServiceItem["category"][]).filter(c => all.some(i => i.category === c));
        return (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex h-11 w-full items-center gap-2 rounded-xl border-[1.5px] border-[var(--nd-field)] bg-white px-3.5 focus-within:border-[var(--nd-brand)] sm:w-80"><Search size={17} className="text-[var(--nd-muted)]" aria-hidden /><input type="search" value={text} onChange={e => setText(e.target.value)} aria-label={tr(["Rechercher un service", "ابحث عن خدمة", "Search a service"], locale)} placeholder={tr(["Rechercher un service ou un numéro", "ابحث عن خدمة أو رقم", "Search a service or number"], locale)} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" /></label>
              <div role="group" aria-label={tr(["Catégorie", "الفئة", "Category"], locale)} className="flex flex-wrap gap-2"><button type="button" aria-pressed={!cat} onClick={() => setCat(null)} className={pill(!cat)}>{tr(["Tous", "الكل", "All"], locale)}</button>{cats.map(c => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(cat === c ? null : c)} className={pill(cat === c)}>{tr(CAT[c], locale)}</button>)}</div>
            </div>
            {q.isLoading ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map(i => <Skeleton key={i} h="h-64" />)}</div>
              : !items.length ? <EmptyState text={q.isError ? tr(["Services indisponibles pour le moment.", "الخدمات غير متاحة حاليًا.", "Services unavailable right now."], locale) : tr(["Aucun service trouvé.", "لم يتم العثور على خدمة.", "No service found."], locale)} locale={locale} />
              : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{items.map(i => { const I = ICONS[i.category] ?? Building2; return (
                <article key={i.id} className="nd-card flex flex-col gap-3 p-5">
                  <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><I size={20} aria-hidden /></span><div className="min-w-0"><p className="flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--nd-muted)]">{tr(CAT[i.category], locale)}{i.verified && <span className="flex items-center gap-1 font-semibold text-[#067647]"><ShieldCheck size={13} aria-hidden />{tr(["Vérifié", "موثّق", "Verified"], locale)}</span>}</p><h2 className="text-[17px] font-bold leading-snug"><bdi>{L(i.name, locale)}</bdi></h2></div></div>
                  <p className="text-[14px] leading-6 text-[var(--nd-ink-2)]">{L(i.description, locale)}</p>
                  <ul className="flex flex-col gap-1.5 text-[13.5px] text-[var(--nd-muted)]"><li className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0" aria-hidden /><bdi>{L(i.address, locale)}</bdi></li><li className="flex items-start gap-2"><Clock size={15} className="mt-0.5 shrink-0" aria-hidden /><bdi>{L(i.hours, locale)}</bdi></li>{[i.phone, i.phoneAlt].filter((p): p is string => Boolean(p)).map(p => <li key={p} className="flex items-center gap-2"><Phone size={15} className="shrink-0" aria-hidden /><a href={`tel:${p.replace(/\s+/g, "")}`} dir="ltr" className="hover:underline">{p}</a></li>)}</ul>
                  <div className="mt-auto flex flex-wrap gap-2 pt-1">{i.phone && <a href={`tel:${i.phone.replace(/\s+/g, "")}`} className="nd-btn nd-btn--m !h-9 flex-1"><Phone size={15} aria-hidden />{tr(["Appeler", "اتصل", "Call"], locale)}</a>}{i.category !== "emergency" && <a href={maps(i.lat, i.lng)} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--outline !h-9 flex-1"><Navigation size={15} aria-hidden />{tr(["Y aller", "الاتجاه", "Directions"], locale)}</a>}{i.website && <a href={i.website} target="_blank" rel="noreferrer" aria-label={`${tr(["Site officiel :", "الموقع الرسمي:", "Official site:"], locale)} ${L(i.name, locale)}`} className="nd-btn nd-btn--m !h-9 !border-[var(--nd-line)] !bg-white !px-3 !text-[var(--nd-ink)]"><ExternalLink size={15} aria-hidden /></a>}</div>
                </article>); })}</div>}
            <Source><span>{tr(["Un numéro a changé ? Dites-le nous via la page", "تغيّر رقم؟ أعلمنا عبر صفحة", "Has a number changed? Tell us through the"], locale)} <Link href="/contact" className="nd-link">{tr(["Contact", "الاتصال", "Contact page"], locale)}</Link>. {tr(["Urgence :", "طوارئ:", "Emergency:"], locale)} <Link href="/numeros-utiles" className="nd-link">{tr(["numéros utiles", "أرقام مفيدة", "useful numbers"], locale)}</Link></span></Source>
          </>
        );
      }}
    </Page>
  );
}

/* ---------------------------------- Météo ---------------------------------- */
/** Codes météo WMO (Open-Meteo) → icône et libellé. */
const sky = (code: number): [LucideIcon, T3] => code >= 95 ? [CloudLightning, ["Orages", "عواصف رعدية", "Storms"]] : code >= 51 ? [CloudRain, ["Pluie", "أمطار", "Rain"]] : code >= 45 ? [Cloud, ["Brouillard", "ضباب", "Fog"]] : code === 3 ? [Cloud, ["Couvert", "غائم", "Overcast"]] : code >= 1 ? [CloudSun, ["Éclaircies", "غائم جزئيًا", "Partly cloudy"]] : [Sun, ["Ensoleillé", "مشمس", "Sunny"]];

export function NdWeather() {
  const q = trpc.catalog.weather.useQuery(undefined, { staleTime: 1_800_000 });
  return (
    <Page here={["Météo", "الطقس", "Weather"]} title={["Météo à Ras Jebel", "الطقس في رأس الجبل", "Weather in Ras Jebel"]}>
      {locale => {
        const w = q.data; if (q.isLoading) return <Skeleton />;
        if (!w) return <EmptyState text={tr(["Météo indisponible pour le moment.", "الطقس غير متاح حاليًا.", "Weather unavailable right now."], locale)} locale={locale} />;
        const Now = { sun: Sun, "cloud-sun": CloudSun, cloud: Cloud, rain: CloudRain, storm: CloudLightning }[w.icon];
        return (
          <>
            <section className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl bg-[#123f4a] p-6 text-white sm:p-8"><Now size={56} aria-hidden /><div><p className="text-[44px] font-extrabold leading-none"><span dir="ltr">{Math.round(w.temperature)}°</span></p><p className="mt-1 text-white/85">{locale === "ar" ? w.conditionAr : locale === "en" ? w.conditionEn : w.conditionFr}</p></div><ul className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] sm:ms-auto"><li className="flex items-center gap-2"><Wind size={18} aria-hidden />{tr(["Vent", "الرياح", "Wind"], locale)} <span dir="ltr">{Math.round(w.windSpeed)} km/h</span></li><li className="flex items-center gap-2"><Droplets size={18} aria-hidden />{tr(["Humidité", "الرطوبة", "Humidity"], locale)} <span dir="ltr">{w.humidity}%</span></li></ul></section>
            {w.forecast.length > 0 && <section><h2 className="mb-3 text-[20px] font-bold">{tr(["Prochains jours", "الأيام القادمة", "Coming days"], locale)}</h2><ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{w.forecast.map(f => { const [I, label] = sky(f.code); return <li key={f.date} className="nd-card flex flex-col items-center gap-2 p-4 text-center"><span className="text-[13.5px] text-[var(--nd-muted)]">{formatDate(`${f.date.slice(0, 10)}T12:00:00`, locale)}</span><I size={28} className="text-[var(--nd-brand)]" aria-hidden /><span className="text-[13.5px]">{tr(label, locale)}</span><span dir="ltr" className="font-bold">{Math.round(f.maxTemp)}° <span className="font-normal text-[var(--nd-muted)]">{Math.round(f.minTemp)}°</span></span></li>; })}</ul></section>}
          </>
        );
      }}
    </Page>
  );
}
