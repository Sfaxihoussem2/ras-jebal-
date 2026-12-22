import { FormEvent, ReactNode, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { Icon } from "./Layout";

/* Pièces des pages de liste et des fiches (maquette 04 — Master Pages). */

export function Breadcrumb({ items, locale }: { items: [string | null, string][]; locale: Locale }) {
  return (
    <nav aria-label={tr(["Fil d'Ariane", "مسار التصفّح", "Breadcrumb"], locale)} className="text-[13px] text-[var(--nd-muted)]">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map(([href, label], i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden className="rtl:rotate-180">›</span>}
            {href ? <Link href={href} className="hover:text-[var(--nd-brand)] hover:underline"><bdi>{label}</bdi></Link> : <span aria-current="page" className="font-semibold text-[var(--nd-ink)]"><bdi>{label}</bdi></span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHead({ crumbs, title, count, intro, locale, children }: { crumbs: [string | null, string][]; title: string; count?: number; intro?: string; locale: Locale; children?: ReactNode }) {
  return (
    <div className="nd-container flex flex-col gap-3 pb-4 pt-5">
      <Breadcrumb items={crumbs} locale={locale} />
      {title && <div className="flex flex-wrap items-baseline gap-3"><h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]"><bdi>{title}</bdi></h1>{count !== undefined && <span className="text-[15px] text-[var(--nd-muted)]">{tr([`${count} résultats`, `${count} نتيجة`, `${count} results`], locale)}</span>}</div>}
      {intro && <p className="text-[15px] text-[var(--nd-muted)]">{intro}</p>}
      {children}
    </div>
  );
}

export function SearchBox({ value, onSearch, placeholder, locale }: { value: string; onSearch: (q: string) => void; placeholder: string; locale: Locale }) {
  return (
    <form role="search" className="flex h-12 w-full items-center gap-3 rounded-xl border-[1.5px] border-[var(--nd-field)] bg-white pe-1.5 ps-4 focus-within:border-[var(--nd-brand)] lg:w-[460px]" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); onSearch(String(new FormData(e.currentTarget).get("q") ?? "").trim()); }}>
      <Icon name="search" />
      <input key={value} name="q" type="search" defaultValue={value} aria-label={placeholder} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[var(--nd-placeholder)]" />
      <button className="nd-btn nd-btn--m !h-9 !px-5">{tr(["Rechercher", "ابحث", "Search"], locale)}</button>
    </form>
  );
}

export function SortSelect<T extends string>({ value, options, onChange, locale }: { value: T; options: [T, T3][]; onChange: (v: T) => void; locale: Locale }) {
  return (
    <label className="flex h-10 items-center gap-2 rounded-lg border border-[var(--nd-line)] bg-white pe-3 ps-3.5 text-[14px]">
      <Icon name="sort" /><span className="text-[var(--nd-muted)]">{tr(["Trier par :", "ترتيب حسب:", "Sort by:"], locale)}</span>
      <select value={value} onChange={e => onChange(e.target.value as T)} className="cursor-pointer bg-transparent font-semibold outline-none">{options.map(([v, l]) => <option key={v} value={v}>{tr(l, locale)}</option>)}</select>
    </label>
  );
}

export type View = "grid" | "list" | "map";
export function ViewToggle({ value, onChange, locale, map }: { value: View; onChange: (v: View) => void; locale: Locale; map?: boolean }) {
  const opt = (v: View, icon: string, label: T3) => <button type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] ${value === v ? "bg-white font-bold text-[var(--nd-brand)] shadow-[0_1px_3px_#00000014]" : "font-medium text-[var(--nd-muted)]"}`}><Icon name={icon} className={value === v ? "" : "opacity-70"} />{tr(label, locale)}</button>;
  return <div role="group" aria-label={tr(["Affichage", "طريقة العرض", "View"], locale)} className="flex gap-1 rounded-[10px] bg-[var(--nd-line-soft)] p-1">{opt("grid", "grid", ["Grille", "شبكة", "Grid"])}{opt("list", "list", ["Liste", "قائمة", "List"])}{map && opt("map", "map", ["Carte", "خريطة", "Map"])}</div>;
}

export function ActiveFilters({ tags, onClear, locale }: { tags: { label: string; remove: () => void }[]; onClear: () => void; locale: Locale }) {
  if (!tags.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[14px] text-[var(--nd-muted)]">{tr(["Filtres actifs :", "الفلاتر النشطة:", "Active filters:"], locale)}</span>
      {tags.map(t => <button key={t.label} type="button" onClick={t.remove} aria-label={tr([`Retirer le filtre ${t.label}`, `إزالة الفلتر ${t.label}`, `Remove filter ${t.label}`], locale)} className="flex h-8 items-center gap-1.5 rounded-full bg-[var(--nd-brand-soft)] pe-2 ps-3 text-[13px] font-semibold text-[var(--nd-brand)]"><bdi>{t.label}</bdi><Icon name="x" /></button>)}
      <button type="button" onClick={onClear} className="nd-link text-[14px]">{tr(["Tout effacer", "مسح الكل", "Clear all"], locale)}</button>
    </div>
  );
}

/** Groupe de filtres repliable (maquette : titre + chevron, cases, « عرض المزيد »). */
export function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <fieldset className="border-t border-[var(--nd-line)] py-4 first:border-t-0">
      <legend className="sr-only">{title}</legend>
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between text-[16px] font-bold">{title}<Icon name="chevron-down" className={open ? "rotate-180" : ""} /></button>
      {open && <div className="mt-3 flex flex-col gap-1">{children}</div>}
    </fieldset>
  );
}

export function CheckOption({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex h-8 cursor-pointer items-center gap-2.5 text-[14px] font-semibold"><input type="checkbox" className="nd-check" checked={checked} onChange={e => onChange(e.target.checked)} /><bdi className="flex-1 truncate">{label}</bdi>{count !== undefined && <span className="text-[13px] font-normal text-[var(--nd-placeholder)]">({count})</span>}</label>;
}

/** Sur mobile, les filtres se replient derrière un bouton (maquette 04.01 — panneau mobile). */
export function FilterPanel({ title, onReset, locale, children }: { title?: string; onReset?: () => void; locale: Locale; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const label = title ?? tr(["Filtres", "الفلاتر", "Filters"], locale);
  return (
    <aside aria-label={label} className="nd-card h-fit p-4 lg:p-5">
      <button type="button" aria-expanded={open} aria-controls="nd-filters" onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between text-[17px] font-bold lg:hidden">{label}<Icon name="chevron-down" className={open ? "rotate-180" : ""} /></button>
      <div id="nd-filters" className={`${open ? "mt-3 block" : "hidden"} lg:mt-0 lg:block`}>
        <div className="mb-2 flex items-center justify-between"><h2 className="hidden text-[19px] font-bold lg:block">{label}</h2>{onReset && <button type="button" onClick={onReset} className="nd-link text-[13px]">{tr(["Effacer", "مسح", "Clear"], locale)}</button>}</div>
        <p className="mb-2 flex items-center gap-1.5 text-[13px] text-[var(--nd-brand)]"><Icon name="pin" />{tr(["Ville : Ras Jebel", "المدينة: رأس الجبل", "Town: Ras Jebel"], locale)}</p>
        {children}
      </div>
    </aside>
  );
}

export function Pagination({ page, pages, onPage, locale }: { page: number; pages: number; onPage: (p: number) => void; locale: Locale }) {
  if (pages <= 1) return null;
  const nums = Array.from(new Set([1, page - 1, page, page + 1, pages].filter(n => n >= 1 && n <= pages))).sort((a, b) => a - b);
  const box = "grid h-10 min-w-10 place-items-center rounded-lg border border-[var(--nd-line)] bg-white px-3 text-[14px] font-semibold";
  return (
    <nav aria-label={tr(["Pagination", "ترقيم الصفحات", "Pagination"], locale)} className="flex flex-wrap items-center justify-center gap-2 pt-6">
      <button type="button" className={box} disabled={page <= 1} onClick={() => onPage(page - 1)}>{tr(["‹ Précédent", "السابق ›", "‹ Previous"], locale)}</button>
      {nums.map((n, i) => <span key={n} className="contents">{i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-[var(--nd-muted)]">…</span>}<button type="button" aria-current={n === page ? "page" : undefined} className={`${box} ${n === page ? "!border-[var(--nd-brand)] !bg-[var(--nd-brand)] text-white" : ""}`} onClick={() => onPage(n)}>{n}</button></span>)}
      <button type="button" className={box} disabled={page >= pages} onClick={() => onPage(page + 1)}>{tr(["Suivant ›", "‹ التالي", "Next ›"], locale)}</button>
    </nav>
  );
}

export function EmptyState({ text, action, locale }: { text: string; action?: { href: string; label: T3 }; locale: Locale }) {
  return <div className="nd-card flex flex-col items-center gap-3 p-10 text-center"><Icon name="search" /><p className="font-bold">{text}</p>{action && <Link href={action.href} className="nd-btn nd-btn--m">{tr(action.label, locale)}</Link>}</div>;
}
export const Skeleton = ({ h = "h-80" }: { h?: string }) => <div aria-hidden className={`${h} animate-pulse rounded-xl bg-[var(--nd-line)]`} />;

export function SectionTitle({ title, href, more, locale }: { title: string; href?: string; more?: T3; locale: Locale }) {
  return <div className="mb-5 flex items-end justify-between gap-3"><h2 className="text-[24px] font-bold sm:text-[28px]">{title}</h2>{href && <Link href={href} className="nd-link flex items-center gap-1 text-[14px]">{tr(more ?? ["Tout voir", "عرض الكل", "See all"], locale)} <span aria-hidden className="rtl:rotate-180">→</span></Link>}</div>;
}

export function Chips({ items }: { items: { href: string; label: string }[] }) {
  return <div className="flex flex-wrap gap-2">{items.map(i => <Link key={i.href + i.label} href={i.href} className="flex h-9 items-center rounded-full border border-[var(--nd-line)] bg-white px-4 text-[14px] font-semibold hover:border-[var(--nd-brand)] hover:text-[var(--nd-brand)]"><bdi>{i.label}</bdi></Link>)}</div>;
}

/* ---------------------------------- Cartes ---------------------------------- */
const Badge = ({ label, promo }: { label: string; promo?: boolean }) => <span className={`rounded-md px-2.5 py-0.5 text-[13px] font-bold ${promo ? "bg-[var(--nd-promo)] text-white" : "bg-[#eef0f2] text-[var(--nd-ink-2)]"}`}><bdi>{label}</bdi></span>;

/** Favori relié au compte (invite à se connecter sinon). */
export function FavoriteButton({ type, slug, label, locale, className = "" }: { type: string; slug: string; label: string; locale: Locale; className?: string }) {
  const auth = useAuth();
  const list = trpc.account.favorites.useQuery(undefined, { enabled: auth.isAuthenticated, staleTime: 60_000 });
  const utils = trpc.useUtils();
  const toggle = trpc.account.toggleFavorite.useMutation({ onSuccess: r => { void utils.account.favorites.invalidate(); toast.success(r.favorite ? tr(["Ajouté aux favoris", "أُضيف إلى المفضلة", "Added to favourites"], locale) : tr(["Retiré des favoris", "أُزيل من المفضلة", "Removed from favourites"], locale)); }, onError: e => { toast.error(e.message); } });
  const saved = Boolean(list.data?.items.some((f: { targetType: string; targetRef: string }) => f.targetType === type && f.targetRef === slug));
  const click = () => { if (!auth.isAuthenticated) { location.href = `/connexion?next=${encodeURIComponent(location.pathname)}`; return; } toggle.mutate({ targetType: type, targetRef: slug, label }); };
  return <button type="button" aria-pressed={saved} aria-label={tr([`Favori : ${label}`, `مفضلة: ${label}`, `Favourite: ${label}`], locale)} disabled={toggle.isPending} onClick={click} className={`grid size-9 place-items-center rounded-full bg-white ${saved ? "!bg-[#ffe9dc]" : ""} ${className}`}>{saved ? <span aria-hidden className="text-[18px] leading-none text-[var(--nd-promo)]">♥</span> : <Icon name="card-heart" />}</button>;
}

function Visual({ image, alt, badges, fav }: { image?: string | null; alt: string; badges?: ReactNode; fav?: ReactNode }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className="relative grid h-[180px] place-items-center overflow-hidden bg-[var(--nd-field)]">
      {image && !broken ? <img src={image} alt={alt} loading="lazy" onError={() => setBroken(true)} className="absolute inset-0 size-full object-cover" /> : <Icon name="image" />}
      <div className="absolute start-2.5 top-2.5 flex flex-col items-start gap-1.5">{badges}</div>
      {fav && <div className="absolute end-2.5 top-2.5">{fav}</div>}
    </div>
  );
}
const Line = ({ icon, children }: { icon: string; children: ReactNode }) => <p className="flex items-center gap-1.5 text-[13px] text-[var(--nd-muted)]"><Icon name={icon} /><span className="min-w-0 truncate">{children}</span></p>;
export const whatsappLink = (value?: string | null) => { const d = value?.replace(/\D/g, ""); return d && d.length >= 8 ? `https://wa.me/${d.length === 8 ? `216${d}` : d}` : null; };

export type ProCardData = { href: string; slug: string; favType: string; title: string; subtitle?: string; address?: string | null; hours?: string | null; price?: string | null; offer?: string | null; image?: string | null; logo?: string | null; whatsapp?: string | null; badge?: string };
export function ProCard({ data, view = "grid", locale }: { data: ProCardData; view?: View; locale: Locale }) {
  const wa = whatsappLink(data.whatsapp);
  return (
    <article className={`nd-card flex overflow-hidden !rounded-xl ${view === "list" ? "flex-col sm:flex-row" : "flex-col"}`}>
      <div className={view === "list" ? "sm:w-60 sm:shrink-0" : ""}><Visual image={data.image ?? data.logo} alt="" badges={<>{data.badge && <Badge label={data.badge} />}{data.offer && <Badge promo label={tr(["Offre en cours", "عرض متاح", "Offer on"], locale)} />}</>} fav={<FavoriteButton type={data.favType} slug={data.slug} label={data.title} locale={locale} />} /></div>
      <div className="flex flex-1 flex-col gap-1.5 px-3.5 pb-3.5 pt-3">
        <h3 className="text-[17px] font-bold leading-snug"><Link href={data.href} className="hover:text-[var(--nd-brand)]"><bdi>{data.title}</bdi></Link></h3>
        {data.subtitle && <p className="text-[13px] text-[var(--nd-ink-2)]"><bdi>{data.subtitle}</bdi></p>}
        {data.address && <Line icon="pin"><bdi>{data.address}</bdi></Line>}
        {data.hours && <Line icon="clock"><bdi>{data.hours}</bdi></Line>}
        {data.price && <Line icon="tag"><bdi>{data.price}</bdi></Line>}
        {data.offer && <p className="flex items-center gap-1.5 rounded-md bg-[#fff1e6] px-2.5 py-1 text-[12.5px] font-semibold text-[var(--nd-promo)]"><Icon name="tag-promo" /><bdi className="truncate">{data.offer}</bdi></p>}
        <div className="mt-auto flex gap-2 pt-1.5">
          <Link href={data.href} className="nd-btn nd-btn--m !h-8 flex-1 !px-3 !text-[13px]">{tr(["Voir la page", "عرض الصفحة", "View page"], locale)}</Link>
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="nd-btn nd-btn--soft nd-btn--m !h-8 !px-3 !text-[13px]"><Icon name="whatsapp-sm" />{tr(["WhatsApp", "واتساب", "WhatsApp"], locale)}</a>}
        </div>
      </div>
    </article>
  );
}

export type ProductCardData = { href: string; slug: string; title: string; price?: string | null; oldPrice?: string | null; discount?: string | null; store?: string; image?: string | null; whatsapp?: string | null };
export function ProductCard({ data, locale }: { data: ProductCardData; locale: Locale }) {
  const wa = whatsappLink(data.whatsapp);
  return (
    <article className="nd-card flex flex-col overflow-hidden !rounded-xl">
      <Visual image={data.image} alt={data.title} badges={data.discount ? <Badge promo label={data.discount} /> : undefined} fav={<FavoriteButton type="product" slug={data.slug} label={data.title} locale={locale} />} />
      <div className="flex flex-1 flex-col gap-1.5 px-3.5 pb-3.5 pt-3">
        <h3 className="line-clamp-2 text-[16px] font-bold leading-snug"><Link href={data.href} className="hover:text-[var(--nd-brand)]"><bdi>{data.title}</bdi></Link></h3>
        {data.price && <p className="flex items-baseline gap-2"><bdi className="text-[17px] font-bold text-[var(--nd-promo)]">{data.price}</bdi>{data.oldPrice && <bdi className="text-[13px] text-[var(--nd-placeholder)] line-through">{data.oldPrice}</bdi>}</p>}
        {data.store && <Line icon="building"><bdi>{data.store}</bdi></Line>}
        <div className="mt-auto flex gap-2 pt-1.5"><Link href={data.href} className="nd-btn nd-btn--m !h-8 flex-1 !px-3 !text-[13px]">{tr(["Voir le produit", "عرض المنتج", "View product"], locale)}</Link>{wa && <a href={wa} target="_blank" rel="noreferrer" className="nd-btn nd-btn--soft nd-btn--m !h-8 !px-3 !text-[13px]"><Icon name="whatsapp-sm" />{tr(["WhatsApp", "واتساب", "WhatsApp"], locale)}</a>}</div>
      </div>
    </article>
  );
}

export type OfferCardData = { href: string; slug: string; title: string; price?: string | null; oldPrice?: string | null; discount?: number | null; merchant: string; note?: string; until: string; image?: string | null; urgent?: boolean };
export function OfferCard({ data, locale }: { data: OfferCardData; locale: Locale }) {
  return (
    <article className="nd-card flex flex-col overflow-hidden !rounded-xl">
      <Visual image={data.image} alt="" badges={data.discount ? <Badge promo label={`-${data.discount}%`} /> : undefined} fav={<FavoriteButton type="offer" slug={data.slug} label={data.title} locale={locale} />} />
      <div className="flex flex-1 flex-col gap-1.5 px-3.5 pb-3.5 pt-3">
        <h3 className="line-clamp-2 text-[16px] font-bold leading-snug"><Link href={data.href} className="hover:text-[var(--nd-brand)]"><bdi>{data.title}</bdi></Link></h3>
        {data.price && <p className="flex items-baseline gap-2"><bdi className="text-[17px] font-bold text-[var(--nd-promo)]">{data.price}</bdi>{data.oldPrice && <bdi className="text-[13px] text-[var(--nd-placeholder)] line-through">{data.oldPrice}</bdi>}</p>}
        {data.note && <p className="line-clamp-2 text-[12.5px] text-[var(--nd-muted)]">{data.note}</p>}
        <Line icon="building"><bdi>{data.merchant}</bdi></Line>
        <p className={`flex items-center gap-1.5 text-[13px] ${data.urgent ? "font-semibold text-[var(--nd-promo)]" : "text-[var(--nd-muted)]"}`}><Icon name="clock" />{data.until}</p>
        <Link href={data.href} className="nd-btn nd-btn--m mt-auto !h-8 self-start !px-4 !text-[13px]">{tr(["Voir l'offre", "اكتشف العرض", "See offer"], locale)}</Link>
      </div>
    </article>
  );
}

/* ---------------------------------- Fiches ---------------------------------- */
export function InfoRow({ icon, label, value }: { icon: string; label: string; value: ReactNode }) {
  return <div className="flex items-start gap-3 py-2.5"><span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-[var(--nd-brand-soft)]"><Icon name={icon} /></span><span className="min-w-0 flex-1"><span className="block text-[13px] text-[var(--nd-muted)]">{label}</span><span className="block break-words text-[15px] font-semibold">{value}</span></span></div>;
}

export function ContactPanel({ name, phone, whatsapp, mapsQuery, rows, extra, onContact, locale }: { name: string; phone?: string | null; whatsapp?: string | null; mapsQuery?: string; rows?: ReactNode; extra?: ReactNode; onContact?: (kind: "call" | "whatsapp") => void; locale: Locale }) {
  const wa = whatsappLink(whatsapp ?? phone);
  const share = () => { if (navigator.share) void navigator.share({ title: name, url: location.href }).catch(() => undefined); else navigator.clipboard?.writeText(location.href).then(() => toast.success(tr(["Lien copié", "تم نسخ الرابط", "Link copied"], locale)), () => undefined); };
  return (
    <aside aria-label={tr([`Contacter ${name}`, `تواصل مع ${name}`, `Contact ${name}`], locale)} className="nd-card flex h-fit flex-col gap-3 p-6 shadow-[0_4px_16px_#0000000f] lg:sticky lg:top-4">
      <h2 className="text-[18px] font-bold">{tr(["Contacter", "تواصل مع", "Contact"], locale)} <bdi>{name}</bdi></h2>
      {phone ? <a href={`tel:${phone}`} onClick={() => onContact?.("call")} className="nd-btn w-full"><Icon name="call" />{tr(["Appeler", "اتصل الآن", "Call now"], locale)}</a> : <p className="rounded-lg bg-[var(--nd-bg)] p-3 text-[14px] text-[var(--nd-muted)]">{tr(["Téléphone non communiqué.", "رقم الهاتف غير متوفر.", "No phone number listed."], locale)}</p>}
      {wa && <a href={wa} target="_blank" rel="noreferrer" onClick={() => onContact?.("whatsapp")} className="nd-btn nd-btn--soft w-full"><Icon name="whatsapp" />{tr(["WhatsApp", "واتساب", "WhatsApp"], locale)}</a>}
      <div className="flex gap-2">
        <button type="button" onClick={share} className="nd-btn nd-btn--m flex-1 !border-[var(--nd-line)] !bg-white !text-[var(--nd-ink)]"><Icon name="share-dark" />{tr(["Partager", "مشاركة", "Share"], locale)}</button>
        {mapsQuery && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m flex-1 !border-[var(--nd-line)] !bg-white !text-[var(--nd-ink)]"><Icon name="navigate" />{tr(["Itinéraire", "الموقع", "Directions"], locale)}</a>}
      </div>
      {extra}
      {rows && <><div className="h-px bg-[var(--nd-line)]" />{rows}</>}
      <p className="text-[12px] text-[var(--nd-placeholder)]">{tr(["Pas besoin de compte pour contacter.", "لا حاجة لإنشاء حساب للتواصل", "No account needed to get in touch."], locale)}</p>
    </aside>
  );
}

/** Champ « Non trouvé » de l'import → vide. */
export const known = (value?: string | null) => (value && !/^(non trouv|information non disponible|adresse non trouv)/i.test(value.trim()) ? value.trim() : null);
