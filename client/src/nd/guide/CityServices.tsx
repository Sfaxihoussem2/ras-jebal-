import { useState } from "react";
import { Link,  } from "wouter";
import { AlertTriangle, Bell, Building2, Bus, Car, Clock, Cloud, CloudLightning, CloudRain, CloudSun, Droplets, ExternalLink, HeartPulse, Landmark, Mail, MapPin, Navigation, Phone, Search, ShieldCheck, Sun, Wind, Zap, type LucideIcon } from "lucide-react";
import type { PublicServiceItem } from "@shared/rasJebelTypes";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { EmptyState, Skeleton } from "../listing";
import { CAT, L, Page, Source, maps,  } from "./Guide";

/* Horaires de bus (maquette 05.10), services publics et météo. */

const pill = (on: boolean) => `h-9 shrink-0 rounded-full border px-4 text-[14px] font-semibold ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white hover:border-[var(--nd-brand)]"}`;


export function Louages({ locale }: { locale: Locale }) {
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
