import { Menu, X } from "lucide-react";
import { useRef, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

/* ─── Static data matching Figma design (node 35:1687) ───────────────────── */

const partnerMarks = [
  { name: "Sahel Market", mark: "/figma/mark-0.svg" },
  { name: "Bleu Marine",  mark: "/figma/mark-1.svg" },
  { name: "Jebel Café",   mark: "/figma/mark-2.svg" },
  { name: "Olivia",       mark: "/figma/mark-3.svg" },
  { name: "Atlas Auto",   mark: "/figma/mark-4.svg" },
  { name: "Nour Pharma",  mark: "/figma/mark-5.svg" },
  { name: "Dar Sidi",     mark: "/figma/mark-6.svg" },
  { name: "Médina Tech",  mark: "/figma/mark-7.svg" },
];

const categoryEntries = [
  {
    title: "الصحة",
    filterKey: "Santé",
    count: "28 محل",
    desc: "صيدليات، أطباء ومخابر قريبة منك في رأس الجبل.",
    icon: "/figma/icon-cat-health.svg",
  },
  {
    title: "مطاعم وقهاوي",
    filterKey: "Restauration",
    count: "26 محل",
    desc: "وين تاكل، تشرب قهوة ولا تتلاقى مع صحابك.",
    icon: "/figma/icon-cat-resto.svg",
  },
  {
    title: "التعليم والتكوين",
    filterKey: "Éducation",
    count: "23 محل",
    desc: "مدارس، دروس خصوصية ومراكز تكوين.",
    icon: "/figma/icon-cat-edu.svg",
  },
  {
    title: "خدمات مهنية",
    filterKey: "Entreprises",
    count: "22 محل",
    desc: "محاسبين، ميكانيك، كهربائية وحرفيين.",
    icon: "/figma/icon-cat-pro.svg",
  },
  {
    title: "اللباس والإكسسوارات",
    filterKey: "Vêtements",
    count: "18 محل",
    desc: "محلات الموضة، الأحذية والإكسسوارات.",
    icon: "/figma/icon-cat-fashion.svg",
  },
  {
    title: "المواد الغذائية",
    filterKey: "Alimentation",
    count: "14 محل",
    desc: "عطّارة، سوبرماركت، خبز ومنتوجات محلية.",
    icon: "/figma/icon-cat-food.svg",
  },
  {
    title: "المناسبات والأفراح",
    filterKey: "Événementiel",
    count: "11 محل",
    desc: "قاعات، حلويات، تصوير وتنظيم الحفلات.",
    icon: "/figma/icon-cat-event.svg",
  },
  {
    title: "الدار والبناء",
    filterKey: "Maison",
    count: "11 محل",
    desc: "مواد بناء، أثاث، ديكور وبريكولاج.",
    icon: "/figma/icon-cat-home.svg",
  },
] as const;

const offerTabs = [
  { id: "fashion", label: "اللباس والإكسسوارات", activeIcon: "/figma/icon-cat-fashion-white.svg", idleIcon: "/figma/icon-cat-fashion.svg" },
  { id: "food",    label: "المواد الغذائية",       activeIcon: "/figma/icon-cat-food.svg",          idleIcon: "/figma/icon-cat-food-dark.svg" },
  { id: "home",    label: "الدار والبناء",         activeIcon: "/figma/icon-cat-home.svg",          idleIcon: "/figma/icon-cat-home-dark.svg" },
  { id: "event",   label: "المناسبات والأفراح",    activeIcon: "/figma/icon-cat-event.svg",         idleIcon: "/figma/icon-cat-event-dark.svg" },
] as const;

const bonsPlansData = [
  {
    tab: "fashion",
    brand: "Maison Sahel",
    brandUpper: "MAISON SAHEL",
    badge: "-40%",
    bg: "#5b2a4e",
    title: "تخفيضات حتى 40% على تشكيلة الشتاء",
    dates: "صالح من 01/12/26 حتى 31/12/26",
  },
  {
    tab: "fashion",
    brand: "Bleu Marine Mode",
    brandUpper: "BLEU MARINE MODE",
    badge: "2+1",
    bg: "#1f3a5f",
    title: "اشري زوز قطع والثالثة بلاش",
    dates: "صالح من 01/12/26 حتى 31/12/26",
  },
  {
    tab: "fashion",
    brand: "Chaussures Jebel",
    brandUpper: "CHAUSSURES JEBEL",
    badge: "-25%",
    bg: "#8a5a2b",
    title: "تخفيض 25% على الأحذية الجلدية",
    dates: "صالح من 01/12/26 حتى 31/12/26",
  },
  {
    tab: "fashion",
    brand: "Lina Accessoires",
    brandUpper: "LINA ACCESSOIRES",
    badge: "هدية",
    bg: "#b04a5a",
    title: "هدية مع كل شراء فوق 80 د.ت",
    dates: "صالح من 01/12/26 حتى 31/12/26",
  },
  {
    tab: "fashion",
    brand: "Kids Corner",
    brandUpper: "KIDS CORNER",
    badge: "-30%",
    bg: "#2f6b5e",
    title: "تخفيض 30% على ملابس الصغار",
    dates: "صالح من 01/12/26 حتى 31/12/26",
  },
];

const howItWorksSteps = [
  {
    num: "01",
    title: "فتّش على اللي تحتاجو",
    desc: "اكتب اسم المحل، المنتوج ولا الخدمة، ولا اختار تصنيف من القائمة.",
  },
  {
    num: "02",
    title: "قارن المحلات والعناوين",
    desc: "شوف العناوين المتحققة، أوقات العمل، والخدمات المتوفرة في كل محل.",
  },
  {
    num: "03",
    title: "اتصل ولا زور المحل",
    desc: "اتصل مباشرة ولا افتح الخريطة باش توصل للمحل بأسرع وقت.",
  },
];

const fallbackProducts = [
  {
    id: "p1",
    storeName: "Restaurant Dar el Bey",
    name: "Couscous poulpe",
    price: "60.00 DT",
    note: "Présent dans le menu public au moment de la vérification",
  },
  {
    id: "p2",
    storeName: "Restaurant Dar el Bey",
    name: "Chicha parfum",
    price: "15.00 DT",
    note: "Présent dans le menu public au moment de la vérification",
  },
  {
    id: "p3",
    storeName: "Kaboubi Service Auto",
    name: "Charge climatiseur auto",
    price: "50 TND · promo à confirmer",
    note: "À confirmer",
  },
  {
    id: "p4",
    storeName: "Immo Amen Ras Jebel - Bizerte",
    name: "Appartement",
    price: "السعر غير متوفر",
    note: "Annonce publique",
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
  const [, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("fashion");
  const [activeStep, setActiveStep] = useState<number>(0);
  const [email, setEmail] = useState("");
  const [scrollProgress, setScrollProgress] = useState(62);
  const carouselRef = useRef<HTMLDivElement>(null);

  /* ── Data queries ── */
  const stats = trpc.catalog.stats.useQuery();
  const businesses = trpc.catalog.businesses.useQuery({ page: 1, pageSize: 6 });
  const products = trpc.catalog.products.useQuery({ page: 1, pageSize: 4 });

  const displayProducts = products.data?.items?.length ? products.data.items.slice(0, 4) : fallbackProducts;
  const displayBusinesses = businesses.data?.items ?? [];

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
    el.scrollBy({ left: -304, behavior: "smooth" });
  };

  const newsletter = trpc.catalog.subscribeNewsletter.useMutation({
    onSuccess: () => {
      toast.success("تم تسجيل بريدك الإلكتروني بنجاح!");
      setEmail("");
    },
    onError: () => {
      toast.error("الرجاء إدخال بريد إلكتروني صحيح");
    },
  });

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    newsletter.mutate({ email: email.trim() });
  };

  return (
    <div
      className="bg-white text-[#0c1514] flex flex-col items-start w-full overflow-x-hidden font-['Noto_Sans_Arabic','Inter',sans-serif]"
      dir="rtl"
    >
      {/* ════════════════════════════════════════════════════════════════════
          ZONE 1 & 2 · HEADER + HERO (860px)
      ════════════════════════════════════════════════════════════════════ */}
      <section className="relative w-full min-h-[760px] lg:h-[860px] overflow-hidden shrink-0" aria-label="الصفحة الرئيسية">
        {/* Background Photo */}
        <img
          src="/figma/hero.png"
          alt="رأس الجبل"
          className="absolute inset-0 size-full object-cover pointer-events-none"
        />

        {/* Layered Readability Overlays */}
        <div className="absolute inset-0 bg-[rgba(13,20,20,0.4)]" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-gradient-to-l from-[rgba(12,21,20,0.78)] via-[rgba(12,21,20,0.22)] via-[55%] to-[rgba(12,21,20,0)]"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[rgba(12,21,20,0.9)] via-[rgba(12,21,20,0.3)] via-[45%] to-[rgba(12,21,20,0)]"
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
          {/* Brand / Logo (Right in RTL) */}
          <a href="/" className="flex items-center gap-[10px] shrink-0" aria-label="رأس الجبل الرئيسية">
            <div className="relative size-[52px] rounded-[12px] overflow-hidden shrink-0">
              <img src="/figma/logo.png" alt="Ras Jebel Digital" className="size-full object-cover" />
            </div>
            <div className="flex flex-col items-start font-['Inter',sans-serif] font-bold leading-normal whitespace-nowrap" dir="ltr">
              <span className="text-[12px] text-[#fcb07e] tracking-[3px]">RAS JEBEL</span>
              <span className="text-[15px] text-white tracking-[1.5px]">DIGITAL</span>
            </div>
          </a>

          {/* Center Glass Pill Navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-[36px] h-[44px] px-[36px] rounded-full bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.14)] backdrop-blur-[10px]"
          >
            <a href="#home" className="text-[14.5px] font-bold text-[#fcb07e] whitespace-nowrap">
              الرئيسية
            </a>
            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              className="flex items-center gap-[5px] text-[14.5px] font-medium text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>المحلات</span>
              <img src="/figma/icon-chevron-nav.svg" alt="" className="size-[12px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setLocation("/marketplace")}
              className="text-[14.5px] font-medium text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
            >
              السوق
            </button>
            <a
              href="#categories"
              className="text-[14.5px] font-medium text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap"
            >
              الخدمات
            </a>
            <a
              href="#offers"
              className="text-[14.5px] font-medium text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap"
            >
              العروض
            </a>
            <button
              type="button"
              onClick={() => toast.info("الواجهة بالعربية")}
              className="flex items-center gap-[5px] text-[14.5px] font-medium text-white hover:text-[#fcb07e] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>عربي</span>
              <img src="/figma/icon-chevron-nav.svg" alt="" className="size-[12px]" aria-hidden="true" />
            </button>
          </nav>

          {/* Actions (Left in RTL) */}
          <div className="flex items-center gap-[14px] lg:gap-[20px] shrink-0">
            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              aria-label="المفضلة"
              className="hidden sm:grid size-[38px] place-items-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <img src="/figma/icon-heart.svg" alt="" className="size-[22px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              className="bg-[#004e89] hover:bg-[#003d6b] transition-colors h-[42px] lg:h-[46px] px-[20px] lg:px-[24px] rounded-full text-[14px] lg:text-[14.5px] font-bold text-white whitespace-nowrap cursor-pointer"
            >
              أضف محلّك
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="القائمة"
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
            aria-label="القائمة الجانبية"
            className="lg:hidden relative z-30 mx-5 mt-2 p-4 rounded-2xl bg-[#0c1514]/95 border border-white/15 backdrop-blur-md flex flex-col gap-3 text-white text-[15px] font-medium"
          >
            <a href="#home" onClick={() => setMenuOpen(false)} className="text-[#fcb07e] font-bold py-1">
              الرئيسية
            </a>
            <button type="button" onClick={() => setLocation("/commerces")} className="text-right py-1">
              المحلات
            </button>
            <button type="button" onClick={() => setLocation("/marketplace")} className="text-right py-1">
              السوق
            </button>
            <a href="#categories" onClick={() => setMenuOpen(false)} className="py-1">
              الخدمات
            </a>
            <a href="#offers" onClick={() => setMenuOpen(false)} className="py-1">
              العروض
            </a>
          </nav>
        )}

        {/* ── HERO CONTENT ── */}
        <div
          id="home"
          className="relative z-10 flex flex-col items-center text-center px-5 pt-16 sm:pt-24 lg:pt-[142px] max-w-[1251px] mx-auto"
        >
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-[8px] px-[12px] py-[6px] rounded-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.7)]">
            <span className="text-[12.5px] font-bold text-white whitespace-nowrap">
              كل رأس الجبل أقرب ليك
            </span>
            <img src="/figma/dot.svg" alt="" className="size-[7px]" aria-hidden="true" />
          </div>

          <div className="h-[20px]" />

          {/* Headline */}
          <h1 className="font-extrabold text-[44px] sm:text-[64px] lg:text-[84px] leading-[1.2] lg:leading-[108px] tracking-tight">
            <span className="block text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.25)]">
              اكتشف كل شيء
            </span>
            <span className="block text-[#fcb07e]">في رأس الجبل</span>
          </h1>

          <div className="h-[12px]" />

          {/* Subtitle */}
          <p className="text-[16px] sm:text-[19px] text-[rgba(255,255,255,0.82)] max-w-[660px] leading-relaxed">
            لقّى المحلات، قارن المنتجات ووصل للخدمات المحلية من غير تنقّل زايد.
          </p>

          <div className="h-[34px]" />

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-[14px]">
            <button
              type="button"
              onClick={() => setLocation("/commerces")}
              className="flex items-center gap-[10px] h-[54px] px-[26px] rounded-[14px] bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[15px] shadow-[0_10px_30px_rgba(240,247,140,0.35)] cursor-pointer"
            >
              <span>استكشف المحلات</span>
              <img src="/figma/icon-arrow.svg" alt="" className="size-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setLocation("/marketplace")}
              className="flex items-center gap-[10px] h-[54px] px-[24px] rounded-[14px] bg-[rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.16)] transition-colors border border-[rgba(255,255,255,0.5)] backdrop-blur-[10px] text-white font-bold text-[15px] cursor-pointer"
            >
              <span>شوف المنتجات</span>
              <img src="/figma/icon-bag.svg" alt="" className="size-[18px]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scroll Indicator */}
        <a
          href="#partners"
          className="absolute bottom-[27px] left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-[4px] opacity-90 hover:opacity-100 transition-opacity"
        >
          <div className="flex items-center gap-[8px]">
            <span className="text-[13px] font-medium text-[rgba(255,255,255,0.85)] whitespace-nowrap">
              اكتشف أكثر
            </span>
            <img src="/figma/icon-mouse.svg" alt="" className="size-[20px]" aria-hidden="true" />
          </div>
          <img src="/figma/icon-chevron-down.svg" alt="" className="size-[14px]" aria-hidden="true" />
        </a>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 3 · PARTNERS MARQUEE (Partenaires)
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="partners"
        aria-label="شركاؤنا"
        className="w-full bg-white border-b border-[#dee2d6] py-[56px] flex flex-col items-center gap-[28px] overflow-hidden"
      >
        <div className="flex items-center gap-[12px] px-4">
          <span className="h-px w-[48px] bg-[#dee2d6]" aria-hidden="true" />
          <p className="text-[14px] font-medium text-[#5e6670] text-center">
            شركاؤنا والجهات اللي تثق في رأس الجبل ديجيتال
          </p>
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
                <span className="font-['Inter',sans-serif] font-extrabold text-[21px] text-[#0c1514] tracking-[-0.5px] whitespace-nowrap">
                  {partner.name}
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
          ZONE 4 · CATEGORIES GRID (التصنيفات — 8 cards, 4×2)
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="categories"
        aria-labelledby="cat-heading"
        className="w-full bg-white px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[120px] flex flex-col gap-[56px]"
      >
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
          <div className="flex flex-col items-start gap-[20px]">
            <span className="inline-flex items-center px-[16px] py-[6px] rounded-full border border-[#0c1514] text-[14px] font-medium text-[#0c1514]">
              التصنيفات
            </span>
            <h2
              id="cat-heading"
              className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
            >
              كل صفحات رأس الجبل
              <br />
              في بلاصة وحدة
            </h2>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-[20px]">
            <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[430px] lg:text-left">
              اختار التصنيف وادخل مباشرة للصفحة متاعو: محلات، خدمات وعناوين متحققة في رأس الجبل.
            </p>
            <PillArrowButton label="شوف الكل" onClick={() => setLocation("/commerces")} />
          </div>
        </div>

        {/* 4×2 Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[24px] w-full">
          {categoryEntries.map((cat) => (
            <article
              key={cat.title}
              className="bg-[#f3f8f2] rounded-[20px] h-[316px] pt-[28px] px-[24px] pb-[24px] flex flex-col items-start transition-transform duration-200 hover:-translate-y-1"
            >
              <div className="flex items-start justify-between w-full">
                <div className="bg-[#ff6b35] size-[56px] rounded-[14px] flex items-center justify-center shrink-0">
                  <img src={cat.icon} alt="" className="size-[28px]" aria-hidden="true" />
                </div>
                <span className="bg-white border border-[#dee2d6] rounded-full px-[10px] py-[4px] text-[12px] font-medium text-[#5e6670]">
                  {cat.count}
                </span>
              </div>

              <div className="h-[24px]" />

              <h3 className="font-bold text-[24px] text-[#0c1514] leading-snug">{cat.title}</h3>

              <div className="h-[10px]" />

              <p className="text-[14px] leading-[23px] text-[#5e6670] line-clamp-2">{cat.desc}</p>

              <div className="flex-1" />

              <PillArrowButton
                label="ادخل للصفحة"
                onClick={() => setLocation(`/commerces?category=${encodeURIComponent(cat.filterKey)}`)}
              />
            </article>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 5 · BONS PLANS CAROUSEL (أحسن العروض قريب ليك)
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="offers"
        aria-labelledby="offers-heading"
        className="w-full bg-[#f3f8f2] px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[110px] flex flex-col gap-[40px]"
      >
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
          <div className="flex flex-col items-start gap-[20px]">
            <span className="inline-flex items-center px-[16px] py-[6px] rounded-full border border-[#0c1514] text-[14px] font-medium text-[#0c1514]">
              بونبلانات رأس الجبل
            </span>
            <h2
              id="offers-heading"
              className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
            >
              أحسن العروض قريب ليك
            </h2>
          </div>

          <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[430px]">
            عروض وتخفيضات المحلات في رأس الجبل، مرتبة حسب التصنيف. اختار تصنيف وشوف البونبلانات متاعو.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-[12px] w-full" role="tablist" aria-label="تصفية العروض">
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
                <span className="font-bold text-[14.5px] whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Horizontal Carousel */}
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
                  key={offer.brand}
                  className="w-[280px] shrink-0 bg-white border border-[#dee2d6] rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(13,20,20,0.06)] flex flex-col"
                >
                  {/* Top colored brand header */}
                  <div
                    className="relative h-[150px] w-full flex items-center justify-center px-4"
                    style={{ backgroundColor: offer.bg }}
                  >
                    <span className="font-['Inter',sans-serif] font-black text-[30px] leading-[34px] text-white text-center tracking-[-0.5px]">
                      {offer.brand}
                    </span>
                    <span className="absolute top-[14px] left-[14px] bg-[#004e89] text-white rounded-full px-[10px] py-[4px] font-extrabold text-[13px]">
                      {offer.badge}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-[20px] flex flex-col items-center text-center gap-[10px] flex-1">
                    <small className="font-['Inter',sans-serif] font-bold text-[13.5px] text-[#0c1514] tracking-[1.2px]">
                      {offer.brandUpper}
                    </small>
                    <h3 className="font-bold text-[20px] leading-[28px] text-[#0c1514] h-[56px] flex items-center justify-center line-clamp-2">
                      {offer.title}
                    </h3>
                    <p className="text-[12.5px] text-[#5e6670]">{offer.dates}</p>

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
                      <span>شوف التفاصيل</span>
                      <img src="/figma/icon-triangle.svg" alt="" className="size-[10px]" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Floating Next Button */}
          <button
            type="button"
            onClick={scrollCarouselNext}
            aria-label="العرض التالي"
            className="hidden md:flex items-center justify-center absolute left-[-27px] top-[127px] size-[54px] rounded-full bg-white border border-[#dee2d6] shadow-[0_6px_18px_rgba(13,20,20,0.12)] hover:scale-105 transition-transform cursor-pointer"
          >
            <img src="/figma/icon-chevron-slider.svg" alt="" className="size-[22px]" aria-hidden="true" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-[4px] bg-[#dee2d6] rounded-[2px] overflow-hidden relative">
          <div
            className="h-full bg-[#004e89] rounded-[2px] transition-all duration-300"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 6 · MISSION SPLIT BANNER (نآمنو بقوّة الاقتصاد المحلي)
      ════════════════════════════════════════════════════════════════════ */}
      <section className="w-full grid grid-cols-1 lg:grid-cols-2" aria-label="الاقتصاد المحلي">
        {/* Peach Panel (Right in RTL) */}
        <div className="bg-[#fcb07e] flex flex-col justify-center items-start gap-[24px] px-6 sm:px-12 lg:pr-[108px] lg:pl-[72px] py-16 lg:py-[80px] min-h-[420px] lg:h-[520px]">
          <h2 className="font-extrabold text-[34px] sm:text-[42px] lg:text-[46px] leading-[1.26] text-[#0c1514]">
            نآمنو بقوّة الاقتصاد المحلي
            <br />
            في رأس الجبل
          </h2>
          <p className="text-[16px] leading-[28px] text-[#2f3735] max-w-[520px]">
            رأس الجبل ديجيتال يجمع المعلومات العامة المتحققة على المحلات والخدمات المحلية، من غير أسعار ولا تقييمات مخترعة. الهدف: تلقى اللي يلزمك بسرعة، وتدعم التجار متاع بلادك.
          </p>
          <PillArrowButton
            label="اعرف أكثر علينا"
            variant="dark"
            onClick={() => setLocation("/commerces")}
          />
        </div>

        {/* Market Photo (Left in RTL) */}
        <div className="relative h-[320px] lg:h-[520px] w-full overflow-hidden">
          <img
            src="/figma/marche-local.png"
            alt="السوق المحلي في رأس الجبل"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 7 · HOW IT WORKS / TRANSPARENCY (شفافية كاملة في كل معلومة)
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="about"
        aria-labelledby="about-heading"
        className="w-full bg-white px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[120px] flex flex-col gap-[56px]"
      >
        {/* Header with bottom border */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#dee2d6] pb-[56px] w-full">
          <h2
            id="about-heading"
            className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
          >
            شفافية كاملة
            <br />
            في كل معلومة
          </h2>
          <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[430px]">
            ثلاثة خطوات بسيطة باش تلقى المحل ولا الخدمة اللي تحتاجها، من دارك وفي دقائق.
          </p>
        </div>

        {/* Steps + Photo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-[56px] items-center w-full">
          {/* Interactive Steps */}
          <div className="flex flex-col gap-[28px]">
            {howItWorksSteps.map((step, index) => {
              const isActive = activeStep === index;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(index)}
                  className="flex items-start gap-[24px] text-right cursor-pointer group focus:outline-none"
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
                      {step.title}
                    </h3>
                    {isActive && (
                      <p className="text-[15px] leading-[25px] text-[#5e6670] max-w-[420px]">
                        {step.desc}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Photo */}
          <div className="relative h-[280px] sm:h-[380px] w-full rounded-[20px] overflow-hidden">
            <img
              src="/figma/etape.png"
              alt="خطوات البحث في رأس الجبل ديجيتال"
              className="absolute inset-0 size-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 8 · POPULAR PRODUCTS (منتجات شعبية)
      ════════════════════════════════════════════════════════════════════ */}
      <section
        id="products"
        aria-labelledby="products-heading"
        className="w-full bg-white px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[120px] flex flex-col gap-[48px]"
      >
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
          <div className="flex flex-col items-start gap-[16px]">
            <h2
              id="products-heading"
              className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
            >
              منتجات شعبية
            </h2>
            <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[520px]">
              منتجات وخدمات منشورة من محلات رأس الجبل، بالأسعار كيف ما هي معلنة.
            </p>
          </div>

          <PillArrowButton label="شوف كل المنتجات" onClick={() => setLocation("/marketplace")} />
        </div>

        {/* 4-Column Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[12px] w-full">
          {displayProducts.map((item: any) => (
            <article
              key={item.id}
              className="bg-white border border-[#dee2d6] rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(13,20,20,0.05)] flex flex-col"
            >
              {/* Visual Box */}
              <div className="relative h-[210px] w-full bg-[#ebe9e9] flex flex-col items-center justify-center gap-[8px] overflow-hidden">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="size-full object-cover" />
                ) : (
                  <>
                    <img src="/figma/icon-tag.svg" alt="" className="size-[30px]" aria-hidden="true" />
                    <span className="font-['Inter',sans-serif] font-bold text-[12.5px] text-[#004e89]">
                      Produit local
                    </span>
                  </>
                )}
                <button
                  type="button"
                  aria-label={`حفظ ${item.name}`}
                  onClick={() => toast.success(`تمت إضافة ${item.name} للمفضلة`)}
                  className="absolute top-[16px] left-[16px] size-[38px] rounded-full bg-white shadow-[0_2px_6px_rgba(13,20,20,0.08)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                >
                  <img src="/figma/icon-heart-prod.svg" alt="" className="size-[17px]" aria-hidden="true" />
                </button>
              </div>

              {/* Card Content */}
              <div className="p-[20px] pb-[22px] flex flex-col items-start gap-[6px] flex-1">
                <small className="font-['Inter',sans-serif] font-bold text-[11px] text-[#004e89] tracking-[1.6px] uppercase truncate w-full">
                  {item.storeName ?? "محل محلي"}
                </small>
                <h3 className="font-['Inter',sans-serif] font-bold text-[18px] text-[#0c1514] min-h-[50px] line-clamp-2">
                  {item.name}
                </h3>
                <strong className="font-['Inter',sans-serif] font-bold text-[18px] leading-[26px] text-[#004e89]">
                  {item.price ?? "السعر غير متوفر"}
                </strong>
                <p className="font-['Inter',sans-serif] text-[12px] text-[#5e6670] truncate w-full">
                  {item.note ?? "Annonce publique"}
                </p>

                <div className="h-[10px]" />

                <button
                  type="button"
                  onClick={() =>
                    item.slug ? setLocation(`/produits/${item.slug}`) : setLocation("/marketplace")
                  }
                  className="mt-auto w-full h-[46px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[14.5px] flex items-center justify-center gap-[8px] cursor-pointer"
                >
                  <span>أضف للسلة</span>
                  <img src="/figma/icon-bag-prod.svg" alt="" className="size-[17px]" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 9 · FULLSCREEN MERCHANT CTA (عندك محل ولا خدمة في رأس الجبل؟)
      ════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="انضم للمنصة"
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
            عندك محل ولا خدمة في رأس الجبل؟
            <br />
            خلّي الناس تلقاك بسهولة
          </h2>
          <p className="text-[16px] sm:text-[17px] leading-[28px] text-[rgba(255,255,255,0.82)] max-w-[620px]">
            سجّل نشاطك، انشر الكتالوغ متاعك وحدّث معلوماتك في دقائق. التسجيل مجاني للتجار المحليين.
          </p>
          <PillArrowButton label="سجّل نشاطك مجاناً" onClick={() => setLocation("/commerces")} />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 10 · TRUST & STATS + DARK CTA BANNER
      ════════════════════════════════════════════════════════════════════ */}
      <section
        aria-labelledby="stats-heading"
        className="w-full bg-white px-5 sm:px-10 lg:px-[108px] py-16 lg:py-[120px] flex flex-col gap-[80px]"
      >
        {/* Stats Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-[64px] items-center w-full">
          {/* Text + 2 Stat Cards */}
          <div className="flex flex-col items-start gap-[24px]">
            <span className="inline-flex items-center px-[16px] py-[6px] rounded-full border border-[#0c1514] text-[14px] font-medium text-[#0c1514]">
              علاش رأس الجبل ديجيتال
            </span>
            <h2
              id="stats-heading"
              className="font-extrabold text-[36px] sm:text-[44px] lg:text-[54px] leading-[1.22] text-[#0c1514]"
            >
              علاقة مبنية على
              <br />
              الثقة والشفافية
            </h2>
            <p className="text-[16px] leading-[26px] text-[#5e6670] max-w-[560px]">
              كل معلومة منشورة متحققة من مصادر عامة. ما نخترعوش أسعار ولا تقييمات، والإحداثيات الناقصة تبقى واضحة.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[24px] w-full">
              <div className="bg-[#ebe9e9] rounded-[20px] px-[24px] py-[28px] flex flex-col items-start gap-[12px]">
                <div className="bg-[#ff6b35] size-[56px] rounded-[14px] flex items-center justify-center">
                  <img src="/figma/icon-cat-pro.svg" alt="" className="size-[28px]" aria-hidden="true" />
                </div>
                <strong className="font-['Inter',sans-serif] font-extrabold text-[44px] leading-none text-[#0c1514]">
                  {stats.data?.businesses ? `${stats.data.businesses}+` : "62+"}
                </strong>
                <span className="font-bold text-[18px] text-[#0c1514]">خدمة قريبة</span>
                <p className="text-[14px] leading-[22px] text-[#5e6670]">
                  حرفيين، دروس، رياضة وتوصيل في متناولك.
                </p>
              </div>

              <div className="bg-[#ebe9e9] rounded-[20px] px-[24px] py-[28px] flex flex-col items-start gap-[12px]">
                <div className="bg-[#ff6b35] size-[56px] rounded-[14px] flex items-center justify-center">
                  <img src="/figma/icon-cat-food.svg" alt="" className="size-[28px]" aria-hidden="true" />
                </div>
                <strong className="font-['Inter',sans-serif] font-extrabold text-[44px] leading-none text-[#0c1514]">
                  {stats.data?.products ? `${stats.data.products}+` : "175+"}
                </strong>
                <span className="font-bold text-[18px] text-[#0c1514]">محل مرجعي</span>
                <p className="text-[14px] leading-[22px] text-[#5e6670]">
                  محلات متحققة في 12 تصنيف عبر رأس الجبل.
                </p>
              </div>
            </div>
          </div>

          {/* Photo */}
          <div className="relative h-[360px] lg:h-[600px] w-full rounded-[24px] overflow-hidden">
            <img
              src="/figma/marche-local.png"
              alt="السوق المحلي في رأس الجبل"
              className="absolute inset-0 size-full object-cover"
            />
          </div>
        </div>

        {/* Dark Bottom CTA Banner */}
        <div className="bg-[#0c1514] rounded-[28px] p-8 sm:p-12 lg:p-[56px] flex flex-col lg:flex-row lg:items-center justify-between gap-6 w-full">
          <h2 className="font-extrabold text-[28px] sm:text-[36px] lg:text-[42px] leading-[1.28] text-white">
            من رأس الجبل ليك: لقّى، قارن
            <br />
            واتصل في ثواني
          </h2>
          <PillArrowButton label="استكشف المحلات" onClick={() => setLocation("/commerces")} />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ZONE 11 · FOOTER (#0c1514)
      ════════════════════════════════════════════════════════════════════ */}
      <footer
        role="contentinfo"
        className="w-full bg-[#0c1514] pt-[88px] pb-[32px] px-5 sm:px-10 lg:px-[108px] flex flex-col gap-[56px]"
      >
        {/* Top Row: Brand + Newsletter */}
        <div className="flex flex-col lg:flex-row items-start justify-between gap-10 w-full">
          {/* Brand Column */}
          <div className="flex flex-col items-start gap-[20px]">
            <div className="flex items-center gap-[10px]">
              <div className="relative size-[52px] rounded-[12px] overflow-hidden shrink-0">
                <img src="/figma/logo.png" alt="Ras Jebel Digital" className="size-full object-cover" />
              </div>
              <div className="flex flex-col items-start font-['Inter',sans-serif] font-bold leading-normal" dir="ltr">
                <span className="text-[12px] text-[#fcb07e] tracking-[3px]">RAS JEBEL</span>
                <span className="text-[15px] text-white tracking-[1.5px]">DIGITAL</span>
              </div>
            </div>

            <div className="text-[15px] leading-[26px] text-[rgba(255,255,255,0.65)]">
              <p>منصة التجارة والخدمات المحلية في رأس الجبل.</p>
              <p>Tout Ras Jebel, à portée de main.</p>
            </div>

            <div className="flex items-center gap-[10px]">
              {["/figma/social-1.svg", "/figma/social-2.svg", "/figma/social-3.svg"].map((src, i) => (
                <a
                  key={src}
                  href="#home"
                  aria-label={`شبكة اجتماعية ${i + 1}`}
                  className="size-[40px] rounded-full border border-[rgba(255,255,255,0.2)] flex items-center justify-center hover:bg-white/10 transition-colors"
                >
                  <img src={src} alt="" className="size-[18px]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Newsletter Glass Box */}
          <div className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded-[24px] p-6 sm:p-[40px] w-full lg:w-[520px] flex flex-col items-start gap-[16px]">
            <h3 className="font-extrabold text-[28px] sm:text-[36px] text-white leading-tight">
              ابقى على اطلاع
            </h3>
            <p className="text-[15px] text-[rgba(255,255,255,0.65)]">
              اشترك وتوصلك آخر المحلات والعروض في رأس الجبل.
            </p>
            <form
              onSubmit={handleNewsletter}
              className="w-full h-[58px] rounded-full bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.14)] flex items-center gap-[8px] pr-[18px] pl-[6px]"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="بريدك الإلكتروني"
                aria-label="بريدك الإلكتروني"
                className="flex-1 min-w-0 bg-transparent text-white placeholder:text-[rgba(255,255,255,0.5)] text-[14px] outline-none text-right"
              />
              <button
                type="submit"
                className="h-[46px] px-[22px] rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-[14px] shrink-0 cursor-pointer"
              >
                اشترك
              </button>
            </form>
          </div>
        </div>

        {/* Links Bar */}
        <nav
          aria-label="روابط سريعة"
          className="border-y border-[rgba(255,255,255,0.1)] py-[32px] flex flex-wrap items-center justify-center gap-6 sm:gap-[40px] text-[15px] font-medium text-[rgba(255,255,255,0.85)]"
        >
          <a href="#home" className="hover:text-[#fcb07e] transition-colors">
            الرئيسية
          </a>
          <button type="button" onClick={() => setLocation("/commerces")} className="hover:text-[#fcb07e] transition-colors cursor-pointer">
            المحلات
          </button>
          <button type="button" onClick={() => setLocation("/marketplace")} className="hover:text-[#fcb07e] transition-colors cursor-pointer">
            السوق
          </button>
          <a href="#categories" className="hover:text-[#fcb07e] transition-colors">
            الخدمات
          </a>
          <a href="#offers" className="hover:text-[#fcb07e] transition-colors">
            العروض
          </a>
          <button type="button" onClick={() => setLocation("/commerces")} className="hover:text-[#fcb07e] transition-colors cursor-pointer">
            أضف محلّك
          </button>
          <a href="#about" className="hover:text-[#fcb07e] transition-colors">
            اتصل بينا
          </a>
        </nav>

        {/* Bottom Copyright Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[rgba(255,255,255,0.5)] w-full">
          <p>© 2026 RAS JEBEL DIGITAL. جميع الحقوق محفوظة.</p>
          <p className="font-['Inter',sans-serif]">Made for Ras Jebel · Bizerte</p>
        </div>
      </footer>
    </div>
  );
}
