import {
  Bus,
  CloudSun,
  ArrowLeft,
  Building2,
  ChevronDown,
  MapPin,
  Menu,
  Pill,
  ShoppingBag,
  Store,
  Tag,
  X,
  Wrench,
} from "lucide-react";
import { useRef, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Locale, localizeField } from "@/lib/i18n";
import { useLocale } from "@/components/marketplace";

/* ─── Static data localized for AR / FR / EN ─────────────────────────────── */

const partnerMarks = [
  { name: "Sahel Market", nameAr: "سوق الساحل", mark: "/figma/mark-0.svg" },
  { name: "Bleu Marine", nameAr: "بلو مارين", mark: "/figma/mark-1.svg" },
  { name: "Jebel Café", nameAr: "مقهى الجبل", mark: "/figma/mark-2.svg" },
  { name: "Olivia", nameAr: "أوليفيا", mark: "/figma/mark-3.svg" },
  { name: "Atlas Auto", nameAr: "أطلس أوتو", mark: "/figma/mark-4.svg" },
  { name: "Nour Pharma", nameAr: "صيدلية النور", mark: "/figma/mark-5.svg" },
  { name: "Dar Sidi", nameAr: "دار سيدي", mark: "/figma/mark-6.svg" },
  { name: "Médina Tech", nameAr: "المدينة تاك", mark: "/figma/mark-7.svg" },
];

const categoryEntries = [
  {
    filterKey: "Santé",
    count: { ar: "28 محل", fr: "28 lieux", en: "28 places" },
    title: { ar: "الصحة", fr: "Santé", en: "Health" },
    desc: {
      ar: "صيدليات، أطباء ومخابر قريبة منك في رأس الجبل.",
      fr: "Pharmacies, médecins et laboratoires près de vous à Ras Jebel.",
      en: "Pharmacies, doctors, and labs near you in Ras Jebel.",
    },
    icon: "/figma/icon-cat-health.svg",
  },
  {
    filterKey: "Restauration",
    count: { ar: "26 محل", fr: "26 lieux", en: "26 places" },
    title: { ar: "مطاعم وقهاوي", fr: "Restaurants & Cafés", en: "Restaurants & Cafés" },
    desc: {
      ar: "وين تاكل، تشرب قهوة ولا تتلاقى مع صحابك.",
      fr: "Où manger, prendre un café ou retrouver vos amis.",
      en: "Where to eat, grab a coffee, or meet friends.",
    },
    icon: "/figma/icon-cat-resto.svg",
  },
  {
    filterKey: "Éducation",
    count: { ar: "23 محل", fr: "23 lieux", en: "23 places" },
    title: { ar: "التعليم والتكوين", fr: "Éducation & Formation", en: "Education & Training" },
    desc: {
      ar: "مدارس، دروس خصوصية ومراكز تكوين.",
      fr: "Écoles, cours particuliers et centres de formation.",
      en: "Schools, tutoring, and training centers.",
    },
    icon: "/figma/icon-cat-edu.svg",
  },
  {
    filterKey: "Entreprises",
    count: { ar: "22 محل", fr: "22 lieux", en: "22 places" },
    title: { ar: "خدمات مهنية", fr: "Services pro", en: "Pro Services" },
    desc: {
      ar: "محاسبين، ميكانيك، كهربائية وحرفيين.",
      fr: "Comptables, mécaniciens, électriciens et artisans.",
      en: "Accountants, mechanics, electricians, and artisans.",
    },
    icon: "/figma/icon-cat-pro.svg",
  },
  {
    filterKey: "Vêtements",
    count: { ar: "18 محل", fr: "18 lieux", en: "18 places" },
    title: { ar: "اللباس والإكسسوارات", fr: "Mode & Accessoires", en: "Fashion & Accessories" },
    desc: {
      ar: "محلات الموضة، الأحذية والإكسسوارات.",
      fr: "Boutiques de mode, chaussures et accessoires.",
      en: "Fashion boutiques, shoes, and accessories.",
    },
    icon: "/figma/icon-cat-fashion.svg",
  },
  {
    filterKey: "Alimentation",
    count: { ar: "14 محل", fr: "14 lieux", en: "14 places" },
    title: { ar: "المواد الغذائية", fr: "Alimentation", en: "Groceries & Food" },
    desc: {
      ar: "عطّارة، سوبرماركت، خبز ومنتوجات محلية.",
      fr: "Épiceries, supérettes, boulangeries et produits locaux.",
      en: "Groceries, supermarkets, bakeries, and local goods.",
    },
    icon: "/figma/icon-cat-food.svg",
  },
  {
    filterKey: "Événementiel",
    count: { ar: "11 محل", fr: "11 lieux", en: "11 places" },
    title: { ar: "المناسبات والأفراح", fr: "Événements", en: "Events & Celebrations" },
    desc: {
      ar: "قاعات، حلويات، تصوير وتنظيم الحفلات.",
      fr: "Salles des fêtes, pâtisseries, photo et organisation.",
      en: "Venues, pastries, photography, and event planning.",
    },
    icon: "/figma/icon-cat-event.svg",
  },
  {
    filterKey: "Maison",
    count: { ar: "11 محل", fr: "11 lieux", en: "11 places" },
    title: { ar: "الدار والبناء", fr: "Maison & Bâtiment", en: "Home & Building" },
    desc: {
      ar: "مواد بناء، أثاث، ديكور وبريكولاج.",
      fr: "Matériaux, meubles, décoration et bricolage.",
      en: "Materials, furniture, decor, and DIY.",
    },
    icon: "/figma/icon-cat-home.svg",
  },
] as const;

const offerTabs = [
  {
    id: "fashion",
    label: { ar: "اللباس والإكسسوارات", fr: "Mode & Accessoires", en: "Fashion" },
    activeIcon: "/figma/icon-cat-fashion-white.svg",
    idleIcon: "/figma/icon-cat-fashion.svg",
  },
  {
    id: "food",
    label: { ar: "المواد الغذائية", fr: "Alimentation", en: "Food" },
    activeIcon: "/figma/icon-cat-food.svg",
    idleIcon: "/figma/icon-cat-food-dark.svg",
  },
  {
    id: "home",
    label: { ar: "الدار والبناء", fr: "Maison & Bâtiment", en: "Home" },
    activeIcon: "/figma/icon-cat-home.svg",
    idleIcon: "/figma/icon-cat-home-dark.svg",
  },
  {
    id: "event",
    label: { ar: "المناسبات والأفراح", fr: "Événements", en: "Events" },
    activeIcon: "/figma/icon-cat-event.svg",
    idleIcon: "/figma/icon-cat-event-dark.svg",
  },
] as const;

const bonsPlansData = [
  {
    brand: { ar: "دار الساحل", fr: "Maison Sahel", en: "Maison Sahel" },
    brandSub: { ar: "دار الساحل للأزياء", fr: "MAISON SAHEL", en: "MAISON SAHEL" },
    badge: { ar: "-40%", fr: "-40%", en: "-40%" },
    bg: "#5b2a4e",
    title: {
      ar: "تخفيضات حتى 40% على تشكيلة الشتاء",
      fr: "Jusqu'à -40% sur la collection d'hiver",
      en: "Up to 40% off winter collection",
    },
    dates: {
      ar: "صالح من 01/12/26 حتى 31/12/26",
      fr: "Valable du 01/12/26 au 31/12/26",
      en: "Valid from 01/12/26 to 31/12/26",
    },
  },
  {
    brand: { ar: "بلو مارين", fr: "Bleu Marine Mode", en: "Bleu Marine Mode" },
    brandSub: { ar: "بلو مارين للملابس", fr: "BLEU MARINE MODE", en: "BLEU MARINE MODE" },
    badge: { ar: "2+1", fr: "2+1", en: "2+1" },
    bg: "#1f3a5f",
    title: {
      ar: "اشري زوز قطع والثالثة بلاش",
      fr: "2 articles achetés, le 3ème offert",
      en: "Buy 2 items, get the 3rd free",
    },
    dates: {
      ar: "صالح من 01/12/26 حتى 31/12/26",
      fr: "Valable du 01/12/26 au 31/12/26",
      en: "Valid from 01/12/26 to 31/12/26",
    },
  },
  {
    brand: { ar: "أحذية الجبل", fr: "Chaussures Jebel", en: "Chaussures Jebel" },
    brandSub: { ar: "أحذية رأس الجبل", fr: "CHAUSSURES JEBEL", en: "CHAUSSURES JEBEL" },
    badge: { ar: "-25%", fr: "-25%", en: "-25%" },
    bg: "#8a5a2b",
    title: {
      ar: "تخفيض 25% على الأحذية الجلدية",
      fr: "-25% sur les chaussures en cuir",
      en: "25% off leather footwear",
    },
    dates: {
      ar: "صالح من 01/12/26 حتى 31/12/26",
      fr: "Valable du 01/12/26 au 31/12/26",
      en: "Valid from 01/12/26 to 31/12/26",
    },
  },
  {
    brand: { ar: "لينا إكسسوار", fr: "Lina Accessoires", en: "Lina Accessoires" },
    brandSub: { ar: "لينا للإكسسوارات", fr: "LINA ACCESSOIRES", en: "LINA ACCESSOIRES" },
    badge: { ar: "هدية", fr: "Cadeau", en: "Gift" },
    bg: "#b04a5a",
    title: {
      ar: "هدية مع كل شراء فوق 80 د.ت",
      fr: "Un cadeau offert dès 80 DT d'achat",
      en: "Free gift on orders over 80 DT",
    },
    dates: {
      ar: "صالح من 01/12/26 حتى 31/12/26",
      fr: "Valable du 01/12/26 au 31/12/26",
      en: "Valid from 01/12/26 to 31/12/26",
    },
  },
  {
    brand: { ar: "ركن الصغار", fr: "Kids Corner", en: "Kids Corner" },
    brandSub: { ar: "ملابس الأطفال", fr: "KIDS CORNER", en: "KIDS CORNER" },
    badge: { ar: "-30%", fr: "-30%", en: "-30%" },
    bg: "#2f6b5e",
    title: {
      ar: "تخفيض 30% على ملابس الصغار",
      fr: "-30% sur les vêtements enfants",
      en: "30% off kids clothing",
    },
    dates: {
      ar: "صالح من 01/12/26 حتى 31/12/26",
      fr: "Valable du 01/12/26 au 31/12/26",
      en: "Valid from 01/12/26 to 31/12/26",
    },
  },
];

const howItWorksSteps = [
  {
    num: "01",
    title: {
      ar: "فتّش على اللي تحتاجو",
      fr: "Recherchez ce dont vous avez besoin",
      en: "Search what you need",
    },
    desc: {
      ar: "اكتب اسم المحل، المنتوج ولا الخدمة، ولا اختار تصنيف من القائمة.",
      fr: "Tapez un commerce, un produit ou choisissez une catégorie dans la liste.",
      en: "Type a business, product, or service, or pick a category.",
    },
  },
  {
    num: "02",
    title: {
      ar: "قارن المحلات والعناوين",
      fr: "Comparez les commerces et adresses",
      en: "Compare shops & addresses",
    },
    desc: {
      ar: "شوف العناوين المتحققة، أوقات العمل، والخدمات المتوفرة في كل محل.",
      fr: "Consultez les adresses vérifiées, les horaires et les services disponibles.",
      en: "Check verified addresses, hours, and available services.",
    },
  },
  {
    num: "03",
    title: {
      ar: "اتصل ولا زور المحل",
      fr: "Appelez ou rendez-vous sur place",
      en: "Call or visit the shop",
    },
    desc: {
      ar: "اتصل مباشرة ولا افتح الخريطة باش توصل للمحل بأسرع وقت.",
      fr: "Appelez directement ou ouvrez l'itinéraire pour vous y rendre.",
      en: "Call directly or open the map to reach the shop quickly.",
    },
  },
];

const fallbackProducts = [
  {
    id: "p1",
    storeName: { ar: "مطعم دار الباي", fr: "Restaurant Dar el Bey", en: "Restaurant Dar el Bey" },
    name: { ar: "كسكسي بالقرنيط", fr: "Couscous poulpe", en: "Octopus Couscous" },
    price: { ar: "60.00 د.ت", fr: "60.00 DT", en: "60.00 DT" },
    note: {
      ar: "متوفر في القائمة العمومية وقت التحقق",
      fr: "Présent dans le menu public au moment de la vérification",
      en: "Listed on public menu at verification",
    },
  },
  {
    id: "p2",
    storeName: { ar: "مطعم دار الباي", fr: "Restaurant Dar el Bey", en: "Restaurant Dar el Bey" },
    name: { ar: "شيشة معطرّة", fr: "Chicha parfum", en: "Flavored Shisha" },
    price: { ar: "15.00 د.ت", fr: "15.00 DT", en: "15.00 DT" },
    note: {
      ar: "متوفر في القائمة العمومية وقت التحقق",
      fr: "Présent dans le menu public au moment de la vérification",
      en: "Listed on public menu at verification",
    },
  },
  {
    id: "p3",
    storeName: { ar: "كبوبي لخدمات السيارات", fr: "Kaboubi Service Auto", en: "Kaboubi Auto Service" },
    name: { ar: "شحن مكيف السيارة", fr: "Charge climatiseur auto", en: "Car AC Recharge" },
    price: { ar: "50 د.ت · عرض مؤكد", fr: "50 TND · promo à confirmer", en: "50 TND · promo" },
    note: { ar: "يتطلب التأكيد عند المحل", fr: "À confirmer", en: "To confirm" },
  },
  {
    id: "p4",
    storeName: { ar: "عقارات الأمان رأس الجبل", fr: "Immo Amen Ras Jebel", en: "Immo Amen Ras Jebel" },
    name: { ar: "شقة سكنية", fr: "Appartement", en: "Apartment" },
    price: { ar: "السعر غير متوفر", fr: "Prix non disponible", en: "Price unavailable" },
    note: { ar: "إعلان عمومي", fr: "Annonce publique", en: "Public listing" },
  },
];

/* ─── Reusable Figma Pill + Circle Arrow Button ──────────────────────────── */

function PillArrowButton({
  label,
  variant = "blue",
  onClick,
}: {
  label: string;
  variant?: "blue" | "dark";
  onClick?: () => void;
}) {
  const bg = variant === "dark" ? "bg-[#0c1514] hover:bg-[#1a2b29]" : "bg-[#004e89] hover:bg-[#003d6b]";
  const arrowSrc = variant === "dark" ? "/figma/icon-arrow-light.svg" : "/figma/icon-arrow-dark.svg";

  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center gap-[4px] cursor-pointer focus:outline-none"
    >
      <span className={`${bg} flex h-[44px] items-center rounded-[22px] px-[22px] transition-colors`}>
        <span className="font-bold text-[14px] text-white whitespace-nowrap">{label}</span>
      </span>
      <span
        className={`${bg} flex size-[44px] items-center justify-center rounded-[22px] transition-transform duration-200 group-hover:-translate-x-0.5`}
      >
        <img src={arrowSrc} alt="" className="size-[18px]" aria-hidden="true" />
      </span>
    </button>
  );
}

/* ─── Main Page Component ────────────────────────────────────────────────── */

export default function Home() {
  const { locale, setLocale, t } = useLocale();
  const [, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [professionalsOpen, setProfessionalsOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("fashion");
  const [activeStep, setActiveStep] = useState<number>(0);
  const [email, setEmail] = useState("");
  const [scrollProgress, setScrollProgress] = useState(62);
  const carouselRef = useRef<HTMLDivElement>(null);

  /* ── Data queries ── */
  const stats = trpc.catalog.stats.useQuery();
  const businesses = trpc.catalog.businesses.useQuery({ page: 1, pageSize: 6 });
  const products = trpc.catalog.products.useQuery({ page: 1, pageSize: 4 });
  const weatherQuery = trpc.catalog.weather.useQuery();

  const weather = weatherQuery.data;
  const weatherTemperature = weather?.temperature;
  const displayBusinesses = businesses.data?.items ?? [];
  const liveProducts = products.data?.items ?? [];

  /* ── Handlers ── */
  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) {
      setScrollProgress(100);
      return;
    }
    const pct = Math.min(100, Math.max(25, Math.round((Math.abs(el.scrollLeft) / max) * 75 + 25)));
    setScrollProgress(pct);
  };

  const scrollCarouselNext = () => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: locale === "ar" ? -304 : 304, behavior: "smooth" });
  };

  const newsletter = trpc.catalog.subscribeNewsletter.useMutation({
    onSuccess: () => {
      toast.success(t.newsletterSuccess);
      setEmail("");
    },
    onError: () => {
      toast.error(t.newsletterError);
    },
  });

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    newsletter.mutate({ email: email.trim() });
  };

  const weatherCondition = weather
    ? locale === "ar"
      ? weather.conditionAr
      : locale === "fr"
        ? weather.conditionFr
        : weather.conditionEn
    : locale === "ar"
      ? "مشمس نسبياً"
      : "Partly cloudy";

  return (
    <div
      className="bg-white text-[#0c1514] flex flex-col items-start w-full overflow-x-hidden font-['Noto_Sans_Arabic','Inter',sans-serif]"
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      {/* ════════════════════════════════════════════════════════════════════
          ZONE 1 & 2 · HEADER + HERO (with BizerteConnect Weather & Pharmacies Dock)
      ════════════════════════════════════════════════════════════════════ */}
      <section
        className="relative w-full min-h-[820px] lg:min-h-[880px] overflow-hidden shrink-0 flex flex-col"
        aria-label={t.navHome}
      >
        {/* Background Photo */}
        <img
          src="/figma/hero.png"
          alt={t.weatherCity}
          className="absolute inset-0 size-full object-cover pointer-events-none"
        />

        {/* Layered Readability Overlays */}
        <div className="absolute inset-0 bg-[rgba(13,20,20,0.42)]" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-gradient-to-l from-[rgba(12,21,20,0.78)] via-[rgba(12,21,20,0.22)] via-[55%] to-[rgba(12,21,20,0)]"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[rgba(12,21,20,0.92)] via-[rgba(12,21,20,0.34)] via-[45%] to-[rgba(12,21,20,0)]"
          aria-hidden="true"
        />
        <div
          className="absolute top-0 left-0 right-0 h-[200px] bg-gradient-to-b from-[rgba(12,21,20,0.75)] to-[rgba(12,21,20,0)]"
          aria-hidden="true"
        />

        {/* ── HEADER ── */}
        <header
          role="banner"
          className="relative z-20 flex h-[88px] w-full items-center justify-between px-5 sm:px-8 lg:px-[48px]"
        >
          {/* Brand / Logo */}
          <a href="/" className="flex items-center gap-[10px] shrink-0" aria-label={t.navHome}>
            <div className="relative size-[52px] rounded-[12px] overflow-hidden shrink-0">
              <img src="/figma/logo.png" alt="Ras Jebel Digital" className="size-full object-cover" />
            </div>
            <div
              className="flex flex-col items-start font-['Inter',sans-serif] font-bold leading-normal whitespace-nowrap"
              dir="ltr"
            >
              <span className="text-[12px] text-[#fcb07e] tracking-[2px]">
                {locale === "ar" ? "رأس الجبل" : "RAS JEBEL"}
              </span>
              <span className="text-[15px] text-white tracking-[1.5px]">DIGITAL</span>
            </div>
          </a>

          {/* Center Glass Pill Navigation (including Pharmacies button) */}
          <nav
            aria-label={t.menu}
            className="hidden lg:flex items-center gap-[18px] h-[44px] px-[28px] rounded-full bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.14)] backdrop-blur-[10px]"
          >
            <a href="#home" className="text-[14px] font-bold text-[#fcb07e] whitespace-nowrap">
              {t.navHome}
            </a>

            <div className="relative">
              <button
                type="button"
                aria-expanded={servicesOpen}
                onClick={() => {
                  setServicesOpen((open) => !open);
                  setProfessionalsOpen(false);
                  setDiscoverOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[14px] font-bold text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t.navServices}</span>
                <ChevronDown size={14} className={`transition-transform ${servicesOpen ? "rotate-180" : ""}`} />
              </button>
              {servicesOpen && (
                <div className="absolute top-[calc(100%+14px)] start-0 w-[235px] rounded-[20px] bg-white p-2 text-[#0c1514] shadow-[0_20px_50px_rgba(12,21,20,0.22)] border border-[#dee2d6] z-50">
                  {[
                    { href: "/services-publics", label: t.navPublicServices },
                    { href: "/prieres", label: t.navPrayerTimes },
                    { href: "/buses", label: t.navBuses },
                    { href: "/pharmacies", label: t.navPharmacies },
                    { href: "/pharmacies#weather", label: t.navWeather },
                  ].map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setServicesOpen(false);
                        setLocation(item.href);
                      }}
                      className="flex w-full items-center rounded-[14px] px-3.5 py-2.5 text-sm font-semibold text-[#0c1514] hover:bg-[#f3f8f2] hover:text-[#004e89] transition-colors text-start"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={professionalsOpen}
                onClick={() => {
                  setProfessionalsOpen((open) => !open);
                  setServicesOpen(false);
                  setDiscoverOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[14px] font-bold text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t.navLocalProfessionals}</span>
                <ChevronDown size={14} className={`transition-transform ${professionalsOpen ? "rotate-180" : ""}`} />
              </button>
              {professionalsOpen && (
                <div className="absolute top-[calc(100%+14px)] start-1/2 w-[250px] -translate-x-1/2 rounded-[20px] bg-white p-2 text-[#0c1514] shadow-[0_20px_50px_rgba(12,21,20,0.22)] border border-[#dee2d6] z-50">
                  {[
                    { href: "/commerces", label: t.navUsefulPlaces },
                    { href: "/prestataires", label: t.navServicesArtisans },
                  ].map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setProfessionalsOpen(false);
                        setLocation(item.href);
                      }}
                      className="flex w-full items-center rounded-[14px] px-3.5 py-2.5 text-sm font-semibold text-[#0c1514] hover:bg-[#f3f8f2] hover:text-[#004e89] transition-colors text-start"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              className="text-[14px] font-medium text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.navBusinesses}
            </button>
            <button
              type="button"
              onClick={() => setLocation("/marketplace")}
              className="text-[14px] font-medium text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.navMarketplace}
            </button>
            <button
              type="button"
              onClick={() => setLocation("/immobilier")}
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-emerald-300 hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Building2 size={14} />
              <span>{t.navRealEstate}</span>
            </button>

            <div className="relative">
              <button
                type="button"
                aria-expanded={discoverOpen}
                onClick={() => {
                  setDiscoverOpen((open) => !open);
                  setServicesOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[14px] font-bold text-sky-200 hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t.navDiscover}</span>
                <ChevronDown size={14} className={`transition-transform ${discoverOpen ? "rotate-180" : ""}`} />
              </button>
              {discoverOpen && (
                <div className="absolute top-[calc(100%+14px)] end-0 w-[250px] rounded-[20px] bg-white p-2 text-[#0c1514] shadow-[0_20px_50px_rgba(12,21,20,0.22)] border border-[#dee2d6] z-50">
                  {[
                    { href: "/patrimoine", label: t.navHeritage },
                    { href: "/nature-tourisme", label: t.navNatureTourism },
                    { href: "/buses", label: t.navBuses },
                    { href: "/prestataires", label: t.navProviders },
                  ].map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setDiscoverOpen(false);
                        setLocation(item.href);
                      }}
                      className="flex w-full items-center rounded-[14px] px-3.5 py-2.5 text-sm font-semibold text-[#0c1514] hover:bg-[#f3f8f2] hover:text-[#004e89] transition-colors text-start"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Actions: Language Switcher + Favorites + CTA */}
          <div className="flex items-center gap-[10px] lg:gap-[14px] shrink-0">
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              aria-label={t.language}
              className="h-[40px] rounded-full bg-[rgba(255,255,255,0.12)] border border-[rgba(255,255,255,0.25)] px-3.5 text-xs font-bold text-white outline-none cursor-pointer backdrop-blur-md"
            >
              <option value="ar" className="text-[#0c1514]">عربي</option>
              <option value="fr" className="text-[#0c1514]">FR</option>
              <option value="en" className="text-[#0c1514]">EN</option>
            </select>

            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              aria-label={t.favorites}
              className="hidden sm:grid size-[38px] place-items-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <img src="/figma/icon-heart.svg" alt="" className="size-[22px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              className="bg-[#004e89] hover:bg-[#003d6b] transition-colors h-[42px] lg:h-[46px] px-[18px] lg:px-[24px] rounded-full text-[13.5px] lg:text-[14.5px] font-bold text-white whitespace-nowrap cursor-pointer"
            >
              {t.addBusiness}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={t.menu}
              aria-expanded={menuOpen}
              className="lg:hidden grid size-[40px] place-items-center rounded-xl bg-white/10 border border-white/20 text-white cursor-pointer"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {menuOpen && (
          <nav
            aria-label={t.menu}
            className="lg:hidden relative z-30 mx-5 mt-2 p-4 rounded-2xl bg-[#0c1514]/95 border border-white/15 backdrop-blur-md flex flex-col gap-3 text-white text-[15px] font-medium"
          >
            <a href="#home" onClick={() => setMenuOpen(false)} className="text-[#fcb07e] font-bold py-1">
              {t.navHome}
            </a>
            <div className="border-t border-white/10 pt-2">
              <p className="mb-1 text-xs font-bold text-white/50">{t.navServices}</p>
              {[
                { href: "/buses", label: t.navBuses },
                { href: "/pharmacies", label: t.navPharmacies },
                { href: "/pharmacies#weather", label: t.navWeather },
                { href: "/prieres", label: t.navPrayerTimes },
                { href: "/services-publics", label: t.navPublicServices },
              ].map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setLocation(item.href);
                  }}
                  className="block w-full text-start py-1.5 text-sm"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="border-t border-white/10 pt-2">
              <p className="mb-1 text-xs font-bold text-white/50">{t.navLocalProfessionals}</p>
              {[
                { href: "/commerces", label: t.navUsefulPlaces },
                { href: "/prestataires", label: t.navServicesArtisans },
              ].map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setLocation(item.href);
                  }}
                  className="block w-full text-start py-1.5 text-sm"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setLocation("/commerces")} className="text-start py-1">
              {t.navBusinesses}
            </button>
            <button type="button" onClick={() => setLocation("/marketplace")} className="text-start py-1">
              {t.navMarketplace}
            </button>
            <button
              type="button"
              onClick={() => setLocation("/immobilier")}
              className="text-start py-1 text-emerald-300 font-bold inline-flex items-center gap-2"
            >
              <Building2 size={15} /> {t.navRealEstate}
            </button>
            <a href="#categories" onClick={() => setMenuOpen(false)} className="py-1 text-sky-200 font-bold">
              {t.navDiscover}
            </a>
          </nav>
        )}

        {/* ── HERO CONTENT ── */}
        <div
          id="home"
          className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-5 pt-10 pb-8 max-w-[1251px] mx-auto w-full"
        >
          <>
          {/* Top Row: Eyebrow + Live Ras Jebel Weather Badge (like Bizerte Connect) */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={
                weather?.sourceUrl ??
                "https://www.lachainemeteo.com/meteo-tunisie/ville-45693/previsions-meteo-ras-jebel-aujourdhui"
              }
              target="_blank"
              rel="noreferrer"
              title={t.weatherViewFull}
              className="inline-flex items-center gap-2 px-3.5 py-[5px] rounded-full bg-[rgba(255,255,255,0.12)] hover:bg-[rgba(255,255,255,0.2)] border border-[rgba(255,255,255,0.3)] backdrop-blur-md text-white transition-colors"
            >
              <CloudSun size={16} className="text-[#fcb07e]" />
              <span className="font-['Inter',sans-serif] font-extrabold text-[13px]">
                {weather ? `${weather.temperature}°C` : "17°C"}
              </span>
              <span className="text-xs text-white/85">{t.weatherCity}</span>
              <span className="hidden sm:inline text-[11px] text-[#fcb07e]">· {weatherCondition}</span>
            </a>
          </div>

          <div className="h-[18px]" />
          </>

          {/* Headline */}
          <h1 className="font-extrabold text-[44px] sm:text-[64px] lg:text-[84px] leading-[1.18] lg:leading-[104px] tracking-tight">
            <span className="block text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.25)]">
              {t.heroTitleTop}
            </span>
            <span className="block text-[#fcb07e]">{t.heroTitleAccent}</span>
          </h1>

          <div className="h-[12px]" />

          {/* Subtitle */}
          <p className="text-[16px] sm:text-[19px] text-[rgba(255,255,255,0.84)] max-w-[660px] leading-relaxed">
            {t.heroText}
          </p>

          <div className="h-[28px]" />

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-[12px]">
            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              className="flex items-center gap-[10px] h-[52px] px-[24px] rounded-[14px] bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[15px] shadow-[0_10px_30px_rgba(240,247,140,0.28)] cursor-pointer"
            >
              <span>{t.exploreBusinesses}</span>
              <img src="/figma/icon-arrow.svg" alt="" className="size-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setLocation("/marketplace")}
              className="flex items-center gap-[10px] h-[52px] px-[22px] rounded-[14px] bg-[rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.16)] transition-colors border border-[rgba(255,255,255,0.5)] backdrop-blur-[10px] text-white font-bold text-[15px] cursor-pointer"
            >
              <span>{t.exploreProducts}</span>
              <img src="/figma/icon-bag.svg" alt="" className="size-[18px]" aria-hidden="true" />
            </button>

          </div>

          {/* ── Quick Services Dock (Bizerte Connect style) ── */}
          <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 w-full max-w-[1180px]">
            <a
              href="#offers"
              className="rounded-[16px] bg-white/10 hover:bg-white/18 border border-white/18 backdrop-blur-md p-4 flex items-center gap-3 text-start transition-colors"
            >
              <span className="size-10 rounded-xl bg-[#004e89] text-white grid place-items-center shrink-0">
                <Tag size={18} />
              </span>
              <div className="min-w-0">
                <strong className="block text-sm font-bold text-white truncate">
                  {t.offersHeading}
                </strong>
                <span className="block text-xs text-white/75 truncate">{t.promotions}</span>
              </div>
              <ArrowLeft size={20} className="shrink-0 text-[#39bdf8]" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setLocation("/pharmacies")}
              className="rounded-[16px] bg-white/10 hover:bg-white/18 border border-white/18 backdrop-blur-md p-4 flex items-center gap-3 text-start transition-colors cursor-pointer"
            >
              <span className="size-10 rounded-xl bg-emerald-600 text-white grid place-items-center shrink-0">
                <Pill size={18} />
              </span>
              <div className="min-w-0">
                <strong className="block text-sm font-bold text-white truncate">
                  {t.navPharmacies}
                </strong>
                <span className="block text-xs text-emerald-200 truncate">
                  {t.pharmaciesDockSubtitle}
                </span>
              </div>
              <ArrowLeft size={20} className="shrink-0 text-[#39bdf8]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setLocation("/buses")}
              className="rounded-[16px] bg-white/10 hover:bg-white/18 border border-white/18 backdrop-blur-md p-4 flex items-center gap-3 text-start transition-colors cursor-pointer"
            >
              <span className="size-10 rounded-xl bg-sky-600 text-white grid place-items-center shrink-0">
                <Bus size={18} />
              </span>
              <div className="min-w-0">
                <strong className="block text-sm font-bold text-white truncate">
                  {t.navBuses}
                </strong>
                <span className="block text-xs text-sky-200 truncate">
                  {t.busesDockSubtitle}
                </span>
              </div>
              <ArrowLeft size={20} className="shrink-0 text-[#39bdf8]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setLocation("/prestataires")}
              aria-label={locale === "ar" ? "مقدّم خدمات" : locale === "fr" ? "Prestataires de services" : "Service providers"}
              className="rounded-[16px] bg-white/10 hover:bg-white/18 border border-white/18 backdrop-blur-md p-4 flex items-center gap-3 text-start transition-colors cursor-pointer"
            >
              <span className="size-10 rounded-xl bg-[#ffb347] text-[#0c1514] grid place-items-center shrink-0">
                <Wrench size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <strong className="block text-sm font-bold text-white truncate">
                  {locale === "ar" ? "مقدّم خدمات" : locale === "fr" ? "Prestataires" : "Service providers"}
                </strong>
                <span className="block text-xs text-white/75 truncate">
                  {locale === "ar" ? "حرفيين تثق فيهم" : locale === "fr" ? "Des artisans de confiance" : "Trusted professionals"}
                </span>
              </div>
              <ArrowLeft size={20} className="shrink-0 text-[#39bdf8]" aria-hidden="true" />
            </button>

            {false && <a
              href={
                weather?.sourceUrl ??
                "https://www.lachainemeteo.com/meteo-tunisie/ville-45693/previsions-meteo-ras-jebel-aujourdhui"
              }
              target="_blank"
              rel="noreferrer"
              className="rounded-[16px] bg-white/10 hover:bg-white/18 border border-white/18 backdrop-blur-md p-4 flex items-center gap-3 text-start transition-colors"
            >
              <span className="size-10 rounded-xl bg-[#ff6b35] text-white grid place-items-center shrink-0">
                <CloudSun size={18} />
              </span>
              <div className="min-w-0">
                <strong className="block text-sm font-bold text-white truncate">
                  {weatherTemperature != null ? `${weatherTemperature}°C · ${t.weatherCity}` : t.weatherTitle}
                </strong>
                <span className="block text-xs text-white/75 truncate">{weatherCondition}</span>
              </div>
            </a>}

            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              className="col-span-2 md:col-span-1 rounded-[16px] bg-white/10 hover:bg-white/18 border border-white/18 backdrop-blur-md p-4 flex items-center gap-3 text-start transition-colors cursor-pointer"
            >
              <span className="size-10 rounded-xl bg-[#fcb07e] text-[#0c1514] grid place-items-center shrink-0">
                <Store size={18} />
              </span>
              <div className="min-w-0">
                <strong className="block text-sm font-bold text-white truncate">
                  {t.navBusinesses}
                </strong>
                <span className="block text-xs text-white/75 truncate">{t.locationLabel}</span>
              </div>
              <ArrowLeft size={20} className="shrink-0 text-[#39bdf8]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scroll Indicator */}
        <a
          href="#partners"
          className="relative z-10 pb-6 flex flex-col items-center gap-[4px] opacity-90 hover:opacity-100 transition-opacity"
        >
          <div className="flex items-center gap-[8px]">
            <span className="text-[13px] font-medium text-[rgba(255,255,255,0.85)] whitespace-nowrap">
              {t.scrollMore}
            </span>
            <img src="/figma/icon-mouse.svg" alt="" className="size-[20px]" aria-hidden="true" />
          </div>
          <img src="/figma/icon-chevron-down.svg" alt="" className="size-[14px]" aria-hidden="true" />
        </a>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 3 · PARTNERS MARQUEE
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="partners"
        aria-label={t.partnersTitle}
        className="w-full bg-white border-b border-[#dee2d6] py-[56px] flex flex-col items-center gap-[28px] overflow-hidden"
      >
        <div className="flex items-center gap-[12px] px-4">
          <span className="h-px w-[48px] bg-[#dee2d6]" aria-hidden="true" />
          <p className="text-[14px] font-medium text-[#5e6670] text-center">{t.partnersTitle}</p>
          <span className="h-px w-[48px] bg-[#dee2d6]" aria-hidden="true" />
        </div>

        <div className="relative h-[60px] w-full overflow-hidden flex items-center" dir="ltr">
          <div className="figma-marquee-track">
            {[...partnerMarks, ...partnerMarks].map((partner, idx) => (
              <div
                key={`${partner.name}-${idx}`}
                className="flex items-center gap-[10px] opacity-55 hover:opacity-90 transition-opacity shrink-0"
              >
                <img src={partner.mark} alt="" className="size-[30px]" aria-hidden="true" />
                <span className="font-extrabold text-[21px] text-[#0c1514] tracking-[-0.5px] whitespace-nowrap">
                  {locale === "ar" ? partner.nameAr : partner.name}
                </span>
              </div>
            ))}
          </div>

          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-[120px] lg:w-[220px] bg-gradient-to-r from-white to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-[120px] lg:w-[220px] bg-gradient-to-l from-white to-transparent"
            aria-hidden="true"
          />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 4 · CATEGORIES GRID (4×2)
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="categories"
        aria-labelledby="cat-heading"
        className="w-full bg-white px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[120px] flex flex-col gap-[56px]"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
          <div className="flex flex-col items-start gap-[20px]">
            <span className="inline-flex items-center px-[16px] py-[6px] rounded-full border border-[#0c1514] text-[14px] font-medium text-[#0c1514]">
              {t.categories}
            </span>
            <h2
              id="cat-heading"
              className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
            >
              {t.categoriesHeading1}
              <br />
              {t.categoriesHeading2}
            </h2>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-[20px]">
            <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[430px]">
              {t.categoriesIntro}
            </p>
            <PillArrowButton label={t.viewAll} onClick={() => setLocation("/commerces")} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[24px] w-full">
          {categoryEntries.map((cat) => (
            <article
              key={cat.filterKey}
              className="bg-[#f3f8f2] rounded-[20px] h-[316px] pt-[28px] px-[24px] pb-[24px] flex flex-col items-start transition-transform duration-200 hover:-translate-y-1"
            >
              <div className="flex items-start justify-between w-full">
                <div className="bg-[#ff6b35] size-[56px] rounded-[14px] flex items-center justify-center shrink-0">
                  <img src={cat.icon} alt="" className="size-[28px]" aria-hidden="true" />
                </div>
                <span className="bg-white border border-[#dee2d6] rounded-full px-[10px] py-[4px] text-[12px] font-medium text-[#5e6670]">
                  {cat.count[locale]}
                </span>
              </div>

              <div className="h-[24px]" />

              <h3 className="font-bold text-[24px] text-[#0c1514] leading-snug">
                {cat.title[locale]}
              </h3>

              <div className="h-[10px]" />

              <p className="text-[14px] leading-[23px] text-[#5e6670] line-clamp-2">
                {cat.desc[locale]}
              </p>

              <div className="flex-1" />

              <PillArrowButton
                label={t.enterPage}
                onClick={() =>
                  cat.filterKey === "Santé"
                    ? setLocation(`/commerces?category=${encodeURIComponent(cat.filterKey)}`)
                    : setLocation(`/commerces?category=${encodeURIComponent(cat.filterKey)}`)
                }
              />
            </article>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 5 · BONS PLANS CAROUSEL
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="offers"
        aria-labelledby="offers-heading"
        className="w-full bg-[#f3f8f2] px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[110px] flex flex-col gap-[40px]"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
          <div className="flex flex-col items-start gap-[20px]">
            <span className="inline-flex items-center px-[16px] py-[6px] rounded-full border border-[#0c1514] text-[14px] font-medium text-[#0c1514]">
              {t.offersEyebrow}
            </span>
            <h2
              id="offers-heading"
              className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
            >
              {t.offersHeading}
            </h2>
          </div>

          <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[430px]">{t.offersIntro}</p>
        </div>

        <div
          className="flex flex-wrap items-center gap-[12px] w-full"
          role="tablist"
          aria-label={t.promotions}
        >
          {offerTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-[10px] h-[50px] px-[20px] rounded-full border-[1.5px] transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#004e89] border-[#004e89] text-white"
                    : "bg-white border-[#0c1514] text-[#0c1514] hover:bg-white/80"
                }`}
              >
                <img
                  src={isActive ? tab.activeIcon : tab.idleIcon}
                  alt=""
                  className="size-[22px]"
                  aria-hidden="true"
                />
                <span className="font-bold text-[14.5px] whitespace-nowrap">
                  {tab.label[locale]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full">
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="flex gap-[24px] overflow-x-auto no-scrollbar pb-2 scroll-smooth"
          >
            {bonsPlansData.map((offer, idx) => {
              const matchedBusiness = displayBusinesses[idx];
              return (
                <article
                  key={offer.brand.fr}
                  className="w-[280px] shrink-0 bg-white border border-[#dee2d6] rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(13,20,20,0.06)] flex flex-col"
                >
                  <div
                    className="relative h-[150px] w-full flex items-center justify-center px-4"
                    style={{ backgroundColor: offer.bg }}
                  >
                    <span className="font-black text-[28px] leading-[34px] text-white text-center tracking-[-0.5px]">
                      {offer.brand[locale]}
                    </span>
                    <span className="absolute top-[14px] left-[14px] bg-[#004e89] text-white rounded-full px-[10px] py-[4px] font-extrabold text-[13px]">
                      {offer.badge[locale]}
                    </span>
                  </div>

                  <div className="p-[20px] flex flex-col items-center text-center gap-[10px] flex-1">
                    <small className="font-bold text-[13px] text-[#0c1514] tracking-[1px]">
                      {offer.brandSub[locale]}
                    </small>
                    <h3 className="font-bold text-[20px] leading-[28px] text-[#0c1514] h-[56px] flex items-center justify-center line-clamp-2">
                      {offer.title[locale]}
                    </h3>
                    <p className="text-[12.5px] text-[#5e6670]">{offer.dates[locale]}</p>

                    <div className="h-[6px]" />

                    <button
                      type="button"
                      onClick={() =>
                        matchedBusiness?.slug
                          ? setLocation(`/commerces/${matchedBusiness.slug}`)
                          : setLocation("/commerces")
                      }
                      className="mt-auto w-full h-[48px] rounded-[12px] bg-[#0c1514] hover:bg-[#1a2b29] transition-colors text-white font-bold text-[14px] flex items-center justify-center gap-[8px] cursor-pointer"
                    >
                      <span>{t.viewDetails}</span>
                      <img src="/figma/icon-triangle.svg" alt="" className="size-[10px]" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <button
            type="button"
            onClick={scrollCarouselNext}
            aria-label={t.nextOffer}
            className="hidden md:flex items-center justify-center absolute left-[-27px] top-[127px] size-[54px] rounded-full bg-white border border-[#dee2d6] shadow-[0_6px_18px_rgba(13,20,20,0.12)] hover:scale-105 transition-transform cursor-pointer"
          >
            <img src="/figma/icon-chevron-slider.svg" alt="" className="size-[22px]" aria-hidden="true" />
          </button>
        </div>

        <div className="w-full h-[4px] bg-[#dee2d6] rounded-[2px] overflow-hidden relative">
          <div
            className="h-full bg-[#004e89] rounded-[2px] transition-all duration-300"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 6 · MISSION SPLIT BANNER
      ════════════════════════════════════════════════════════════════════ */}
      <section className="w-full grid grid-cols-1 lg:grid-cols-2" aria-label={t.missionTitle1}>
        <div className="bg-[#fcb07e] flex flex-col justify-center items-start gap-[24px] px-6 sm:px-12 lg:ps-[108px] lg:pe-[72px] py-16 lg:py-[80px] min-h-[420px] lg:h-[520px]">
          <h2 className="font-extrabold text-[34px] sm:text-[42px] lg:text-[46px] leading-[1.26] text-[#0c1514]">
            {t.missionTitle1}
            <br />
            {t.missionTitle2}
          </h2>
          <p className="text-[16px] leading-[28px] text-[#2f3735] max-w-[520px]">{t.missionDesc}</p>
          <PillArrowButton
            label={t.learnMoreUs}
            variant="dark"
            onClick={() => setLocation("/commerces")}
          />
        </div>

        <div className="relative h-[320px] lg:h-[520px] w-full overflow-hidden">
          <img
            src="/figma/marche-local.png"
            alt={t.weatherCity}
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 7 · HOW IT WORKS / TRANSPARENCY
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="about"
        aria-labelledby="about-heading"
        className="w-full bg-white px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[120px] flex flex-col gap-[56px]"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#dee2d6] pb-[56px] w-full">
          <h2
            id="about-heading"
            className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
          >
            {t.howHeading1}
            <br />
            {t.howHeading2}
          </h2>
          <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[430px]">{t.howIntro}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-[56px] items-center w-full">
          <div className="flex flex-col gap-[28px]">
            {howItWorksSteps.map((step, index) => {
              const isActive = activeStep === index;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(index)}
                  className="flex items-start gap-[24px] text-start cursor-pointer group focus:outline-none"
                >
                  <span
                    className={`px-[12px] py-[4px] rounded-full font-['Inter',sans-serif] font-medium text-[14px] shrink-0 transition-colors ${
                      isActive
                        ? "bg-[#004e89] text-white"
                        : "bg-[#fee7d4] text-[#004e89] group-hover:bg-[#fdd4b2]"
                    }`}
                  >
                    {step.num}
                  </span>
                  <div className="flex flex-col gap-[10px]">
                    <h3
                      className={`font-bold text-[24px] sm:text-[30px] leading-snug transition-colors ${
                        isActive ? "text-[#0c1514]" : "text-[#a3a9a2] group-hover:text-[#5e6670]"
                      }`}
                    >
                      {step.title[locale]}
                    </h3>
                    {isActive && (
                      <p className="text-[15px] leading-[25px] text-[#5e6670] max-w-[420px]">
                        {step.desc[locale]}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="relative h-[280px] sm:h-[380px] w-full rounded-[20px] overflow-hidden">
            <img
              src="/figma/etape.png"
              alt={t.howHeading1}
              className="absolute inset-0 size-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 8 · POPULAR PRODUCTS
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="products"
        aria-labelledby="products-heading"
        className="w-full bg-white px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[120px] flex flex-col gap-[48px]"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
          <div className="flex flex-col items-start gap-[16px]">
            <h2
              id="products-heading"
              className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
            >
              {t.products}
            </h2>
            <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[520px]">
              {t.productsSubtitle}
            </p>
          </div>

          <PillArrowButton label={t.viewAllProducts} onClick={() => setLocation("/marketplace")} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[12px] w-full">
          {liveProducts.length
            ? liveProducts.map((item: any) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#dee2d6] rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(13,20,20,0.05)] flex flex-col"
                >
                  <div className="relative h-[210px] w-full bg-[#ebe9e9] flex flex-col items-center justify-center gap-[8px] overflow-hidden">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="size-full object-cover" />
                    ) : (
                      <>
                        <img src="/figma/icon-tag.svg" alt="" className="size-[30px]" aria-hidden="true" />
                        <span className="font-bold text-[12.5px] text-[#004e89]">
                          {t.localProduct}
                        </span>
                      </>
                    )}
                    <button
                      type="button"
                      aria-label={t.favorites}
                      onClick={() => toast.success(t.addedToFavorites)}
                      className="absolute top-[16px] left-[16px] size-[38px] rounded-full bg-white shadow-[0_2px_6px_rgba(13,20,20,0.08)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                    >
                      <img src="/figma/icon-heart-prod.svg" alt="" className="size-[17px]" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="p-[20px] pb-[22px] flex flex-col items-start gap-[6px] flex-1">
                    <small className="font-bold text-[11px] text-[#004e89] tracking-[1.2px] uppercase truncate w-full">
                      {item.storeName ?? t.merchant}
                    </small>
                    <h3 className="font-bold text-[18px] text-[#0c1514] min-h-[50px] line-clamp-2">
                      {item.name}
                    </h3>
                    <strong className="font-bold text-[18px] leading-[26px] text-[#004e89]">
                      {localizeField(item.price, locale, t.priceMissing)}
                    </strong>
                    <p className="text-[12px] text-[#5e6670] truncate w-full">
                      {localizeField(item.availability, locale, t.publicNote)}
                    </p>

                    <div className="h-[10px]" />

                    <button
                      type="button"
                      onClick={() =>
                        item.slug ? setLocation(`/produits/${item.slug}`) : setLocation("/marketplace")
                      }
                      className="mt-auto w-full h-[46px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[14.5px] flex items-center justify-center gap-[8px] cursor-pointer"
                    >
                      <span>{t.cart}</span>
                      <img src="/figma/icon-bag-prod.svg" alt="" className="size-[17px]" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))
            : fallbackProducts.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#dee2d6] rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(13,20,20,0.05)] flex flex-col"
                >
                  <div className="relative h-[210px] w-full bg-[#ebe9e9] flex flex-col items-center justify-center gap-[8px] overflow-hidden">
                    <img src="/figma/icon-tag.svg" alt="" className="size-[30px]" aria-hidden="true" />
                    <span className="font-bold text-[12.5px] text-[#004e89]">{t.localProduct}</span>
                    <button
                      type="button"
                      aria-label={t.favorites}
                      onClick={() => toast.success(t.addedToFavorites)}
                      className="absolute top-[16px] left-[16px] size-[38px] rounded-full bg-white shadow-[0_2px_6px_rgba(13,20,20,0.08)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                    >
                      <img src="/figma/icon-heart-prod.svg" alt="" className="size-[17px]" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="p-[20px] pb-[22px] flex flex-col items-start gap-[6px] flex-1">
                    <small className="font-bold text-[11px] text-[#004e89] tracking-[1px] truncate w-full">
                      {item.storeName[locale]}
                    </small>
                    <h3 className="font-bold text-[18px] text-[#0c1514] min-h-[50px] line-clamp-2">
                      {item.name[locale]}
                    </h3>
                    <strong className="font-bold text-[18px] leading-[26px] text-[#004e89]">
                      {item.price[locale]}
                    </strong>
                    <p className="text-[12px] text-[#5e6670] truncate w-full">{item.note[locale]}</p>

                    <div className="h-[10px]" />

                    <button
                      type="button"
                      onClick={() => setLocation("/marketplace")}
                      className="mt-auto w-full h-[46px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[14.5px] flex items-center justify-center gap-[8px] cursor-pointer"
                    >
                      <span>{t.cart}</span>
                      <img src="/figma/icon-bag-prod.svg" alt="" className="size-[17px]" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 9 · FULLSCREEN MERCHANT CTA
      ════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label={t.merchantCta1}
        className="relative w-full h-[460px] lg:h-[540px] overflow-hidden flex items-center"
      >
        <img
          src="/figma/hero.png"
          alt=""
          className="absolute inset-0 size-full object-cover pointer-events-none"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-[rgba(13,20,20,0.62)]" aria-hidden="true" />

        <div className="relative z-10 px-5 sm:px-10 lg:px-[108px] flex flex-col items-start gap-[24px] max-w-[840px]">
          <h2 className="font-extrabold text-[34px] sm:text-[44px] lg:text-[54px] leading-[1.26] text-white">
            {t.merchantCta1}
            <br />
            {t.merchantCta2}
          </h2>
          <p className="text-[16px] sm:text-[17px] leading-[28px] text-[rgba(255,255,255,0.82)] max-w-[620px]">
            {t.merchantCtaDesc}
          </p>
          <PillArrowButton label={t.registerFree} onClick={() => setLocation("/commerces")} />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 10 · TRUST & STATS + DARK CTA BANNER
      ════════════════════════════════════════════════════════════════════ */}
      <section
        aria-labelledby="stats-heading"
        className="w-full bg-white px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[120px] flex flex-col gap-[80px]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-[64px] items-center w-full">
          <div className="flex flex-col items-start gap-[24px]">
            <span className="inline-flex items-center px-[16px] py-[6px] rounded-full border border-[#0c1514] text-[14px] font-medium text-[#0c1514]">
              {t.whyUsPill}
            </span>
            <h2
              id="stats-heading"
              className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
            >
              {t.trustHeading1}
              <br />
              {t.trustHeading2}
            </h2>
            <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[560px]">{t.trustDesc}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[24px] w-full">
              <div className="bg-[#ebe9e9] rounded-[20px] px-[24px] py-[28px] flex flex-col items-start gap-[12px]">
                <div className="bg-[#ff6b35] size-[56px] rounded-[14px] flex items-center justify-center">
                  <img src="/figma/icon-cat-pro.svg" alt="" className="size-[28px]" aria-hidden="true" />
                </div>
                <strong className="font-['Inter',sans-serif] font-extrabold text-[44px] leading-none text-[#0c1514]">
                  {stats.data?.businesses ? `${stats.data.businesses}+` : "62+"}
                </strong>
                <span className="font-bold text-[18px] text-[#0c1514]">{t.nearbyServicesStat}</span>
                <p className="text-[14px] leading-[22px] text-[#5e6670]">{t.nearbyServicesDesc}</p>
              </div>

              <div className="bg-[#ebe9e9] rounded-[20px] px-[24px] py-[28px] flex flex-col items-start gap-[12px]">
                <div className="bg-[#ff6b35] size-[56px] rounded-[14px] flex items-center justify-center">
                  <img src="/figma/icon-cat-food.svg" alt="" className="size-[28px]" aria-hidden="true" />
                </div>
                <strong className="font-['Inter',sans-serif] font-extrabold text-[44px] leading-none text-[#0c1514]">
                  {stats.data?.products ? `${stats.data.products}+` : "175+"}
                </strong>
                <span className="font-bold text-[18px] text-[#0c1514]">{t.refShopsStat}</span>
                <p className="text-[14px] leading-[22px] text-[#5e6670]">{t.refShopsDesc}</p>
              </div>
            </div>
          </div>

          <div className="relative h-[360px] lg:h-[600px] w-full rounded-[24px] overflow-hidden">
            <img
              src="/figma/marche-local.png"
              alt={t.weatherCity}
              className="absolute inset-0 size-full object-cover"
            />
          </div>
        </div>

        <div className="bg-[#0c1514] rounded-[28px] p-8 sm:p-12 lg:p-[56px] flex flex-col lg:flex-row lg:items-center justify-between gap-6 w-full">
          <h2 className="font-extrabold text-[28px] sm:text-[36px] lg:text-[42px] leading-[1.28] text-white">
            {t.bottomBanner1}
            <br />
            {t.bottomBanner2}
          </h2>
          <PillArrowButton label={t.exploreBusinesses} onClick={() => setLocation("/commerces")} />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 11 · FOOTER
      ════════════════════════════════════════════════════════════════════ */}
      <footer
        role="contentinfo"
        className="w-full bg-[#0c1514] pt-[88px] pb-[32px] px-5 sm:px-10 lg:px-[108px] flex flex-col gap-[56px]"
      >
        <div className="flex flex-col lg:flex-row items-start justify-between gap-10 w-full">
          <div className="flex flex-col items-start gap-[20px]">
            <div className="flex items-center gap-[10px]">
              <div className="relative size-[52px] rounded-[12px] overflow-hidden shrink-0">
                <img src="/figma/logo.png" alt="Ras Jebel Digital" className="size-full object-cover" />
              </div>
              <div
                className="flex flex-col items-start font-['Inter',sans-serif] font-bold leading-normal"
                dir="ltr"
              >
                <span className="text-[12px] text-[#fcb07e] tracking-[2px]">
                  {locale === "ar" ? "رأس الجبل" : "RAS JEBEL"}
                </span>
                <span className="text-[15px] text-white tracking-[1.5px]">DIGITAL</span>
              </div>
            </div>

            <div className="text-[15px] leading-[26px] text-[rgba(255,255,255,0.65)]">
              <p>{t.footerText}</p>
              <p>{t.footerSubText}</p>
            </div>

            <div className="flex items-center gap-[10px]">
              {["/figma/social-1.svg", "/figma/social-2.svg", "/figma/social-3.svg"].map((src, i) => (
                <a
                  key={src}
                  href="#home"
                  aria-label={`Social ${i + 1}`}
                  className="size-[40px] rounded-full border border-[rgba(255,255,255,0.2)] flex items-center justify-center hover:bg-white/10 transition-colors"
                >
                  <img src={src} alt="" className="size-[18px]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded-[24px] p-6 sm:p-[40px] w-full lg:w-[520px] flex flex-col items-start gap-[16px]">
            <h3 className="font-extrabold text-[28px] sm:text-[36px] text-white leading-tight">
              {t.newsletterTitle}
            </h3>
            <p className="text-[15px] text-[rgba(255,255,255,0.65)]">{t.newsletterDesc}</p>
            <form
              onSubmit={handleNewsletter}
              className="w-full h-[58px] rounded-full bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.14)] flex items-center gap-[8px] px-4 pe-1.5"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.newsletterPlaceholder}
                aria-label={t.newsletterPlaceholder}
                className="flex-1 min-w-0 bg-transparent text-white placeholder:text-[rgba(255,255,255,0.5)] text-[14px] outline-none"
              />
              <button
                type="submit"
                disabled={newsletter.isPending}
                className="h-[46px] px-[22px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[14px] shrink-0 cursor-pointer disabled:opacity-60"
              >
                {newsletter.isPending ? "..." : t.subscribe}
              </button>
            </form>
          </div>
        </div>

        <nav
          aria-label={t.menu}
          className="border-y border-[rgba(255,255,255,0.1)] py-[32px] flex flex-wrap items-center justify-center gap-6 sm:gap-[40px] text-[15px] font-medium text-[rgba(255,255,255,0.85)]"
        >
          <a href="#home" className="hover:text-[#fcb07e] transition-colors">
            {t.navHome}
          </a>
          <button type="button" onClick={() => setLocation("/commerces")} className="hover:text-[#fcb07e] transition-colors cursor-pointer">
            {t.navBusinesses}
          </button>
          <button type="button" onClick={() => setLocation("/marketplace")} className="hover:text-[#fcb07e] transition-colors cursor-pointer">
            {t.navMarketplace}
          </button>
          <button type="button" onClick={() => setLocation("/pharmacies")} className="hover:text-[#fcb07e] transition-colors text-emerald-300 cursor-pointer">
            {t.navPharmacies}
          </button>
          <button type="button" onClick={() => setLocation("/buses")} className="hover:text-[#fcb07e] transition-colors text-sky-300 cursor-pointer">
            {t.navBuses}
          </button>
          <a href="#categories" className="hover:text-[#fcb07e] transition-colors">
            {t.navServices}
          </a>
          <a href="#offers" className="hover:text-[#fcb07e] transition-colors">
            {t.navOffers}
          </a>
          <button type="button" onClick={() => setLocation("/commerces")} className="hover:text-[#fcb07e] transition-colors cursor-pointer">
            {t.addBusiness}
          </button>
          <a href="#about" className="hover:text-[#fcb07e] transition-colors">
            {t.contactUs}
          </a>
        </nav>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[rgba(255,255,255,0.5)] w-full">
          <p>{t.copyright}</p>
          <p>{t.madeFor}</p>
        </div>
      </footer>
    </div>
  );
}
