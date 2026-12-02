import {
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  Heart,
  MapPin,
  Menu,
  Phone,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { getCopy, Locale } from "@/lib/i18n";
import { getRestaurantMedia } from "@/lib/restaurantMedia";

export const HERO_IMAGE = "/figma/hero.png";

export function useLocale() {
  const [locale, setLocale] = useState<Locale>(
    () => (localStorage.getItem("rj-locale") as Locale) || "ar"
  );
  const update = (next: Locale) => {
    setLocale(next);
    localStorage.setItem("rj-locale", next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
  };
  return { locale, setLocale: update, t: getCopy(locale) };
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-[10px] shrink-0 group" aria-label="RAS JEBEL DIGITAL">
      <span className="relative size-[44px] sm:size-[48px] rounded-[12px] overflow-hidden shrink-0">
        <img src="/figma/logo.png" alt="Ras Jebel Digital" className="size-full object-cover" />
      </span>
      <span className="hidden sm:flex flex-col items-start font-['Inter',sans-serif] font-bold leading-normal" dir="ltr">
        <span className="text-[11px] text-[#fcb07e] tracking-[3px]">RAS JEBEL</span>
        <span className="text-[14px] text-white tracking-[1.5px]">DIGITAL</span>
      </span>
    </Link>
  );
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

export function Header({
  locale,
  setLocale,
  t,
}: {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: ReturnType<typeof getCopy>;
}) {
  const [location, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);

  const suggestions = trpc.catalog.search.useQuery(
    { q },
    { enabled: focused && q.trim().length >= 2 }
  );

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

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0c1514] border-b border-white/10 text-white">
        <div className="container flex h-[80px] items-center justify-between gap-4">
          <Logo />

          {/* Search input */}
          <form onSubmit={submit} className="relative hidden flex-1 md:block max-w-md mx-auto">
            <Search
              className="absolute start-4 top-1/2 -translate-y-1/2 text-white/50"
              size={16}
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 250)}
              className="w-full h-[42px] rounded-full bg-white/10 border border-white/15 ps-10 pe-4 text-sm text-white placeholder:text-white/50 outline-none focus:border-[#fcb07e] focus:bg-white/15 transition-colors"
              placeholder={t.search}
              aria-label={t.search}
            />
            {focused && q.trim().length >= 2 && (
              <SearchSuggestions data={suggestions.data} onClose={() => setFocused(false)} />
            )}
          </form>

          {/* Center Glass Pill Navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-[24px] h-[42px] px-[24px] rounded-full bg-white/8 border border-white/14 backdrop-blur-[10px]"
          >
            <Link
              href="/"
              className={`text-[13.5px] font-bold transition-colors whitespace-nowrap ${
                location === "/" ? "text-[#fcb07e]" : "text-white hover:text-[#fcb07e]"
              }`}
            >
              {t.navHome}
            </Link>
            <Link
              href="/commerces"
              className={`text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                location.startsWith("/commerces") ? "text-[#fcb07e] font-bold" : "text-white hover:text-[#fcb07e]"
              }`}
            >
              {t.navBusinesses}
            </Link>
            <Link
              href="/marketplace"
              className={`text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                location.startsWith("/marketplace") || location.startsWith("/produits")
                  ? "text-[#fcb07e] font-bold"
                  : "text-white hover:text-[#fcb07e]"
              }`}
            >
              {t.navMarketplace}
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="h-[38px] rounded-full bg-white/10 border border-white/15 px-3 text-xs font-bold text-white outline-none cursor-pointer"
              aria-label={t.language}
            >
              <option value="ar" className="text-[#0c1514]">عربي</option>
              <option value="fr" className="text-[#0c1514]">FR</option>
              <option value="en" className="text-[#0c1514]">EN</option>
            </select>

            <button
              type="button"
              onClick={() => toast.info(t.favorites)}
              aria-label={t.favorites}
              className="hidden sm:grid size-[38px] place-items-center rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white cursor-pointer"
            >
              <img src="/figma/icon-heart.svg" alt="" className="size-[18px]" aria-hidden="true" />
            </button>

            <Link
              href="/commerces"
              className="hidden sm:inline-flex items-center h-[40px] px-[18px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-xs font-bold text-white whitespace-nowrap"
            >
              {locale === "ar" ? "أضف محلّك" : "Explorer"}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={t.menu}
              className="lg:hidden grid size-[38px] place-items-center rounded-xl bg-white/10 border border-white/15 text-white cursor-pointer"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="border-t border-white/10 bg-[#0c1514] lg:hidden">
            <div className="container grid gap-3 py-4">
              <form onSubmit={submit} className="relative">
                <Search className="absolute start-4 top-1/2 -translate-y-1/2 text-white/50" size={16} />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setTimeout(() => setFocused(false), 250)}
                  className="w-full h-[42px] rounded-full bg-white/10 border border-white/15 ps-10 pe-4 text-sm text-white placeholder:text-white/50 outline-none"
                  placeholder={t.search}
                />
                {focused && q.trim().length >= 2 && (
                  <SearchSuggestions
                    data={suggestions.data}
                    onClose={() => {
                      setFocused(false);
                      setMenuOpen(false);
                    }}
                  />
                )}
              </form>
              <Link href="/" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-bold text-white hover:text-[#fcb07e]">
                {t.navHome}
              </Link>
              <Link href="/commerces" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-bold text-white hover:text-[#fcb07e]">
                {t.navBusinesses}
              </Link>
              <Link href="/marketplace" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-bold text-white hover:text-[#fcb07e]">
                {t.navMarketplace}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Sub-navigation quick categories strip */}
      <div className="hidden border-b border-[#dee2d6] bg-[#f3f8f2] md:block">
        <div className="container flex items-center gap-6 overflow-x-auto no-scrollbar py-2.5 text-xs font-semibold text-[#5e6670]">
          <span className="flex items-center gap-1.5 text-[#004e89] font-bold shrink-0">
            <MapPin size={13} /> Ras Jebel, Bizerte
          </span>
          {TOP_CATEGORIES.map((cat) => (
            <Link
              key={cat.label}
              href={`/commerces?category=${encodeURIComponent(cat.value)}`}
              className="whitespace-nowrap hover:text-[#004e89] transition-colors"
            >
              {cat.label}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

function SearchSuggestions({
  data,
  onClose,
}: {
  data?: { businesses: any[]; products: any[]; services: any[] };
  onClose?: () => void;
}) {
  const [, setLocation] = useLocation();
  if (!data) return null;
  const rows = [
    ...data.businesses.map((item) => ({
      label: item.name,
      meta: item.category || "Commerce",
      path: `/commerces/${item.slug}`,
    })),
    ...data.products.map((item) => ({
      label: item.name,
      meta: item.storeName || "Produit",
      path: `/produits/${item.slug}`,
    })),
    ...data.services.map((item) => ({
      label: item.name,
      meta: item.businessName || "Service",
      path: "/commerces",
    })),
  ].slice(0, 7);

  if (!rows.length) {
    return (
      <div className="suggestions-panel p-3 text-xs text-center text-[#5e6670]">
        Aucun résultat trouvé
      </div>
    );
  }
  return (
    <div className="suggestions-panel text-[#0c1514]">
      {rows.map((row) => (
        <button
          key={`${row.path}-${row.label}`}
          className="suggestion-row cursor-pointer"
          onMouseDown={() => {
            setLocation(row.path);
            onClose?.();
          }}
        >
          <span className="suggestion-icon !bg-[#f3f8f2] !text-[#004e89]">
            <Search size={14} />
          </span>
          <span>
            <strong>{row.label}</strong>
            <small>{row.meta}</small>
          </span>
          <ArrowUpRight className="ms-auto text-[#004e89]" size={15} />
        </button>
      ))}
    </div>
  );
}

export function HeroSearch({
  t,
  onSearch,
}: {
  t: ReturnType<typeof getCopy>;
  onSearch: (q: string) => void;
}) {
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(q);
      }}
      className="hero-search"
    >
      <Search size={19} className="text-[#5e6670]" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.search}
        aria-label={t.search}
      />
      <button type="submit" className="primary-button compact !bg-[#004e89]">
        {t.search}
      </button>
    </form>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  link,
  linkHref = "#",
}: {
  eyebrow?: string;
  title: string;
  link?: string;
  linkHref?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <span className="inline-flex items-center px-[14px] py-[4px] mb-3 rounded-full border border-[#0c1514] text-xs font-medium text-[#0c1514]">
            {eyebrow}
          </span>
        )}
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0c1514]">
          {title}
        </h2>
      </div>
      {link && (
        <Link href={linkHref} className="text-sm font-bold text-[#004e89] hover:text-[#ff6b35] transition-colors">
          {link} <ArrowUpRight className="inline" size={15} />
        </Link>
      )}
    </div>
  );
}

export function CategoryCard({ name, count }: { name: string; count?: number }) {
  return (
    <Link
      href={`/commerces?category=${encodeURIComponent(name)}`}
      className="bg-[#f3f8f2] rounded-[20px] p-6 flex flex-col justify-between min-h-[160px] border border-[#dee2d6] hover:-translate-y-1 transition-transform"
    >
      <div className="flex items-start justify-between">
        <span className="bg-[#ff6b35] size-[44px] rounded-[12px] grid place-items-center text-white font-bold">
          •
        </span>
        <span className="bg-white border border-[#dee2d6] rounded-full px-2.5 py-1 text-xs font-medium text-[#5e6670]">
          {count ?? 0}
        </span>
      </div>
      <div className="mt-4">
        <span className="font-bold text-lg text-[#0c1514] block">{name}</span>
      </div>
    </Link>
  );
}

export function BusinessCard({
  item,
  t,
  compact = false,
}: {
  item: any;
  t: ReturnType<typeof getCopy>;
  compact?: boolean;
}) {
  const verified = item.verification?.toLowerCase().includes("confirm");
  const media = getRestaurantMedia(item.name);

  return (
    <article
      className={`bg-white border border-[#dee2d6] rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(13,20,20,0.06)] flex ${
        compact ? "flex-col sm:flex-row" : "flex-col"
      } transition-transform duration-200 hover:-translate-y-1`}
    >
      {/* Visual / Cover */}
      <div
        className={`relative bg-[#f3f8f2] flex items-end justify-between p-4 overflow-hidden ${
          compact ? "h-[180px] sm:h-auto sm:w-[240px] shrink-0" : "h-[170px] w-full"
        }`}
      >
        {media?.cover || media?.photos[0] ? (
          <>
            <img
              className="absolute inset-0 size-full object-cover"
              src={media.cover || media.photos[0]}
              alt={item.name}
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c1514]/70 via-transparent to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 bg-[#1f3a5f] flex items-center justify-center">
            <span className="font-['Inter',sans-serif] font-black text-2xl text-white/90 tracking-tight px-4 text-center">
              {item.name}
            </span>
          </div>
        )}

        <span className="relative z-10 bg-white/95 text-[#0c1514] rounded-full px-3 py-1 text-[11px] font-bold truncate max-w-[180px]">
          {item.category}
        </span>

        <button
          type="button"
          onClick={() => toast.success(`تمت إضافة ${item.name} للمفضلة`)}
          aria-label={t.favorites}
          className="relative z-10 size-[36px] rounded-full bg-white shadow-sm flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          <Heart size={15} className="text-[#0c1514]" />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-[20px] flex flex-col flex-1 gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-[18px] leading-snug text-[#0c1514] line-clamp-2">
            {item.name}
          </h3>
          {verified && (
            <span
              className="shrink-0 size-[22px] rounded-full bg-[#004e89] text-white grid place-items-center"
              title={t.verified}
            >
              <Check size={12} />
            </span>
          )}
        </div>

        <p className="text-sm leading-relaxed text-[#5e6670] line-clamp-2">
          {item.description && item.description !== "Non trouvé" ? item.description : t.noData}
        </p>

        <div className="flex items-center gap-1.5 text-xs text-[#5e6670] mt-1">
          <MapPin size={13} className="shrink-0 text-[#ff6b35]" />
          <span className="line-clamp-1">
            {item.address && item.address !== "Non trouvé" ? item.address : t.addressMissing}
          </span>
        </div>

        <div className="mt-auto pt-3 flex items-center gap-2">
          <Link
            href={`/commerces/${item.slug}`}
            className="flex-1 h-[44px] rounded-[12px] bg-[#0c1514] hover:bg-[#1a2b29] transition-colors !text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <span className="!text-white">{t.navBusinesses === "المحلات" ? "شوف التفاصيل" : "Voir la fiche"}</span>
            <img src="/figma/icon-triangle.svg" alt="" className="size-[10px]" aria-hidden="true" />
          </Link>
          {item.phone && item.phone !== "Non trouvé" && (
            <a
              href={`tel:${item.phone}`}
              className="size-[44px] rounded-[12px] border border-[#dee2d6] bg-[#f3f8f2] hover:bg-[#e5efe3] transition-colors grid place-items-center text-[#0c1514]"
              aria-label={t.navServices}
            >
              <Phone size={16} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductCard({ item, t }: { item: any; t: ReturnType<typeof getCopy> }) {
  const hasImage =
    typeof item.image === "string" &&
    /^https?:\/\/.+\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(item.image);

  return (
    <article className="bg-white border border-[#dee2d6] rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(13,20,20,0.05)] flex flex-col transition-transform duration-200 hover:-translate-y-1">
      {/* Visual Box */}
      <Link
        href={`/produits/${item.slug}`}
        className="relative h-[200px] w-full bg-[#ebe9e9] flex flex-col items-center justify-center gap-[8px] overflow-hidden"
      >
        {hasImage ? (
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            className="size-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <>
            <img src="/figma/icon-tag.svg" alt="" className="size-[30px]" aria-hidden="true" />
            <span className="font-['Inter',sans-serif] font-bold text-[12.5px] text-[#004e89] px-3 text-center">
              {item.brand && item.brand !== "Non trouvé" ? item.brand : "Produit local"}
            </span>
          </>
        )}
        <button
          type="button"
          aria-label={t.favorites}
          onClick={(e) => {
            e.preventDefault();
            toast.success(`تمت إضافة ${item.name} للمفضلة`);
          }}
          className="absolute top-[14px] left-[14px] size-[36px] rounded-full bg-white shadow-[0_2px_6px_rgba(13,20,20,0.08)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          <img src="/figma/icon-heart-prod.svg" alt="" className="size-[16px]" aria-hidden="true" />
        </button>
      </Link>

      {/* Content */}
      <div className="p-[20px] flex flex-col gap-[6px] flex-1">
        <p className="font-['Inter',sans-serif] font-bold text-[11px] uppercase tracking-[1.4px] text-[#004e89] truncate">
          {item.storeName}
        </p>
        <Link href={`/produits/${item.slug}`}>
          <h3 className="font-bold text-[17px] leading-snug text-[#0c1514] line-clamp-2 min-h-[46px] hover:text-[#004e89] transition-colors">
            {item.name}
          </h3>
        </Link>
        <strong className="font-['Inter',sans-serif] font-bold text-[17px] text-[#004e89] mt-1">
          {item.price !== "Non trouvé" ? item.price : t.priceMissing}
        </strong>
        <p className="text-[12px] text-[#5e6670] line-clamp-1">
          {item.availability !== "Non trouvé" ? item.availability : t.availabilityMissing}
        </p>

        <Link
          href={`/produits/${item.slug}`}
          className="mt-auto pt-2"
        >
          <span className="w-full h-[44px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[14px] flex items-center justify-center gap-[8px]">
            <span>{t.cart}</span>
            <img src="/figma/icon-bag-prod.svg" alt="" className="size-[16px]" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </article>
  );
}

export function ServiceCard({ item, t }: { item: any; t: ReturnType<typeof getCopy> }) {
  return (
    <article className="bg-white border border-[#dee2d6] rounded-[20px] p-4 flex items-center gap-4 shadow-[0_6px_18px_rgba(13,20,20,0.04)]">
      <div className="size-[46px] rounded-[14px] bg-[#ff6b35] text-white grid place-items-center shrink-0">
        <BriefcaseBusiness size={20} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#004e89] truncate">
          {item.category}
        </p>
        <h3 className="mt-0.5 line-clamp-1 font-bold text-[#0c1514]">{item.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-sm text-[#5e6670]">{item.businessName}</p>
      </div>
      <span className="text-right text-xs font-bold text-[#004e89] shrink-0">
        {item.price !== "Non trouvé" ? item.price : t.priceMissing}
      </span>
    </article>
  );
}

export function Footer({ t }: { t: ReturnType<typeof getCopy> }) {
  const [email, setEmail] = useState("");
  const newsletter = trpc.catalog.subscribeNewsletter.useMutation({
    onSuccess: () => {
      toast.success("تم تسجيل بريدك الإلكتروني بنجاح!");
      setEmail("");
    },
    onError: () => {
      toast.error("الرجاء إدخال بريد إلكتروني صحيح");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    newsletter.mutate({ email: email.trim() });
  };

  return (
    <footer
      role="contentinfo"
      className="mt-20 w-full bg-[#0c1514] pt-[72px] pb-[32px] px-5 sm:px-10 lg:px-[108px] flex flex-col gap-[48px] text-white"
    >
      <div className="flex flex-col lg:flex-row items-start justify-between gap-10 w-full">
        {/* Brand Column */}
        <div className="flex flex-col items-start gap-[18px]">
          <Logo />
          <p className="text-[15px] leading-[26px] text-white/65 max-w-sm">
            {t.footerText}
            <br />
            Tout Ras Jebel, à portée de main.
          </p>
          <div className="flex items-center gap-[10px]">
            {["/figma/social-1.svg", "/figma/social-2.svg", "/figma/social-3.svg"].map((src, i) => (
              <a
                key={src}
                href="/"
                aria-label={`Social ${i + 1}`}
                className="size-[40px] rounded-full border border-white/20 flex items-center justify-center hover:bg-white/10 transition-colors"
              >
                <img src={src} alt="" className="size-[18px]" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* Newsletter Glass Box */}
        <div className="bg-white/5 border border-white/10 rounded-[24px] p-6 sm:p-[36px] w-full lg:w-[500px] flex flex-col items-start gap-[14px]">
          <h3 className="font-extrabold text-[26px] sm:text-[32px] text-white leading-tight">
            ابقى على اطلاع
          </h3>
          <p className="text-[14px] text-white/65">
            اشترك وتوصلك آخر المحلات والعروض في رأس الجبل.
          </p>
          <form
            onSubmit={handleSubmit}
            className="w-full h-[54px] rounded-full bg-white/8 border border-white/14 flex items-center gap-[8px] px-4 pe-1.5"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="بريدك الإلكتروني"
              aria-label="بريدك الإلكتروني"
              className="flex-1 min-w-0 bg-transparent text-white placeholder:text-white/50 text-[14px] outline-none"
            />
            <button
              type="submit"
              disabled={newsletter.isPending}
              className="h-[42px] px-[20px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[14px] shrink-0 cursor-pointer disabled:opacity-60"
            >
              {newsletter.isPending ? "..." : "اشترك"}
            </button>
          </form>
        </div>
      </div>

      {/* Links Bar */}
      <nav
        aria-label="Links"
        className="border-y border-white/10 py-[28px] flex flex-wrap items-center justify-center gap-6 sm:gap-[40px] text-[15px] font-medium text-white/85"
      >
        <Link href="/" className="hover:text-[#fcb07e] transition-colors">
          {t.navHome}
        </Link>
        <Link href="/commerces" className="hover:text-[#fcb07e] transition-colors">
          {t.navBusinesses}
        </Link>
        <Link href="/marketplace" className="hover:text-[#fcb07e] transition-colors">
          {t.navMarketplace}
        </Link>
        <Link href="/#categories" className="hover:text-[#fcb07e] transition-colors">
          {t.navServices}
        </Link>
        <Link href="/#offers" className="hover:text-[#fcb07e] transition-colors">
          {t.promotions}
        </Link>
      </nav>

      {/* Bottom Copyright */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-white/50 w-full">
        <p>© 2026 RAS JEBEL DIGITAL. جميع الحقوق محفوظة.</p>
        <p className="font-['Inter',sans-serif]">Made for Ras Jebel · Bizerte</p>
      </div>
    </footer>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="empty-state !border-[#dee2d6] !bg-[#f3f8f2] !rounded-[20px] !text-[#5e6670]">
      <Sparkles size={22} className="text-[#ff6b35]" />
      <p>{text}</p>
    </div>
  );
}

export function DataNotice({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="mb-6 rounded-[16px] border border-[#fcb07e] bg-[#fee7d4]/50 px-4 py-3 text-sm font-semibold text-[#0c1514]"
    >
      <Sparkles className="me-2 inline text-[#ff6b35]" size={16} />
      {text}
    </div>
  );
}
