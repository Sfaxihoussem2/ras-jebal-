import { motion } from "framer-motion";
import { ArrowUpRight, BriefcaseBusiness, Check, ChevronDown, Heart, MapPin, Menu, Phone, Search, ShoppingBag, Sparkles, Store, Tag, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { getCopy, Locale } from "@/lib/i18n";
import { getRestaurantMedia } from "@/lib/restaurantMedia";

export const HERO_IMAGE = "/manus-storage/async-images/LURWo1K4wJNOAGuo7f914o/image-1.webp";

export function useLocale() {
  const [locale, setLocale] = useState<Locale>(() => (localStorage.getItem("rj-locale") as Locale) || "ar");
  const update = (next: Locale) => { setLocale(next); localStorage.setItem("rj-locale", next); document.documentElement.lang = next; document.documentElement.dir = next === "ar" ? "rtl" : "ltr"; };
  return { locale, setLocale: update, t: getCopy(locale) };
}

export function Logo() {
  return <Link href="/" className="flex items-center gap-3 group" aria-label="RAS JEBEL DIGITAL"><span className="logo-mark"><img src="/logo-rasjebel.jpg" alt="RJ" className="logo-mark-img" /></span><span className="hidden sm:block"><span className="block text-[11px] font-bold tracking-[0.22em] text-teal-700">RAS JEBEL</span><span className="block text-sm font-extrabold tracking-[0.08em] text-ink">DIGITAL</span></span></Link>;
}

export const TOP_CATEGORIES = [
  { label: "Alimentation", value: "Alimentation et commerces alimentaires" },
  { label: "Restaurants & Cafés", value: "Restauration et cafés à Ras Jebel, gouvernorat de Bizerte, Tunisie" },
  { label: "Mode & Shopping", value: "Vêtements et accessoires à Ras Jebel" },
  { label: "Beauté & Soins", value: "Beauté et soins personnels à Ras Jebel, gouvernorat de Bizerte, Tunisie" },
  { label: "Santé", value: "Santé et services médicaux à Ras Jebel" },
  { label: "Maison & Bricolage", value: "Maison construction et bricolage à Ras Jebel" },
  { label: "Éducation & Formation", value: "Éducation et formation" },
  { label: "Technologie", value: "Technologie et informatique" },
  { label: "Services Pro & Auto", value: "Entreprises et services professionnels à Ras Jebel, gouvernorat de Bizerte, Tunisie" },
];

export function Header({ locale, setLocale, t }: { locale: Locale; setLocale: (l: Locale) => void; t: ReturnType<typeof getCopy> }) {
  const [location, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const suggestions = trpc.catalog.search.useQuery({ q }, { enabled: focused && q.trim().length >= 2 });
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = q.trim();
    if (!query) return;
    setFocused(false);
    setMenuOpen(false);
    if (location.startsWith("/marketplace")) {
      setLocation(`/marketplace?q=${encodeURIComponent(query)}`);
    } else {
      setLocation(`/commerces?q=${encodeURIComponent(query)}`);
    }
  };
  return <>
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
      <div className="container flex min-h-[72px] items-center gap-4">
        <button className="icon-button md:hidden" aria-label={t.menu} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
        <Logo />
        <form onSubmit={submit} className="relative hidden flex-1 md:block max-w-xl mx-auto">
          <Search className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" size={17}/>
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 250)}
            className="search-input"
            placeholder={t.search}
            aria-label={t.search}
          />
          {focused && q.trim().length >= 2 && <SearchSuggestions data={suggestions.data} onClose={() => setFocused(false)} />}
        </form>
        <nav className="hidden items-center gap-1 lg:flex"><Link href="/commerces" className="nav-link">{t.navBusinesses}</Link><Link href="/marketplace" className="nav-link">{t.navMarketplace}</Link></nav>
        <div className="ms-auto flex items-center gap-1.5"><select value={locale} onChange={e => setLocale(e.target.value as Locale)} className="lang-select" aria-label={t.language}><option value="ar">عربي</option><option value="fr">FR</option><option value="en">EN</option></select><button className="icon-button" aria-label={t.favorites}><Heart size={18}/></button><button className="icon-button relative" aria-label={t.cart}><ShoppingBag size={18}/><span className="cart-dot">0</span></button></div>
      </div>
      {menuOpen && <div className="border-t border-slate-100 bg-white md:hidden"><div className="container grid gap-2 py-4"><form onSubmit={submit} className="relative"><Search className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><input value={q} onChange={e => setQ(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 250)} className="search-input" placeholder={t.search}/>{focused && q.trim().length >= 2 && <SearchSuggestions data={suggestions.data} onClose={() => { setFocused(false); setMenuOpen(false); }} />}</form><Link href="/" className="mobile-nav-link">{t.navHome}</Link><Link href="/commerces" className="mobile-nav-link">{t.navBusinesses}</Link><Link href="/marketplace" className="mobile-nav-link">{t.navMarketplace}</Link></div></div>}
    </header>
    <div className="hidden border-b border-slate-100 bg-sand md:block"><div className="container flex items-center gap-6 overflow-x-auto py-2 text-xs font-semibold text-slate-600"><span className="flex items-center gap-1 text-teal-700"><MapPin size={13}/> Ras Jebel, Bizerte</span>{TOP_CATEGORIES.map(cat => <Link key={cat.label} href={`/commerces?category=${encodeURIComponent(cat.value)}`} className="whitespace-nowrap hover:text-teal-700">{cat.label}</Link>)}</div></div>
  </>;
}

function SearchSuggestions({ data, onClose }: { data?: { businesses: any[]; products: any[]; services: any[] }; onClose?: () => void }) {
  const [, setLocation] = useLocation();
  if (!data) return null;
  const rows = [
    ...data.businesses.map(item => ({ label: item.name, meta: item.category || "Commerce", path: `/commerces/${item.slug}` })),
    ...data.products.map(item => ({ label: item.name, meta: item.storeName || "Produit", path: `/produits/${item.slug}` })),
    ...data.services.map(item => ({ label: item.name, meta: item.businessName || "Service", path: "/commerces" })),
  ].slice(0, 7);
  if (!rows.length) {
    return <div className="suggestions-panel p-3 text-xs text-center text-slate-400">Aucun résultat trouvé</div>;
  }
  return <div className="suggestions-panel">{rows.map(row => <button key={`${row.path}-${row.label}`} className="suggestion-row" onMouseDown={() => { setLocation(row.path); onClose?.(); }}><span className="suggestion-icon"><Search size={14}/></span><span><strong>{row.label}</strong><small>{row.meta}</small></span><ArrowUpRight className="ms-auto" size={15}/></button>)}</div>;
}

export function HeroSearch({ t, onSearch }: { t: ReturnType<typeof getCopy>; onSearch: (q: string) => void }) {
  const [q, setQ] = useState(""); return <form onSubmit={e => { e.preventDefault(); onSearch(q); }} className="hero-search"><Search size={19} className="text-slate-400"/><input value={q} onChange={e => setQ(e.target.value)} placeholder={t.search} aria-label={t.search}/><button type="submit" className="primary-button compact">{t.search}</button></form>;
}

export function SectionHeading({ eyebrow, title, link, linkHref = "#" }: { eyebrow?: string; title: string; link?: string; linkHref?: string }) { return <div className="mb-6 flex items-end justify-between gap-4"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2 className="section-title">{title}</h2></div>{link && <Link href={linkHref} className="text-sm font-bold text-teal-700 hover:text-orange-600">{link} <ArrowUpRight className="inline" size={15}/></Link>}</div>; }

const categoryIcons: Record<string, string> = {
  "Alimentation et commerces alimentaires": "◒",
  "Restauration et cafés à Ras Jebel, gouvernorat de Bizerte, Tunisie": "◈",
  "Vêtements et accessoires à Ras Jebel": "◇",
  "Beauté et soins personnels à Ras Jebel, gouvernorat de Bizerte, Tunisie": "✦",
  "Santé et services médicaux à Ras Jebel": "+",
  "Maison construction et bricolage à Ras Jebel": "⌂",
  "Éducation et formation": "▦",
  "Technologie et informatique": "◌",
  "Sport et loisirs": "◎",
  "Événementiel à Ras Jebel": "★",
  Alimentation: "◒",
  Restaurants: "◈",
  Shopping: "◇",
  Beauté: "✦",
  Santé: "+",
  Maison: "⌂",
  Automotive: "◌",
  Éducation: "▦"
};
export function CategoryCard({ name, count }: { name: string; count?: number }) { return <Link href={`/commerces?category=${encodeURIComponent(name)}`} className="category-card group"><span className="category-icon">{categoryIcons[name] || "•"}</span><span className="font-bold text-ink">{name}</span><span className="text-xs text-slate-500">{count ?? 0} commerces</span><ArrowUpRight size={16} className="absolute end-4 top-4 text-slate-300 transition group-hover:text-orange-500"/></Link>; }

export function BusinessCard({ item, t, compact = false }: { item: any; t: ReturnType<typeof getCopy>; compact?: boolean }) { const verified = item.verification?.toLowerCase().includes("confirm"); const media = getRestaurantMedia(item.name); return <motion.article whileHover={{ y: -4 }} transition={{ duration: .2 }} className={`business-card ${compact ? "business-card-compact" : ""}`}><div className="business-visual">{media?.cover || media?.photos[0] ? <img className="business-card-image" src={media.cover || media.photos[0]} alt={item.name} loading="lazy"/> : <span className="business-initials">{item.name.slice(0, 2).toUpperCase()}</span>}<span className="business-category">{item.category}</span><button className="card-heart" aria-label={t.favorites}><Heart size={16}/></button></div><div className="p-4"><div className="mb-2 flex items-start justify-between gap-2"><h3 className="line-clamp-2 font-extrabold leading-snug text-ink">{item.name}</h3>{verified && <span className="verified-badge" title={t.verified}><Check size={12}/></span>}</div><p className="mb-3 line-clamp-2 text-sm leading-relaxed text-slate-500">{item.description && item.description !== "Non trouvé" ? item.description : t.noData}</p><div className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={13} className="shrink-0 text-teal-700"/><span className="line-clamp-1">{item.address && item.address !== "Non trouvé" ? item.address : t.addressMissing}</span></div><div className="mt-4 flex items-center gap-2"><Link href={`/commerces/${item.slug}`} className="secondary-button flex-1 text-center">Voir la fiche</Link>{item.phone && item.phone !== "Non trouvé" && <a href={`tel:${item.phone}`} className="icon-button border border-slate-200" aria-label={t.navServices}><Phone size={16}/></a>}</div></div></motion.article>; }

export function ProductCard({ item, t }: { item: any; t: ReturnType<typeof getCopy> }) { const hasImage = typeof item.image === "string" && /^https?:\/\/.+\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(item.image); return <motion.article whileHover={{ y: -4 }} transition={{ duration: .2 }} className="product-card"><Link href={`/produits/${item.slug}`} className="product-image">{hasImage ? <img src={item.image} alt="" loading="lazy" onError={event => { event.currentTarget.style.display = "none"; }}/> : <div className="product-placeholder"><Tag size={28}/><span>{item.brand !== "Non trouvé" ? item.brand : "Produit local"}</span></div>}<button className="card-heart" aria-label={t.favorites} onClick={e => e.preventDefault()}><Heart size={16}/></button></Link><div className="p-4"><p className="mb-1 text-[11px] font-bold uppercase tracking-[0.13em] text-teal-700">{item.storeName}</p><Link href={`/produits/${item.slug}`}><h3 className="line-clamp-2 min-h-[42px] font-extrabold leading-snug text-ink">{item.name}</h3></Link><p className="mt-3 font-extrabold text-orange-600">{item.price !== "Non trouvé" ? item.price : t.priceMissing}</p><p className="mt-1 line-clamp-1 text-xs text-slate-500">{item.availability !== "Non trouvé" ? item.availability : t.availabilityMissing}</p><button className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-3 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"><ShoppingBag size={15}/> {t.cart}</button></div></motion.article>; }

export function ServiceCard({ item, t }: { item: any; t: ReturnType<typeof getCopy> }) { return <article className="service-card"><div className="service-icon"><BriefcaseBusiness size={19}/></div><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-[0.12em] text-teal-700">{item.category}</p><h3 className="mt-1 line-clamp-1 font-extrabold text-ink">{item.name}</h3><p className="mt-1 line-clamp-1 text-sm text-slate-500">{item.businessName}</p></div><span className="text-right text-xs font-semibold text-slate-500">{item.price !== "Non trouvé" ? item.price : t.priceMissing}</span></article>; }

export function Footer({ t }: { t: ReturnType<typeof getCopy> }) { return <footer className="mt-20 bg-ink text-white"><div className="container grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]"><div><Logo/><p className="mt-5 max-w-xs text-sm leading-relaxed text-slate-300">{t.footerText}<br/>Tout Ras Jebel, à portée de main.</p></div><div><h3 className="mb-4 font-extrabold">Explorer</h3><div className="grid gap-2 text-sm text-slate-300"><Link href="/commerces">{t.navBusinesses}</Link><Link href="/marketplace">{t.navMarketplace}</Link><Link href="/">{t.promotions}</Link></div></div><div><h3 className="mb-4 font-extrabold">Pour les commerces</h3><div className="grid gap-2 text-sm text-slate-300"><span>Référencer son activité</span><span>Publier un catalogue</span><span>Demander une mise à jour</span></div></div><div><h3 className="mb-4 font-extrabold">Données</h3><p className="text-sm leading-relaxed text-slate-300">{t.honestData}</p></div></div><div className="border-t border-white/10"><div className="container flex flex-wrap items-center justify-between gap-3 py-4 text-xs text-slate-400"><span>© 2026 RAS JEBEL DIGITAL</span><span>Made for Ras Jebel · Bizerte</span></div></div></footer>; }

export function EmptyState({ text }: { text: string }) { return <div className="empty-state"><Sparkles size={22} className="text-orange-500"/><p>{text}</p></div>; }

export function DataNotice({ text }: { text: string }) { return <div role="status" className="mb-6 rounded-2xl border border-orange-200 bg-[#FFF8F2] px-4 py-3 text-sm font-semibold text-orange-700"><Sparkles className="me-2 inline" size={16}/>{text}</div>; }
