import {
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  Bus,
  Check,
  ChevronDown,
  CloudSun,
  Compass,
  Heart,
  Landmark,
  MapPin,
  Menu,
  Mountain,
  Moon,
  Newspaper,
  Phone,
  Pill,
  Radio,
  Search,
  Sparkles,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { BusinessName, useBusinessName } from "@/lib/businessName";
import { Link, useLocation } from "wouter";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { getCopy, Locale, localizeCategory, localizeField } from "@/lib/i18n";
import { getRestaurantMedia } from "@/lib/restaurantMedia";
import { parseCoordinates } from "@shared/maps";
import { GoogleMapsButton } from "./GoogleMapsButton";
import { useCart } from "@/lib/cart";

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

export function Logo({ locale = "ar" }: { locale?: Locale }) {
  return (
    <Link href="/" className="flex items-center gap-[10px] shrink-0 group" aria-label="RAS JEBEL DIGITAL">
      <span className="relative size-[44px] sm:size-[48px] rounded-[12px] overflow-hidden shrink-0">
        <img src="/figma/logo.png" alt="Ras Jebel Digital" className="size-full object-cover" />
      </span>
      <span className="hidden sm:flex flex-col items-start font-['Inter',sans-serif] font-bold leading-normal" dir="ltr">
        <span className="text-[11px] text-[#fcb07e] tracking-[3px]">
          {locale === "ar" ? "رأس الجبل" : "RAS JEBEL"}
        </span>
        <span className="text-[14px] text-white tracking-[1.5px]">DIGITAL</span>
      </span>
    </Link>
  );
}

export const TOP_CATEGORIES = [
  { labelAr: "المواد الغذائية", labelFr: "Alimentation", labelEn: "Food", value: "Alimentation et commerces alimentaires" },
  { labelAr: "مطاعم ومقاهي", labelFr: "Restaurants & Cafés", labelEn: "Restaurants", value: "Restauration et cafés à Ras Jebel, gouvernorat de Bizerte, Tunisie" },
  { labelAr: "التسوق والأزياء", labelFr: "Mode & Shopping", labelEn: "Shopping", value: "Vêtements et accessoires à Ras Jebel" },
  { labelAr: "التجميل والعناية", labelFr: "Beauté & Soins", labelEn: "Beauty", value: "Beauté et soins personnels à Ras Jebel, gouvernorat de Bizerte, Tunisie" },
  { labelAr: "الصحة", labelFr: "Santé", labelEn: "Health", value: "Santé et services médicaux à Ras Jebel" },
  { labelAr: "المنزل والبناء", labelFr: "Maison & Bricolage", labelEn: "Home", value: "Maison construction et bricolage à Ras Jebel" },
  { labelAr: "التعليم والتكوين", labelFr: "Éducation", labelEn: "Education", value: "Éducation et formation" },
  { labelAr: "التكنولوجيا", labelFr: "Technologie", labelEn: "Tech", value: "Technologie et informatique" },
  { labelAr: "الخدمات المهنية", labelFr: "Services Pro", labelEn: "Pro Services", value: "Entreprises et services professionnels à Ras Jebel, gouvernorat de Bizerte, Tunisie" },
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
  const cart = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [professionalsOpen, setProfessionalsOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setServicesOpen(false);
        setProfessionalsOpen(false);
        setDiscoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const serviceLinks = [
    { href: "/services-publics", label: t.navPublicServices, icon: Building2 },
    { href: "/prieres", label: t.navPrayerTimes, icon: Moon },
    { href: "/buses", label: t.navBuses, icon: Bus },
    { href: "/pharmacies", label: t.navPharmacies, icon: Pill },
    { href: "/pharmacies#weather", label: t.navWeather, icon: CloudSun },
    { href: "/transport", label: locale === "ar" ? "النقل المحلي" : locale === "fr" ? "Transport local" : "Local transport", icon: Bus },
    { href: "/sante", label: locale === "ar" ? "الصحة" : locale === "fr" ? "Santé" : "Health", icon: Pill },
  ];

  const professionalLinks = [
    { href: "/commerces", label: t.navUsefulPlaces, icon: Building2 },
    { href: "/prestataires", label: t.navServicesArtisans, icon: Wrench },
    { href: "/emploi", label: locale === "ar" ? "الشغل" : locale === "fr" ? "Emploi" : "Jobs", icon: Users },
    { href: "/location-voitures", label: locale === "ar" ? "كراء السيارات" : locale === "fr" ? "Location de voitures" : "Car rental", icon: Bus },
    { href: "/evenementiel", label: locale === "ar" ? "المناسبات" : locale === "fr" ? "Événementiel" : "Events & weddings", icon: Compass },
    { href: "/hebergement", label: locale === "ar" ? "الإقامة" : locale === "fr" ? "Hébergement" : "Stays", icon: Building2 },
    { href: "/beaute", label: locale === "ar" ? "التجميل" : locale === "fr" ? "Beauté" : "Beauty", icon: Wrench },
    { href: "/annonces", label: locale === "ar" ? "إعلانات صغيرة" : locale === "fr" ? "Petites annonces" : "Classifieds", icon: Newspaper },
    { href: "/offres", label: locale === "ar" ? "العروض" : locale === "fr" ? "Offres" : "Offers", icon: Compass },
  ];

  const discoverLinks = [
    { href: "/a-proximite", label: t.navNearby, icon: Radio },
    { href: "/influenceurs", label: t.navInfluencers, icon: Users },
    { href: "/actualites", label: t.navNews, icon: Newspaper },
    { href: "/patrimoine", label: t.navHeritage, icon: Landmark },
    { href: "/nature-tourisme", label: t.navNatureTourism, icon: Mountain },
    { href: "/bons-plans", label: t.navBonsPlansPlaces, icon: Compass },
    { href: "/evenements", label: locale === "ar" ? "الأحداث" : locale === "fr" ? "Événements" : "Events", icon: Radio },
    { href: "/projets", label: locale === "ar" ? "مشاريع رأس الجبل" : locale === "fr" ? "Projets du dossier" : "Ras Jebel projects", icon: Compass },
  ];

  const isServicesActive =
    location.startsWith("/services-publics") ||
    location.startsWith("/prieres") ||
    location.startsWith("/buses") ||
    location.startsWith("/pharmacies") ||
    location.startsWith("/prestataires");

  const isDiscoverActive =
    location.startsWith("/a-proximite") ||
    location.startsWith("/influenceurs") ||
    location.startsWith("/actualites") ||
    location.startsWith("/patrimoine") ||
    location.startsWith("/nature-tourisme") ||
    location.startsWith("/bons-plans") ||
    location.startsWith("/projets");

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
          <Logo locale={locale} />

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
              <SearchSuggestions
                data={suggestions.data}
                locale={locale}
                t={t}
                onClose={() => setFocused(false)}
              />
            )}
          </form>

          {/* Center Glass Pill Navigation */}
          <nav
            ref={navRef}
            aria-label={t.menu}
            className="hidden lg:flex items-center gap-[18px] h-[42px] px-[20px] rounded-full bg-white/8 border border-white/14 backdrop-blur-[10px] relative"
          >
            <Link
              href="/"
              className={`text-[13.5px] font-bold transition-colors whitespace-nowrap ${
                location === "/" ? "text-[#fcb07e]" : "text-white hover:text-[#fcb07e]"
              }`}
            >
              {t.navHome}
            </Link>

            {/* Services Dropdown (Bizerte Connect style) */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={servicesOpen}
                onClick={() => {
                  setServicesOpen((o) => !o);
                  setProfessionalsOpen(false);
                  setDiscoverOpen(false);
                }}
                className={`inline-flex items-center gap-1 text-[13.5px] font-bold transition-colors whitespace-nowrap cursor-pointer py-1 ${
                  isServicesActive || servicesOpen
                    ? "text-[#fcb07e] border-b-2 border-[#38bdf8]"
                    : "text-white hover:text-[#fcb07e]"
                }`}
              >
                <span>{t.navServices}</span>
                <ChevronDown size={14} className={`transition-transform ${servicesOpen ? "rotate-180" : ""}`} />
              </button>
              {servicesOpen && (
                <div className="absolute top-[calc(100%+12px)] start-0 w-[235px] rounded-[20px] bg-white p-2 text-[#0c1514] shadow-[0_20px_50px_rgba(12,21,20,0.22)] border border-[#dee2d6] z-50">
                  {serviceLinks.map((item) => {
                    const Icon = item.icon;
                    const active = location === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setServicesOpen(false)}
                        className={`flex items-center gap-2.5 rounded-[14px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                          active
                            ? "bg-[#eef6fb] text-[#004e89]"
                            : "text-[#0c1514] hover:bg-[#f3f8f2] hover:text-[#004e89]"
                        }`}
                      >
                        <Icon size={16} className="text-[#004e89] shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Local Professionals Dropdown (Bizerte Connect style) */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={professionalsOpen}
                onClick={() => {
                  setProfessionalsOpen((o) => !o);
                  setServicesOpen(false);
                  setDiscoverOpen(false);
                }}
                className={`inline-flex items-center gap-1 text-[13.5px] font-bold transition-colors whitespace-nowrap cursor-pointer py-1 ${
                  professionalsOpen
                    ? "text-[#fcb07e] border-b-2 border-[#38bdf8]"
                    : "text-white hover:text-[#fcb07e]"
                }`}
              >
                <span>{t.navLocalProfessionals}</span>
                <ChevronDown size={14} className={`transition-transform ${professionalsOpen ? "rotate-180" : ""}`} />
              </button>
              {professionalsOpen && (
                <div className="absolute top-[calc(100%+12px)] start-1/2 w-[250px] -translate-x-1/2 rounded-[20px] bg-white p-2 text-[#0c1514] shadow-[0_20px_50px_rgba(12,21,20,0.22)] border border-[#dee2d6] z-50">
                  {professionalLinks.map((item) => {
                    const Icon = item.icon;
                    const active = location === item.href || location.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setProfessionalsOpen(false)}
                        className={`flex items-center gap-2.5 rounded-[14px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                          active
                            ? "bg-[#eef6fb] text-[#004e89]"
                            : "text-[#0c1514] hover:bg-[#f3f8f2] hover:text-[#004e89]"
                        }`}
                      >
                        <Icon size={16} className="text-[#ff6b35] shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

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
            <Link
              href="/immobilier"
              className={`inline-flex items-center gap-1 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                location.startsWith("/immobilier") ? "text-[#fcb07e] font-bold" : "text-emerald-300 hover:text-[#fcb07e]"
              }`}
            >
              <Building2 size={14} /> {t.navRealEstate}
            </Link>

            {/* Découvrir Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={discoverOpen}
                onClick={() => {
                  setDiscoverOpen((o) => !o);
                  setServicesOpen(false);
                  setProfessionalsOpen(false);
                }}
                className={`inline-flex items-center gap-1 text-[13.5px] font-bold transition-colors whitespace-nowrap cursor-pointer py-1 ${
                  isDiscoverActive || discoverOpen
                    ? "text-[#fcb07e] border-b-2 border-[#38bdf8]"
                    : "text-sky-200 hover:text-[#fcb07e]"
                }`}
              >
                <span>{t.navDiscover}</span>
                <ChevronDown size={14} className={`transition-transform ${discoverOpen ? "rotate-180" : ""}`} />
              </button>
              {discoverOpen && (
                <div className="absolute top-[calc(100%+12px)] end-0 w-[250px] rounded-[20px] bg-white p-2 text-[#0c1514] shadow-[0_20px_50px_rgba(12,21,20,0.22)] border border-[#dee2d6] z-50">
                  {discoverLinks.map((item) => {
                    const Icon = item.icon;
                    const active = location === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDiscoverOpen(false)}
                        className={`flex items-center gap-2.5 rounded-[14px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                          active
                            ? "bg-[#eef6fb] text-[#004e89]"
                            : "text-[#0c1514] hover:bg-[#f3f8f2] hover:text-[#004e89]"
                        }`}
                      >
                        <Icon size={16} className="text-[#ff6b35] shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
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

            <Link href="/compte" aria-label="Mon compte" className="hidden sm:inline-flex h-[38px] items-center rounded-full border border-white/15 px-3 text-xs font-bold text-white hover:bg-white/10">
              {locale === "ar" ? "حسابي" : locale === "fr" ? "Mon compte" : "My account"}
            </Link>

            <button
              type="button"
              onClick={() => toast.info(t.favorites)}
              aria-label={t.favorites}
              className="hidden sm:grid size-[38px] place-items-center rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white cursor-pointer"
            >
              <img src="/figma/icon-heart.svg" alt="" className="size-[18px]" aria-hidden="true" />
            </button>

            <Link href="/panier" aria-label={`Panier (${cart.count})`} className="relative grid size-[38px] place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white">
              <img src="/figma/icon-bag.svg" alt="" className="size-[18px]" aria-hidden="true" />
              {cart.count > 0 && <span className="absolute -right-1 -top-1 grid min-w-4 h-4 place-items-center rounded-full bg-[#ff6b35] px-1 text-[10px] font-bold text-white">{cart.count}</span>}
            </Link>

            <Link
              href="/commerces"
              className="hidden sm:inline-flex items-center h-[40px] px-[18px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-xs font-bold text-white whitespace-nowrap"
            >
              {t.addBusiness}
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
                    locale={locale}
                    t={t}
                    onClose={() => {
                      setFocused(false);
                      setMenuOpen(false);
                    }}
                  />
                )}
              </form>
              <Link href="/compte" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-bold text-[#fcb07e]">
                {locale === "ar" ? "حسابي / تسجيل الدخول" : locale === "fr" ? "Mon compte / Connexion" : "My account / Sign in"}
              </Link>
              <Link href="/" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-bold text-white hover:text-[#fcb07e]">
                {t.navHome}
              </Link>
              <Link href="/commerces" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-bold text-white hover:text-[#fcb07e]">
                {t.navBusinesses}
              </Link>
              <Link href="/marketplace" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-bold text-white hover:text-[#fcb07e]">
                {t.navMarketplace}
              </Link>
              <div className="border-t border-white/10 pt-2">
                <Link
                  href="/immobilier"
                  onClick={() => setMenuOpen(false)}
                  className="py-1.5 text-sm font-bold text-emerald-300 hover:text-[#fcb07e] inline-flex items-center gap-2"
                >
                  <Building2 size={14} /> {t.navRealEstate}
                </Link>
              </div>
              <div className="border-t border-white/10 pt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/50 mb-1">{t.navServices}</p>
                <div className="grid grid-cols-2 gap-2">
                  {serviceLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className="py-1.5 text-sm font-bold text-sky-200 hover:text-[#fcb07e] inline-flex items-center gap-2"
                      >
                        <Icon size={14} /> {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
              <div className="border-t border-white/10 pt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/50 mb-1">{t.navLocalProfessionals}</p>
                <div className="grid grid-cols-2 gap-2">
                  {professionalLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="py-1.5 text-sm font-bold text-[#fcb07e] hover:text-white"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="border-t border-white/10 pt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/50 mb-1">{t.navDiscover}</p>
                <div className="grid grid-cols-2 gap-2">
                  {discoverLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className="py-1.5 text-sm font-bold text-[#fcb07e] hover:text-white inline-flex items-center gap-2"
                      >
                        <Icon size={14} /> {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Sub-navigation quick categories strip */}
      <div className="hidden border-b border-[#dee2d6] bg-[#f3f8f2] md:block">
        <div className="container flex items-center gap-6 overflow-x-auto no-scrollbar py-2.5 text-xs font-semibold text-[#5e6670]">
          <span className="flex items-center gap-1.5 text-[#004e89] font-bold shrink-0">
            <MapPin size={13} /> {t.locationLabel}
          </span>
          <Link
            href="/services-publics"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#004e89] hover:text-[#ff6b35] transition-colors shrink-0"
          >
            <Building2 size={13} /> {t.navPublicServices}
          </Link>
          <Link
            href="/prieres"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-teal-700 hover:text-[#004e89] transition-colors shrink-0"
          >
            <Moon size={13} /> {t.navPrayerTimes}
          </Link>
          <Link
            href="/pharmacies"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-emerald-700 hover:text-[#004e89] transition-colors shrink-0"
          >
            <Pill size={13} /> {t.navPharmacies}
          </Link>
          <Link
            href="/buses"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#004e89] hover:text-[#ff6b35] transition-colors shrink-0"
          >
            <Bus size={13} /> {t.navBuses}
          </Link>
          <Link
            href="/a-proximite"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#0c1514] hover:text-[#004e89] transition-colors shrink-0"
          >
            <Radio size={13} /> {t.navNearby}
          </Link>
          <Link
            href="/influenceurs"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#0c1514] hover:text-[#004e89] transition-colors shrink-0"
          >
            <Users size={13} /> {t.navInfluencers}
          </Link>
          <Link
            href="/actualites"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#0c1514] hover:text-[#004e89] transition-colors shrink-0"
          >
            <Newspaper size={13} /> {t.navNews}
          </Link>
          <Link
            href="/patrimoine"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#0c1514] hover:text-[#004e89] transition-colors shrink-0"
          >
            <Landmark size={13} /> {t.navHeritage}
          </Link>
          <Link
            href="/bons-plans"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#b84d1d] hover:text-[#004e89] transition-colors shrink-0"
          >
            <Compass size={13} /> {t.navBonsPlansPlaces}
          </Link>
          <Link
            href="/prestataires"
            className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#b84d1d] hover:text-[#004e89] transition-colors shrink-0"
          >
            <Wrench size={13} /> {t.navProviders}
          </Link>
          {TOP_CATEGORIES.map((cat) => (
            <Link
              key={cat.value}
              href={`/commerces?category=${encodeURIComponent(cat.value)}`}
              className="whitespace-nowrap hover:text-[#004e89] transition-colors"
            >
              {locale === "ar" ? cat.labelAr : locale === "fr" ? cat.labelFr : cat.labelEn}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

function SearchSuggestions({
  data,
  locale,
  t,
  onClose,
}: {
  data?: { businesses: any[]; products: any[]; services: any[] };
  locale: Locale;
  t: ReturnType<typeof getCopy>;
  onClose?: () => void;
}) {
  const [, setLocation] = useLocation();
  const nameOf = useBusinessName(locale);
  if (!data) return null;
  const rows = [
    ...data.businesses.map((item) => ({
      label: nameOf(item.name),
      meta: localizeCategory(item.category, locale) || t.navBusinesses,
      path: `/commerces/${item.slug}`,
    })),
    ...data.products.map((item) => ({
      label: item.name,
      meta: nameOf(item.storeName) || t.localProduct,
      path: `/produits/${item.slug}`,
    })),
    ...data.services.map((item) => ({
      label: item.name,
      meta: nameOf(item.businessName) || t.navServices,
      path: "/commerces",
    })),
  ].slice(0, 7);

  if (!rows.length) {
    return (
      <div className="suggestions-panel p-3 text-xs text-center text-[#5e6670]">
        {t.noSuggestions}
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
  locale = "ar",
  compact = false,
}: {
  item: any;
  t: ReturnType<typeof getCopy>;
  locale?: Locale;
  compact?: boolean;
}) {
  const displayName = useBusinessName(locale)(item.name);
  const verified = item.verification?.toLowerCase().includes("confirm");
  const media = getRestaurantMedia(item.name);
  const categoryLabel = localizeCategory(item.category, locale);
  const description = localizeField(item.description, locale, t.noData);
  const address = localizeField(item.address, locale, t.addressMissing);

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
              alt={displayName}
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c1514]/70 via-transparent to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 bg-[#1f3a5f] flex items-center justify-center">
            <span className="font-['Inter',sans-serif] font-black text-2xl text-white/90 tracking-tight px-4 text-center">
              {displayName}
            </span>
          </div>
        )}

        <span className="relative z-10 bg-white/95 text-[#0c1514] rounded-full px-3 py-1 text-[11px] font-bold truncate max-w-[180px]">
          {categoryLabel}
        </span>

        <button
          type="button"
          onClick={() => toast.success(t.addedToFavorites)}
          aria-label={t.favorites}
          className="relative z-10 size-[36px] rounded-full bg-white shadow-sm flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          <Heart size={15} className="text-[#0c1514]" />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-[20px] flex flex-col flex-1 gap-2">
        <div className="flex items-start gap-3">
          {item.logoUrl ? (
            <img
              src={item.logoUrl}
              alt={`Logo officiel de ${displayName}`}
              loading="lazy"
              className="size-12 shrink-0 rounded-xl border border-[#dee2d6] bg-white object-contain p-1.5"
              onError={(event) => { event.currentTarget.style.display = "none"; }}
            />
          ) : null}
          <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
            <h3 className="font-bold text-[18px] leading-snug text-[#0c1514] line-clamp-2">
              {displayName}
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
        </div>

        <p className="text-sm leading-relaxed text-[#5e6670] line-clamp-2">{description}</p>

        <div className="flex items-center gap-1.5 text-xs text-[#5e6670] mt-1">
          <MapPin size={13} className="shrink-0 text-[#ff6b35]" />
          <span className="line-clamp-1">{address}</span>
        </div>

        <div className="mt-auto pt-3 flex items-center gap-2">
          <Link
            href={`/commerces/${item.slug}`}
            className="flex-1 h-[44px] rounded-[12px] bg-[#0c1514] hover:bg-[#1a2b29] transition-colors !text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <span className="!text-white">{t.viewDetails}</span>
            <img src="/figma/icon-triangle.svg" alt="" className="size-[10px]" aria-hidden="true" />
          </Link>
          {item.phone && item.phone !== "Non trouvé" && (
            <a
              href={`tel:${item.phone}`}
              className="size-[44px] rounded-[12px] border border-[#dee2d6] bg-[#f3f8f2] hover:bg-[#e5efe3] transition-colors grid place-items-center text-[#0c1514]"
              aria-label={t.call}
            >
              <Phone size={16} />
            </a>
          )}
          <GoogleMapsButton
            lat={parseCoordinates(item.gps)?.lat}
            lng={parseCoordinates(item.gps)?.lng}
            query={`${displayName}, ${address}`}
            label="Maps"
            variant="outline"
            className="!h-[44px] !px-3"
          />
        </div>
      </div>
    </article>
  );
}

export function ProductCard({
  item,
  t,
  locale = "ar",
}: {
  item: any;
  t: ReturnType<typeof getCopy>;
  locale?: Locale;
}) {
  const cart = useCart();
  const hasImage =
    typeof item.image === "string" &&
    /^https?:\/\/.+\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(item.image);
  const priceLabel = localizeField(item.price, locale, t.priceMissing);
  const availabilityLabel = localizeField(item.availability, locale, t.availabilityMissing);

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
            <span className="font-bold text-[12.5px] text-[#004e89] px-3 text-center">
              {item.brand && item.brand !== "Non trouvé" ? item.brand : t.localProduct}
            </span>
          </>
        )}
        <button
          type="button"
          aria-label={t.favorites}
          onClick={(e) => {
            e.preventDefault();
            toast.success(t.addedToFavorites);
          }}
          className="absolute top-[14px] left-[14px] size-[36px] rounded-full bg-white shadow-[0_2px_6px_rgba(13,20,20,0.08)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          <img src="/figma/icon-heart-prod.svg" alt="" className="size-[16px]" aria-hidden="true" />
        </button>
      </Link>

      {/* Content */}
      <div className="p-[20px] flex flex-col gap-[6px] flex-1">
        <p className="font-['Inter',sans-serif] font-bold text-[11px] uppercase tracking-[1.4px] text-[#004e89] truncate">
          <BusinessName original={item.storeName} locale={locale} />
        </p>
        <Link href={`/produits/${item.slug}`}>
          <h3 className="font-bold text-[17px] leading-snug text-[#0c1514] line-clamp-2 min-h-[46px] hover:text-[#004e89] transition-colors">
            {item.name}
          </h3>
        </Link>
        <strong className="font-bold text-[17px] text-[#004e89] mt-1">{priceLabel}</strong>
        <p className="text-[12px] text-[#5e6670] line-clamp-1">{availabilityLabel}</p>

        <button type="button" disabled={item.stock === null} onClick={() => {
          const result = cart.add({ productId: item.id, slug: item.slug, name: item.name, image: item.image ?? null, storeName: item.storeName, price: item.price ?? null, stock: item.stock ?? null });
          if (result.ok) toast.success("Produit ajouté au panier"); else toast.error(result.message);
        }} className="mt-auto pt-2 w-full h-[44px] rounded-full bg-[#004e89] hover:bg-[#003d6b] disabled:opacity-50 transition-colors text-white font-bold text-[14px] flex items-center justify-center gap-[8px]">
          <span>{item.stock === null ? "Stock à confirmer" : t.cart}</span>
          <img src="/figma/icon-bag-prod.svg" alt="" className="size-[16px]" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export function ServiceCard({
  item,
  t,
  locale = "ar",
}: {
  item: any;
  t: ReturnType<typeof getCopy>;
  locale?: Locale;
}) {
  return (
    <article className="bg-white border border-[#dee2d6] rounded-[20px] p-4 flex items-center gap-4 shadow-[0_6px_18px_rgba(13,20,20,0.04)]">
      <div className="size-[46px] rounded-[14px] bg-[#ff6b35] text-white grid place-items-center shrink-0">
        <BriefcaseBusiness size={20} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#004e89] truncate">
          {localizeCategory(item.category, locale)}
        </p>
        <h3 className="mt-0.5 line-clamp-1 font-bold text-[#0c1514]">{item.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-sm text-[#5e6670]"><BusinessName original={item.businessName} locale={locale} /></p>
      </div>
      <span className="text-right text-xs font-bold text-[#004e89] shrink-0">
        {localizeField(item.price, locale, t.priceMissing)}
      </span>
    </article>
  );
}

export function Footer({
  t,
  locale = "ar",
}: {
  t: ReturnType<typeof getCopy>;
  locale?: Locale;
}) {
  const [email, setEmail] = useState("");
  const newsletter = trpc.catalog.subscribeNewsletter.useMutation({
    onSuccess: () => {
      toast.success(t.newsletterSuccess);
      setEmail("");
    },
    onError: () => {
      toast.error(t.newsletterError);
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
          <Logo locale={locale} />
          <p className="text-[15px] leading-[26px] text-white/65 max-w-sm">
            {t.footerText}
            <br />
            {t.footerSubText}
          </p>
        </div>

        {/* Newsletter Glass Box */}
        <div className="bg-white/5 border border-white/10 rounded-[24px] p-6 sm:p-[36px] w-full lg:w-[500px] flex flex-col items-start gap-[14px]">
          <h3 className="font-extrabold text-[26px] sm:text-[32px] text-white leading-tight">
            {t.newsletterTitle}
          </h3>
          <p className="text-[14px] text-white/65">{t.newsletterDesc}</p>
          <form
            onSubmit={handleSubmit}
            className="w-full h-[54px] rounded-full bg-white/8 border border-white/14 flex items-center gap-[8px] px-4 pe-1.5"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.newsletterPlaceholder}
              aria-label={t.newsletterPlaceholder}
              className="flex-1 min-w-0 bg-transparent text-white placeholder:text-white/50 text-[14px] outline-none"
            />
            <button
              type="submit"
              disabled={newsletter.isPending}
              className="h-[42px] px-[20px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[14px] shrink-0 cursor-pointer disabled:opacity-60"
            >
              {newsletter.isPending ? "..." : t.subscribe}
            </button>
          </form>
        </div>
      </div>

      {/* Links Bar */}
      <nav
        aria-label={t.menu}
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
          <Link href="/immobilier" className="hover:text-[#fcb07e] transition-colors">
            {t.navRealEstate}
          </Link>
        <Link href="/services-publics" className="hover:text-[#fcb07e] transition-colors">
          {t.navPublicServices}
        </Link>
        <Link href="/prieres" className="hover:text-[#fcb07e] transition-colors">
          {t.navPrayerTimes}
        </Link>
        <Link href="/pharmacies" className="hover:text-[#fcb07e] transition-colors">
          {t.navPharmacies}
        </Link>
        <Link href="/buses" className="hover:text-[#fcb07e] transition-colors">
          {t.navBuses}
        </Link>
        <Link href="/a-proximite" className="hover:text-[#fcb07e] transition-colors">
          {t.navNearby}
        </Link>
        <Link href="/influenceurs" className="hover:text-[#fcb07e] transition-colors">
          {t.navInfluencers}
        </Link>
        <Link href="/actualites" className="hover:text-[#fcb07e] transition-colors">
          {t.navNews}
        </Link>
        <Link href="/patrimoine" className="hover:text-[#fcb07e] transition-colors">
          {t.navHeritage}
        </Link>
        <Link href="/bons-plans" className="hover:text-[#fcb07e] transition-colors">
          {t.navBonsPlansPlaces}
        </Link>
        <Link href="/prestataires" className="hover:text-[#fcb07e] transition-colors">
          {t.navProviders}
        </Link>
        <Link href="/emploi" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "الشغل" : locale === "fr" ? "Emploi" : "Jobs"}
        </Link>
        <Link href="/evenements" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "الأحداث" : locale === "fr" ? "Événements" : "Events"}
        </Link>
        <Link href="/transport" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "النقل" : locale === "fr" ? "Transport" : "Transport"}
        </Link>
        <Link href="/annonces" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "إعلانات" : locale === "fr" ? "Annonces" : "Classifieds"}
        </Link>
        <Link href="/offres" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "العروض" : locale === "fr" ? "Offres" : "Offers"}
        </Link>
        <Link href="/a-propos" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "من نحن" : locale === "fr" ? "À propos" : "About"}
        </Link>
        <Link href="/contact" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "اتصل بنا" : locale === "fr" ? "Contact" : "Contact"}
        </Link>
        <Link href="/mentions-legales" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "معلومات قانونية" : locale === "fr" ? "Mentions légales" : "Legal"}
        </Link>
        <Link href="/compte" className="hover:text-[#fcb07e] transition-colors">
          {locale === "ar" ? "حسابي" : locale === "fr" ? "Mon compte" : "My account"}
        </Link>
      </nav>

      {/* Bottom Copyright */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-white/50 w-full">
        <p>{t.copyright}</p>
        <p>{t.madeFor}</p>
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
