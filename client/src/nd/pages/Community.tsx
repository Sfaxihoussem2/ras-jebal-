import { ReactNode, useState } from "react";
import { Link, useSearch } from "wouter";
import { Cog, Droplets, ExternalLink, Hammer, LayoutGrid, Mail, MapPin, Navigation, PaintRoller, Phone, Search, Thermometer, Wrench, Zap, type LucideIcon } from "lucide-react";
import type { CommunityOrgItem, InfluencerPageItem } from "@shared/rasJebelTypes";
import type { Locale } from "@/lib/i18n";
import { providers, tradeFilters, type TradeGroup } from "@/lib/providers";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Icon, NdShell } from "../Layout";
import { Breadcrumb, EmptyState, Skeleton } from "../listing";

/* Artisans et services (maquette 05.03), associations proches et pages locales. */

const HOME: T3 = ["Accueil", "الرئيسية", "Home"];
const tel = (phone: string) => `tel:${phone.replace(/\s+/g, "")}`;
const matches = (text: string, needle: string) => text.toLowerCase().includes(needle.trim().toLowerCase());

/* ------------------------------ Artisans et services ------------------------------ */
const TRADE_ICONS: Record<TradeGroup, LucideIcon> = { all: LayoutGrid, electricity: Zap, plumbing: Droplets, construction: Hammer, paint: PaintRoller, hvac: Thermometer, tech: Cog, other: Wrench };

export function NdProviders() {
  const asked = new URLSearchParams(useSearch()).get("metier");
  const group = tradeFilters.find(t => t.id === asked)?.id ?? "all";
  const [q, setQ] = useState("");
  const inGroup = providers.filter(p => group === "all" || p.group === group);
  const items = q.trim() ? inGroup.filter(p => matches([...Object.values(p.name), ...Object.values(p.category), ...p.phones, ...p.phones.map(x => x.replace(/\s/g, ""))].join(" "), q)) : inGroup;
  return (
    <NdShell>
      {({ locale }) => (
        <div className="nd-container flex flex-col gap-8 pb-14 pt-5">
          <div className="flex flex-col gap-4">
            <Breadcrumb items={[["/", tr(HOME, locale)], [null, tr(["Artisans et services", "الحرفيون والصيانة", "Trades and services"], locale)]]} locale={locale} />
            <section className="rounded-2xl bg-[var(--nd-brand-soft)] p-6 sm:p-10">
              <p className="text-[14px] font-semibold text-[var(--nd-brand)]">{tr(["Des services près de chez vous", "خدمات قريبة منك", "Services near you"], locale)}</p>
              <h1 className="my-1 text-[32px] font-extrabold leading-tight sm:text-[44px]">{tr(["Artisans et services", "الحرفيون والصيانة", "Trades and services"], locale)}</h1>
              <p className="mb-5 text-[16px] text-[var(--nd-ink-2)]">{tr(["Plombiers, électriciens, maçons et techniciens de Ras Jebel : appelez-les directement.", "سبّاكون وكهربائيون وبنّاؤون وفنيون في رأس الجبل: اتصل بهم مباشرة.", "Plumbers, electricians, builders and technicians in Ras Jebel: call them directly."], locale)}</p>
              <label className="flex h-12 max-w-xl items-center gap-3 rounded-xl border-[1.5px] border-[var(--nd-field)] bg-white px-4 focus-within:border-[var(--nd-brand)]"><Search size={18} className="text-[var(--nd-muted)]" aria-hidden /><input type="search" value={q} onChange={e => setQ(e.target.value)} aria-label={tr(["Rechercher un artisan", "ابحث عن حرفي", "Search a trade"], locale)} placeholder={tr(["Nom, métier ou numéro", "الاسم أو المهنة أو الرقم", "Name, trade or number"], locale)} className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" /></label>
            </section>
          </div>
          <section><h2 className="mb-4 text-[24px] font-bold">{tr(["Choisissez un métier", "اختر المهنة", "Choose a trade"], locale)}</h2>
            <nav aria-label={tr(["Métiers", "المهن", "Trades"], locale)} className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">{tradeFilters.map(t => { const I = TRADE_ICONS[t.id]; const on = group === t.id; return <Link key={t.id} href={t.id === "all" ? "/prestataires" : `/prestataires?metier=${t.id}`} aria-current={on ? "page" : undefined} className={`nd-card flex flex-col items-center gap-2 p-4 text-center hover:border-[var(--nd-brand)] ${on ? "!border-[var(--nd-brand)] ring-1 ring-[var(--nd-brand)]" : ""}`}><span className={`grid size-11 place-items-center rounded-full ${on ? "bg-[var(--nd-brand)] text-white" : "bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"}`}><I size={20} aria-hidden /></span><span className="text-[14px] font-semibold">{t.label[locale]}</span></Link>; })}</nav>
          </section>
          <section><h2 className="mb-4 text-[24px] font-bold">{tr(["Professionnels à Ras Jebel", "حرفيون في رأس الجبل", "Professionals in Ras Jebel"], locale)} <span className="text-[15px] font-normal text-[var(--nd-muted)]">({items.length})</span></h2>
            {items.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map(p => (
              <article key={`${p.name.en}-${p.phones[0]}`} className="nd-card flex flex-col gap-3 p-4">
                <div className="flex items-center gap-3"><span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--nd-brand-soft)] text-[18px] font-extrabold text-[var(--nd-brand)]">{Array.from(p.name[locale])[0]}</span><div className="min-w-0"><h3 className="text-[16px] font-bold leading-snug"><bdi>{p.name[locale]}</bdi></h3><p className="text-[13px] text-[var(--nd-muted)]">{p.category[locale]}</p></div></div>
                <div className="mt-auto flex flex-wrap gap-2">{p.phones.map(x => <a key={x} href={tel(x)} aria-label={`${tr(["Appeler", "اتصل بـ", "Call"], locale)} ${p.name[locale]}, ${x}`} className="nd-btn nd-btn--m nd-btn--outline !h-9 flex-1 !px-3 !text-[14px]"><Phone size={14} aria-hidden /><span dir="ltr">{x}</span></a>)}</div>
              </article>))}</div>
              : <EmptyState text={tr(["Aucun professionnel ne correspond.", "لا يوجد حرفي مطابق.", "No matching professional."], locale)} locale={locale} />}
          </section>
          <aside className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[var(--nd-brand-soft)] p-5"><p className="font-semibold">{tr(["Vous êtes artisan à Ras Jebel ? Ajoutez votre activité gratuitement.", "هل أنت حرفي في رأس الجبل؟ أضف نشاطك مجانًا.", "Are you a tradesperson in Ras Jebel? Add your business for free."], locale)}</p><Link href="/pro/inscription" className="nd-btn nd-btn--m">{tr(["Ajouter mon activité", "أضف نشاطك", "Add my business"], locale)}</Link></aside>
        </div>
      )}
    </NdShell>
  );
}

/* ------------------------------ Associations et pages locales ------------------------------ */
function Directory<T extends { id: string }>({ title, intro, query, text, card }: { title: T3; intro: T3; query: { data?: T[]; isLoading: boolean; isError: boolean }; text: (item: T) => string; card: (item: T, locale: Locale) => ReactNode }) {
  const [q, setQ] = useState("");
  const items = (query.data ?? []).filter(i => !q.trim() || matches(text(i), q));
  return (
    <NdShell>
      {({ locale }) => (
        <div className="nd-container flex flex-col gap-5 pb-14 pt-5">
          <Breadcrumb items={[["/", tr(HOME, locale)], [null, tr(title, locale)]]} locale={locale} />
          <div><h1 className="text-[30px] font-extrabold sm:text-[36px]">{tr(title, locale)}</h1><p className="mt-1 text-[15px] text-[var(--nd-muted)]">{tr(intro, locale)}</p></div>
          <label className="flex h-11 max-w-md items-center gap-2 rounded-xl border-[1.5px] border-[var(--nd-field)] bg-white px-3.5 focus-within:border-[var(--nd-brand)]"><Search size={17} className="text-[var(--nd-muted)]" aria-hidden /><input type="search" value={q} onChange={e => setQ(e.target.value)} aria-label={tr(["Rechercher", "بحث", "Search"], locale)} placeholder={tr(["Rechercher", "بحث", "Search"], locale)} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" /></label>
          {query.isLoading ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map(i => <Skeleton key={i} h="h-56" />)}</div> : items.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{items.map(i => <article key={i.id} className="nd-card flex flex-col gap-3 p-5">{card(i, locale)}</article>)}</div> : <EmptyState text={query.isError ? tr(["Liste indisponible pour le moment.", "القائمة غير متاحة حاليًا.", "List unavailable right now."], locale) : tr(["Aucun résultat.", "لا توجد نتائج.", "No results."], locale)} locale={locale} />}
        </div>
      )}
    </NdShell>
  );
}
const Mark = ({ text }: { text: string }) => <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--nd-brand-soft)] text-[14px] font-extrabold text-[var(--nd-brand)]">{text}</span>;

export function NdNearby() {
  const query = trpc.catalog.nearbyCommunity.useQuery();
  return <Directory<CommunityOrgItem> title={["Associations et médias", "الجمعيات والإعلام", "Associations and media"]} intro={["La vie associative et les médias de Ras Jebel.", "الحياة الجمعياتية ووسائل الإعلام في رأس الجبل.", "Community life and media in Ras Jebel."]} query={query} text={i => [i.name, i.description, i.categoryLabel].flatMap(x => [x.ar, x.fr, x.en]).join(" ")} card={(i, l) => <>
    <div className="flex items-center gap-3"><Mark text={i.logoText} /><div className="min-w-0"><p className="text-[12.5px] font-bold text-[var(--nd-brand)]">{i.categoryLabel[l]}</p><h2 className="text-[17px] font-bold leading-snug"><bdi>{i.name[l]}</bdi></h2></div></div>
    <p className="text-[14px] leading-6 text-[var(--nd-ink-2)]">{i.description[l]}</p>
    <p className="flex items-start gap-2 text-[13.5px] text-[var(--nd-muted)]"><MapPin size={15} className="mt-0.5 shrink-0" aria-hidden /><bdi>{i.address[l]}</bdi></p>
    {i.phoneNote && <p className="text-[12.5px] text-[var(--nd-muted)]">{i.phoneNote[l]}</p>}
    <div className="mt-auto flex flex-wrap gap-2 pt-1">{i.phone && <a href={tel(i.phone)} className="nd-btn nd-btn--m !h-9"><Phone size={15} aria-hidden /><span dir="ltr">{i.phone}</span></a>}<a href={`https://www.google.com/maps/dir/?api=1&destination=${i.lat},${i.lng}`} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--outline !h-9"><Navigation size={15} aria-hidden />{tr(["Y aller", "الاتجاه", "Directions"], l)}</a>{i.email && <a href={`mailto:${i.email}`} aria-label={`E-mail ${i.name[l]}`} className="nd-btn nd-btn--m nd-btn--outline !h-9 !px-3"><Mail size={15} /></a>}{[["Facebook", i.facebookUrl], [tr(["Site", "الموقع", "Website"], l), i.websiteUrl]].map(([label, url]) => url && <a key={label} href={url} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--soft !h-9">{label}<ExternalLink size={14} aria-hidden /></a>)}</div>
  </>} />;
}

export function NdLocalPages() {
  const query = trpc.catalog.influencers.useQuery();
  return <Directory<InfluencerPageItem> title={["Pages et créateurs locaux", "صفحات وصنّاع محتوى محليون", "Local pages and creators"]} intro={["Les pages qui parlent de Ras Jebel, avec leur lien officiel.", "صفحات تتحدث عن رأس الجبل مع روابطها الرسمية.", "Pages about Ras Jebel, with their official link."]} query={query} text={i => [i.name, i.description, i.category].flatMap(x => [x.ar, x.fr, x.en]).concat(i.handle).join(" ")} card={(i, l) => <>
    <div className="flex items-center gap-3"><Mark text={i.avatarText} /><div className="min-w-0"><h2 className="text-[17px] font-bold leading-snug"><bdi>{i.name[l]}</bdi></h2><p className="truncate text-[13px] text-[var(--nd-muted)]"><bdi>{i.handle}</bdi> · {i.network}</p></div></div>
    <p className="text-[12.5px] font-bold text-[var(--nd-brand)]">{i.category[l]}</p>
    <p className="text-[14px] leading-6 text-[var(--nd-ink-2)]">{i.description[l]}</p>
    <a href={i.url} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--outline mt-auto !h-9 self-start">{tr(["Ouvrir la page", "افتح الصفحة", "Open page"], l)}<ExternalLink size={14} aria-hidden /></a>
  </>} />;
}

/* ------------------------------------ 404 ------------------------------------ */
export function NdNotFoundBody() {
  return <NdShell>{({ locale }) => <div className="nd-container flex flex-col items-center gap-4 py-20 text-center"><Icon name="search" /><p className="text-[56px] font-extrabold leading-none text-[var(--nd-brand)]">404</p><h1 className="text-[24px] font-bold">{tr(["Cette page n'existe pas", "هذه الصفحة غير موجودة", "This page does not exist"], locale)}</h1><p className="text-[var(--nd-muted)]">{tr(["Elle a peut-être été déplacée ou supprimée.", "ربما تم نقلها أو حذفها.", "It may have been moved or deleted."], locale)}</p><div className="flex flex-wrap justify-center gap-3"><Link href="/" className="nd-btn">{tr(HOME, locale)}</Link><Link href="/guide" className="nd-btn nd-btn--outline">{tr(["Guide de la ville", "دليل المدينة", "City guide"], locale)}</Link></div></div>}</NdShell>;
}
