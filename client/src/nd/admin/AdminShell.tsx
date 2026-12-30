import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BarChart3, Bell, Bike, BookOpen, CalendarCheck, CalendarDays, ClipboardCheck, Eye, LayoutGrid, Lock, MapPin, Package, Settings, ShieldCheck, Tag, Flag, Info, LayoutDashboard, Megaphone, MessageSquare, Newspaper, Search, ShoppingBag, Store, Truck, Type, Users, type LucideIcon } from "lucide-react";
import { ROLE_LABELS, type Role } from "@shared/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocale } from "@/components/marketplace";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import "../nd.css";

/* ------------------------------ Gabarit (08) ------------------------------ */
type Nav = [string, LucideIcon, T3, ("admin" | "moderator")?, number?];
export function AdminShell({ children, title, intro, action }: { children: (locale: Locale) => ReactNode; title?: T3; intro?: T3; action?: ReactNode | ((locale: Locale) => ReactNode) }) {
  const { locale } = useLocale();
  const auth = useAuth(); const [location, navigate] = useLocation();
  const role = auth.user?.role;
  const staff = role === "admin" || role === "moderator";
  const overview = trpc.admin.overview.useQuery(undefined, { enabled: staff, refetchInterval: 60_000 });
  const t = overview.data?.tasks;
  const nav: Nav[] = [
    ["/admin", LayoutDashboard, ["Tableau de bord", "لوحة القيادة", "Dashboard"]],
    ["/admin/moderation", Eye, ["Modération", "الإشراف", "Moderation"], undefined, t?.moderation],
    ["/admin/signalements", Flag, ["Signalements", "البلاغات", "Reports"], undefined, t?.reports],
    ["/admin/demandes", MessageSquare, ["Demandes", "الطلبات", "Requests"], undefined, t?.requests],
    ["/admin/commandes", ShoppingBag, ["Commandes", "طلبات الشراء", "Orders"], "admin", t?.orders],
    ["/admin/livraison", Bike, ["Restaurants & Cafés", "المطاعم والمقاهي", "Restaurants & Cafés"], "admin"],
    ["/admin/commercants", ClipboardCheck, ["Inscriptions et commerçants", "طلبات التسجيل", "Sign-ups & merchants"], "admin", t?.registrations],
    ["/admin/utilisateurs", Users, ["Utilisateurs", "المستخدمون", "Users"], "admin"],
    ["/admin/professionnels", Store, ["Professionnels", "المهنيون", "Businesses"], "admin"],
    ["/admin/categories", LayoutGrid, ["Catégories", "الفئات", "Categories"], "admin"],
    ["/admin/produits", Package, ["Produits", "المنتجات", "Products"], "admin"],
    ["/admin/offres", Tag, ["Offres", "العروض", "Offers"], undefined, t?.offerProposals],
    ["/admin/evenements", CalendarDays, ["Événements", "الفعاليات", "Events"]],
    ["/admin/noms-commerces", Type, ["Noms des commerces", "أسماء المحلات", "Business names"], "admin"],
    ["/admin/donnees", Info, ["Infos pratiques", "المعلومات العملية", "Practical info"]],
    ["/admin/actualites", Newspaper, ["Actualités", "الأخبار", "News"]],
    ["/admin/projets", Megaphone, ["Projets", "المشاريع", "Projects"]],
    ["/admin/reservations", CalendarCheck, ["Réservations", "الحجوزات", "Reservations"]],
    ["/admin/chauffeurs", Truck, ["Chauffeurs", "السائقون", "Drivers"]],
    ["/admin/statistiques", BarChart3, ["Statistiques", "الإحصائيات", "Statistics"], "admin"],
    ["/admin/villes", MapPin, ["Villes et quartiers", "المدن والمحليات", "Towns and areas"], "admin"],
    ["/admin/roles", Lock, ["Rôles et permissions", "الأدوار والصلاحيات", "Roles"], "admin"],
    ["/admin/equipe", ShieldCheck, ["Équipe", "فريق الإدارة", "Team"], "admin"],
    ["/admin/parametres", Settings, ["Réglages", "إعدادات المنصة", "Settings"], "admin"],
    ["/admin/journal", BookOpen, ["Journal", "سجلّ العمليات", "Activity log"], "admin"],
  ];
  const dir = locale === "ar" ? "rtl" : "ltr";
  if (!auth.loading && !auth.user) { navigate(`/connexion?next=${encodeURIComponent(location)}`); return null; }
  if (auth.loading) return <div className="nd" dir={dir}><div className="nd-container py-10"><div role="status" aria-label="…" className="h-64 animate-pulse rounded-2xl bg-[var(--nd-line)]" /></div></div>;
  if (!staff) return <div className="nd" dir={dir}><div className="nd-container py-16"><p className="nd-card p-8 text-center">{tr(["Accès réservé à l'équipe d'administration.", "الدخول مخصّص لفريق الإدارة.", "Access reserved for the admin team."], locale)} <Link href="/" className="nd-link">{tr(["Accueil", "الرئيسية", "Home"], locale)}</Link></p></div></div>;
  return (
    <div className="nd !flex-row" dir={dir} lang={locale}>
      <aside className="hidden print:!hidden w-[260px] shrink-0 flex-col gap-1 bg-[#123f4a] p-4 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto">
        <Link href="/" className="mb-5 flex items-center gap-3 px-2"><span className="grid size-10 place-items-center rounded-[10px] bg-white text-[20px] font-extrabold text-[#123f4a]">ر</span><span className="leading-tight"><span className="block font-extrabold">{tr(["Ras Jebel Digital", "رأس الجبل الرقمية", "Ras Jebel Digital"], locale)}</span><span className="text-[12.5px] text-white/70">{tr(["Administration", "لوحة الإدارة", "Administration"], locale)}</span></span></Link>
        <nav aria-label={tr(["Administration", "الإدارة", "Administration"], locale)} className="flex flex-col gap-1">
          {nav.filter(([, , , only]) => !only || role === only).map(([href, Icon, label, , badge]) => { const active = href === "/admin" ? location === "/admin" : location.startsWith(href) || (href === "/admin/moderation" && location.startsWith("/admin/revue")); return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex h-10 shrink-0 items-center gap-3 rounded-[10px] px-3 text-[15px] ${active ? "bg-white font-bold text-[#123f4a]" : "text-white/90 hover:bg-white/10"}`}><Icon size={18} aria-hidden />{tr(label, locale)}{!!badge && <span className="ms-auto rounded-full bg-[var(--nd-promo)] px-2 text-[12px] font-bold text-white">{badge}</span>}</Link>; })}
        </nav>
        <p className="mt-auto px-2 pt-4 text-[12px] text-white/60">{auth.user?.name} · {ROLE_LABELS[(role ?? "user") as Role]}</p>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden flex h-16 items-center justify-between gap-3 border-b border-[var(--nd-line)] bg-white px-4 lg:px-8">
          <form role="search" onSubmit={e => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q") ?? "").trim(); if (q) navigate(`/recherche?q=${encodeURIComponent(q)}`); }} className="flex h-10 w-full min-w-0 max-w-md items-center gap-2 rounded-[10px] bg-[var(--nd-bg)] px-3"><Search size={16} aria-hidden className="text-[var(--nd-muted)]" /><input name="q" type="search" aria-label={tr(["Rechercher", "بحث", "Search"], locale)} placeholder={tr(["Rechercher un commerce, une offre…", "ابحث عن مهني، عرض…", "Search a business, an offer…"], locale)} className="min-w-0 flex-1 bg-transparent text-[14px] outline-none" /></form>
          <nav aria-label={tr(["Raccourcis", "اختصارات", "Shortcuts"], locale)} className="min-w-0 max-w-[55%] shrink-0 lg:hidden"><select aria-label={tr(["Section", "القسم", "Section"], locale)} value={nav.find(([h]) => h !== "/admin" && location.startsWith(h))?.[0] ?? "/admin"} onChange={e => navigate(e.target.value)} className="nd-input !h-10 max-w-full truncate">{nav.filter(([, , , only]) => !only || role === only).map(([href, , label]) => <option key={href} value={href}>{tr(label, locale)}</option>)}</select></nav>
          <Link href="/compte/notifications" aria-label={tr(["Notifications", "الإشعارات", "Notifications"], locale)} className="hidden size-10 place-items-center rounded-full bg-[var(--nd-bg)] lg:grid"><Bell size={18} aria-hidden /></Link>
        </header>
        <main id="nd-main" className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          {title && <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-[28px] font-extrabold sm:text-[32px]">{tr(title, locale)}</h1>{intro && <p className="mt-1 text-[14px] text-[var(--nd-muted)]">{tr(intro, locale)}</p>}</div>{typeof action === "function" ? action(locale) : action}</div>}
          {children(locale)}
        </main>
      </div>
    </div>
  );
}
