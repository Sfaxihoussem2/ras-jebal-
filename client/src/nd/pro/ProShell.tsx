import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { BarChart3, Bell, Bike, CalendarDays, ChevronDown, FilePlus2, Inbox, LayoutGrid, Lock, Menu, Scissors, ShoppingBag, Store, Tag, User, Users, X, type LucideIcon } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocale } from "@/components/marketplace";
import { useBusinessName } from "@/lib/businessName";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import "../nd.css";

export type ProBusiness = { business: { id: number; slug: string; name: string; description: string | null; hours: string | null; phone: string | null; whatsapp: string | null; prices: string | null; products: string | null; cataloguesPromotions: string | null; address: string | null; category: string; logoUrl: string | null }; views: number; calls: number; whatsapp: number };
export type ProCtx = { locale: Locale; current: ProBusiness; all: ProBusiness[]; displayName: string };
/** Sans commerce rattaché (médecin, coiffeur avec une simple fiche…), `current` est absent. */
export type ProSpaceCtx = Omit<ProCtx, "current"> & { current?: ProBusiness };

const KEY = "rj-pro-business";
const NEEDS_BUSINESS = ["/pro/fiche", "/pro/menu", "/pro/offres", "/pro/statistiques", "/pro/demandes", "/pro/equipe", "/pro/services"];
const NAV: [string, LucideIcon, T3][] = [
  ["/pro", LayoutGrid, ["Tableau de bord", "لوحة التحكم", "Dashboard"]],
  ["/pro/fiche", Store, ["Ma page", "صفحتي", "My page"]],
  ["/pro/menu", ShoppingBag, ["Produits et carte", "المنتجات والقائمة", "Products & menu"]],
  ["/pro/services", Store, ["Services et tables", "الخدمات والطاولات", "Services & tables"]],
  ["/livraison/etablissement", Bike, ["Livraison", "التوصيل", "Delivery"]],
  ["/pro/offres", Tag, ["Offres", "العروض", "Offers"]],
  ["/pro/statistiques", BarChart3, ["Statistiques", "الإحصائيات", "Statistics"]],
  ["/pro/demandes", Inbox, ["Demandes reçues", "الطلبات", "Requests"]],
  ["/pro/publier", FilePlus2, ["Fiches et événements", "البطاقات والفعاليات", "Listings & events"]],
  ["/pro/rendez-vous", CalendarDays, ["Rendez-vous", "المواعيد", "Appointments"]],
  ["/pro/salon", Scissors, ["Espace salon", "فضاء الصالون", "Salon space"]],
  ["/compte/notifications", Bell, ["Notifications", "الإشعارات", "Notifications"]],
  ["/pro/equipe", Users, ["Compte et équipe", "الحساب والفريق", "Account & team"]],
  ["/compte", User, ["Mon compte", "حسابي", "My account"]],
];

/** Pages qui ont besoin d'un commerce : `empty` s'affiche si le compte n'en a pas. */
export const ProShell = ({ children, empty }: { children: (ctx: ProCtx) => ReactNode; empty: (locale: Locale) => ReactNode }) => <ProSpace empty={empty}>{ctx => children(ctx as ProCtx)}</ProSpace>;

/** Gabarit de l'espace pro (maquette 07) : menu à droite, barre du haut, choix du commerce. */
export function ProSpace({ children, empty }: { children: (ctx: ProSpaceCtx) => ReactNode; empty?: (locale: Locale) => ReactNode }) {
  const { locale } = useLocale();
  const auth = useAuth();
  const [location] = useLocation();
  const mine = trpc.pro.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const unread = trpc.account.unreadCount.useQuery(undefined, { enabled: auth.isAuthenticated, refetchInterval: 60_000 });
  const salons = trpc.salon.entries.useQuery(undefined, { enabled: auth.isAuthenticated });
  const [chosen, setChosen] = useState(() => Number(localStorage.getItem(KEY)) || 0);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [location]);
  const nameOf = useBusinessName(locale);
  const all = (mine.data?.items ?? []) as ProBusiness[];
  const current = all.find(b => b.business.id === chosen) ?? all[0];
  const dir = locale === "ar" ? "rtl" : "ltr";

  if (!auth.loading && !auth.isAuthenticated) { location !== "/connexion" && window.location.assign(`/connexion?next=${encodeURIComponent(location + window.location.search)}`); return null; }
  if (auth.loading || mine.isLoading) return <div className="nd" dir={dir}><div className="nd-container py-10"><div role="status" aria-label="…" className="h-64 animate-pulse rounded-2xl bg-[var(--nd-line)]" /></div></div>;
  if (!current && empty) return <div className="nd" dir={dir}>{empty(locale)}</div>;

  const link = (href: string, Icon: LucideIcon, label: T3) => {
    const active = href === "/pro" ? location === "/pro" : location.startsWith(href);
    return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex h-11 items-center gap-3 rounded-[10px] px-3 text-[15px] ${active ? "bg-[var(--nd-brand-soft)] font-bold text-[var(--nd-brand)]" : "font-medium text-[var(--nd-ink-2)] hover:bg-[var(--nd-bg)]"}`}><Icon size={18} aria-hidden />{tr(label, locale)}{href === "/compte/notifications" && !!unread.data && <span className="ms-auto rounded-full bg-[var(--nd-promo)] px-2 text-[12px] font-bold text-white">{unread.data}</span>}</Link>;
  };
  return (
    <div className="nd !flex-row" dir={dir} lang={locale}>
      <aside id="pro-nav" className={`${open ? "fixed inset-0 z-40 flex" : "hidden"} w-full flex-col gap-1 overflow-y-auto border-e border-[var(--nd-line)] bg-white p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[248px] lg:shrink-0`}>
        <div className="mb-4 flex items-center justify-between px-2"><Link href="/" className="leading-tight"><span className="block text-[18px] font-extrabold text-[var(--nd-brand)]">{tr(["Ras Jebel Digital", "رأس الجبل الرقمية", "Ras Jebel Digital"], locale)}</span><span className="text-[12.5px] text-[var(--nd-muted)]">{tr(["Espace professionnels", "فضاء المهنيين", "Business space"], locale)}</span></Link><button type="button" className="lg:hidden" aria-label={tr(["Fermer le menu", "إغلاق القائمة", "Close menu"], locale)} onClick={() => setOpen(false)}><X size={22} /></button></div>
        <nav aria-label={tr(["Espace pro", "فضاء المهنيين", "Pro space"], locale)} className="flex flex-col gap-1">{NAV.filter(([href]) => (href !== "/pro/salon" || (salons.data?.length ?? 0) > 0) && (current || !NEEDS_BUSINESS.includes(href))).map(([href, Icon, label]) => link(href, Icon, label))}</nav>
        <div className="mt-3 rounded-xl bg-[var(--nd-bg)] p-3 text-[var(--nd-placeholder)]"><p className="flex items-center gap-2 text-[14px] font-bold"><Lock size={15} aria-hidden />{tr(["Abonnement premium", "الاشتراك المميّز", "Premium plan"], locale)}</p><Link href="/pro/premium" className="mt-1 block text-[12.5px] hover:underline">{tr(["Demander la mise en avant", "طلب الإبراز", "Request promotion"], locale)}</Link></div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-[var(--nd-line)] bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3"><button type="button" className="grid size-10 place-items-center rounded-lg lg:hidden" aria-expanded={open} aria-controls="pro-nav" aria-label={tr(["Menu", "القائمة", "Menu"], locale)} onClick={() => setOpen(true)}><Menu size={22} /></button>{current && <Link href={`/commerces/${current.business.slug}`} className="nd-link text-[14px]">{tr(["Voir ma page comme les visiteurs", "عرض صفحتي كما يراها الزوّار", "See my page as visitors do"], locale)} <span aria-hidden className="rtl:rotate-180">→</span></Link>}</div>
          <div className="flex items-center gap-3">
            <Link href="/compte/notifications" aria-label={tr(["Notifications", "الإشعارات", "Notifications"], locale)} className="relative grid size-10 place-items-center rounded-[10px] bg-[var(--nd-bg)]"><Bell size={18} aria-hidden />{!!unread.data && <span className="absolute -end-1 -top-1 grid size-5 place-items-center rounded-full bg-[var(--nd-promo)] text-[11px] font-bold text-white">{unread.data}</span>}</Link>
            {current && <label className="flex items-center gap-2 text-[14px] font-semibold"><span aria-hidden className="grid size-8 place-items-center rounded-full bg-[var(--nd-field)] text-white">{Array.from(nameOf(current.business.name))[0]}</span>
              {all.length > 1 ? <span className="relative flex items-center"><select aria-label={tr(["Commerce", "النشاط", "Business"], locale)} value={current.business.id} onChange={e => { setChosen(Number(e.target.value)); localStorage.setItem(KEY, e.target.value); }} className="max-w-48 cursor-pointer appearance-none bg-transparent pe-5 outline-none">{all.map(b => <option key={b.business.id} value={b.business.id}>{nameOf(b.business.name)}</option>)}</select><ChevronDown size={14} aria-hidden className="pointer-events-none absolute end-0" /></span> : <bdi className="hidden max-w-48 truncate sm:inline">{nameOf(current.business.name)}</bdi>}
            </label>}
          </div>
        </header>
        <main id="nd-main" className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children({ locale, current, all, displayName: current ? nameOf(current.business.name) : "" })}</main>
      </div>
    </div>
  );
}

export function ProHead({ title, intro, action }: { title: string; intro?: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-[28px] font-extrabold leading-tight sm:text-[32px]"><bdi>{title}</bdi></h1>{intro && <p className="mt-1 text-[14px] text-[var(--nd-muted)]">{intro}</p>}</div>{action}</div>;
}

/** Carte chiffre clé (maquette : libellé, pastille d'icône, nombre, évolution). */
export function Kpi({ label, value, change, icon: Icon, hint }: { label: string; value: number | string; change?: number | null; icon: LucideIcon; hint?: ReactNode }) {
  return (
    <div className="nd-card flex flex-col gap-2 p-5">
      <div className="flex items-start justify-between gap-2"><span className="text-[13.5px] text-[var(--nd-muted)]">{label}</span><span className="grid size-9 place-items-center rounded-[10px] bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><Icon size={18} aria-hidden /></span></div>
      <strong className="text-[28px] font-extrabold" dir="ltr">{typeof value === "number" ? value.toLocaleString("fr-FR") : value}</strong>
      {hint ?? (change !== undefined && <span className={`text-[12.5px] font-semibold ${change === null ? "text-[var(--nd-placeholder)]" : change >= 0 ? "text-[#067647]" : "text-[var(--nd-danger)]"}`} dir="ltr">{change === null ? "—" : `${change > 0 ? "+" : ""}${change}%`}</span>)}
    </div>
  );
}

/** Barres simples et accessibles (le détail chiffré est dans le texte alternatif). */
export function Bars({ series, label, locale }: { series: { from: string; value: number }[]; label: string; locale: Locale }) {
  const max = Math.max(1, ...series.map(s => s.value));
  const fmt = (d: string) => new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  return (
    <figure className="m-0">
      <div role="img" aria-label={`${label} : ${series.map(s => `${fmt(s.from)} ${s.value}`).join(", ")}`} className="flex h-44 items-end gap-1 sm:gap-2" dir="ltr">
        {series.map(s => <div key={s.from} title={`${fmt(s.from)} : ${s.value}`} className="flex-1 rounded-t bg-[var(--nd-brand)]" style={{ height: `${Math.max(2, (s.value / max) * 100)}%`, opacity: s.value ? 1 : 0.25 }} />)}
      </div>
      <figcaption className="mt-2 flex justify-between text-[12px] text-[var(--nd-muted)]" dir="ltr"><span>{series[0] && fmt(series[0].from)}</span><span>{series.at(-1) && fmt(series.at(-1)!.from)}</span></figcaption>
    </figure>
  );
}
