import { ArrowLeft, ExternalLink, MapPin, Phone, Search, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { Footer, Header, useLocale } from "@/components/marketplace";

type Locale = "ar" | "fr" | "en";

type TradeGroup =
  | "all"
  | "electricity"
  | "plumbing"
  | "construction"
  | "paint"
  | "hvac"
  | "tech"
  | "other";

type Provider = {
  name: Record<Locale, string>;
  category: Record<Locale, string>;
  group: Exclude<TradeGroup, "all">;
  phones: string[];
};

const providers: Provider[] = [
  { name: { ar: "رضوان بوهديدة", fr: "Radhwen Bouhdida", en: "Radhwen Bouhdida" }, category: { ar: "طباخ مناسبات", fr: "Traiteur", en: "Caterer" }, group: "other", phones: ["99 703 703"] },
  { name: { ar: "سعاد مقدّم", fr: "Souad Mkaddem", en: "Souad Mkaddem" }, category: { ar: "خياطة", fr: "Couture", en: "Tailoring" }, group: "other", phones: ["94 787 547"] },
  { name: { ar: "عايد الساحلي", fr: "Ayed Sahli", en: "Ayed Sahli" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["98 141 566"] },
  { name: { ar: "موسى بن عيسى", fr: "Moussa Ben Aissa", en: "Moussa Ben Aissa" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["92 442 536"] },
  { name: { ar: "محمد بن حامد", fr: "Mohamed Ben Hamed", en: "Mohamed Ben Hamed" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["98 136 974"] },
  { name: { ar: "أحمد لونيسي", fr: "Ahmed Lounissi", en: "Ahmed Lounissi" }, category: { ar: "تدفئة مركزية", fr: "Chauffage central", en: "Central heating" }, group: "hvac", phones: ["41 104 004", "22 732 124"] },
  { name: { ar: "حمدي بن طيبة", fr: "Hamdi Ben Tiba", en: "Hamdi Ben Tiba" }, category: { ar: "نقل وتوصيل", fr: "Livraison", en: "Delivery" }, group: "other", phones: ["22 970 229"] },
  { name: { ar: "محمد العربي الجزيري", fr: "Mohamed ElArbi Eljaziri", en: "Mohamed ElArbi Eljaziri" }, category: { ar: "دهان", fr: "Peinture", en: "Painting" }, group: "paint", phones: ["52 090 410"] },
  { name: { ar: "محمد أمين ملك", fr: "Mohamed Amine Mallekh", en: "Mohamed Amine Mallekh" }, category: { ar: "إصلاح الحواسيب والكاميرات", fr: "Réparation PC et caméras", en: "PC and camera repair" }, group: "tech", phones: ["52 640 340"] },
  { name: { ar: "إلكترو نورا", fr: "Electro Noura", en: "Electro Noura" }, category: { ar: "إصلاح الأجهزة والبرابول", fr: "Réparation appareils et paraboles", en: "Appliance and satellite repair" }, group: "tech", phones: ["54 850 338"] },
  { name: { ar: "صبري العلج", fr: "Sabri Elj", en: "Sabri Elj" }, category: { ar: "ميكانيك دراجات نارية", fr: "Mécanique moto", en: "Motorcycle mechanic" }, group: "tech", phones: ["27 772 424"] },
  { name: { ar: "وسام النفزي", fr: "Wissam Nefzi", en: "Wissam Nefzi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["47 139 210", "27 467 258"] },
  { name: { ar: "دخل أوتو إكسبرت", fr: "Dhkil Auto Expert", en: "Dhkil Auto Expert" }, category: { ar: "إصلاح ودهان السيارات", fr: "Réparation et peinture auto", en: "Auto body repair and paint" }, group: "tech", phones: ["97 450 460"] },
  { name: { ar: "عادل هلال", fr: "Adel Helal", en: "Adel Helal" }, category: { ar: "غسالات وتسخين", fr: "Chauffe-eaux et machines à laver", en: "Water heaters and washing machines" }, group: "hvac", phones: ["53 102 230"] },
  { name: { ar: "أوليمة بلكحل", fr: "Olima Belakhel", en: "Olima Belakhel" }, category: { ar: "تركيب وإصلاح المكيفات", fr: "Installation et réparation climatiseurs", en: "Air-conditioning installation and repair" }, group: "hvac", phones: ["28 442 445"] },
  { name: { ar: "شعيب الصعافي", fr: "Chouayeb Saafi", en: "Chouayeb Saafi" }, category: { ar: "دهان", fr: "Peinture", en: "Painting" }, group: "paint", phones: ["22 778 702"] },
  { name: { ar: "حميدة العلج", fr: "Hmida Elj", en: "Hmida Elj" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["97 544 828", "28 544 828"] },
  { name: { ar: "فتحي الصفصي", fr: "Fathi Sfaxi", en: "Fathi Sfaxi" }, category: { ar: "الجبس والديكور", fr: "Plâtre et décoration", en: "Plaster and decoration" }, group: "paint", phones: ["21 525 617"] },
  { name: { ar: "أيمن الرياحي", fr: "Aymen Riahi", en: "Aymen Riahi" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["21 027 652"] },
  { name: { ar: "خالد حامد", fr: "Khaled Hamed", en: "Khaled Hamed" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["95 744 202"] },
  { name: { ar: "رمزي موسى", fr: "Ramzi Moussa", en: "Ramzi Moussa" }, category: { ar: "كهرباء وسباكة", fr: "Électricité et plomberie", en: "Electrical and plumbing" }, group: "electricity", phones: ["98 664 964"] },
  { name: { ar: "وسام بويناز", fr: "Wissam Bouinez", en: "Wissam Bouinez" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["52 776 734"] },
  { name: { ar: "محمد العج", fr: "Mohamed El Aj", en: "Mohamed El Aj" }, category: { ar: "إصلاح الأجهزة", fr: "Réparation appareils", en: "Appliance repair" }, group: "tech", phones: ["97 652 260"] },
  { name: { ar: "حشمي مزاغ", fr: "Hchmi Mzagh", en: "Hchmi Mzagh" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["92 871 208"] },
  { name: { ar: "أحمد كواش", fr: "Ahmed Kawash", en: "Ahmed Kawash" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["51 784 554", "53 802 845"] },
  { name: { ar: "بلال نخيل", fr: "Bilel Nkhil", en: "Bilel Nkhil" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["94 443 649"] },
  { name: { ar: "أمين بن جديد", fr: "Amine Ben Jdid", en: "Amine Ben Jdid" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["52 847 430"] },
  { name: { ar: "زياد المبارك", fr: "Zied Mabrouk", en: "Zied Mabrouk" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["20 884 416"] },
  { name: { ar: "محمد أمين بوبكر", fr: "Mohamed Amine Boukhris", en: "Mohamed Amine Boukhris" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["26 802 269"] },
  { name: { ar: "أسامة جويني", fr: "Osama Jouini", en: "Osama Jouini" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["51 732 478"] },
  { name: { ar: "عبد المنعم الغربي", fr: "Abdelmonem Gharbi", en: "Abdelmonem Gharbi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["22 232 602"] },
  { name: { ar: "جلال مزاغ", fr: "Jalel Mzagh", en: "Jalel Mzagh" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["40 696 253"] },
  { name: { ar: "أيمن التليلي", fr: "Aymen Tlili", en: "Aymen Tlili" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["95 802 931"] },
  { name: { ar: "أيمن العياري", fr: "Aymen El Ayari", en: "Aymen El Ayari" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["54 620 912"] },
  { name: { ar: "صادق بالحول", fr: "Sadeq Belhouel", en: "Sadeq Belhouel" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["26 040 037"] },
  { name: { ar: "مهدي الجندوبي", fr: "Mahdi Jendoubi", en: "Mahdi Jendoubi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["99 414 797"] },
  { name: { ar: "غسان الخلفي", fr: "Ghassen Khalfi", en: "Ghassen Khalfi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["98 141 399"] },
  { name: { ar: "محمد معاوية", fr: "Mohamed Maouia", en: "Mohamed Maouia" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["22 555 466", "47 093 120"] },
  { name: { ar: "سهيل القنطاسي", fr: "Sofien Gantassi", en: "Sofien Gantassi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["21 567 676"] },
  { name: { ar: "رضا الوسلاتي", fr: "Redha Oueslati", en: "Redha Oueslati" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["53 096 936"] },
  { name: { ar: "أحمد دريس", fr: "Ahmed Driss", en: "Ahmed Driss" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["96 037 049"] },
  { name: { ar: "أحمد عجاج", fr: "Ahmed Ajaj", en: "Ahmed Ajaj" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["97 975 550"] },
  { name: { ar: "حمدي عبد الله", fr: "Hamdi Abdallah", en: "Hamdi Abdallah" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["50 658 764"] },
  { name: { ar: "بسّام الزواري", fr: "Bassem Zouari", en: "Bassem Zouari" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["97 765 587", "50 049 404"] },
  { name: { ar: "زهير الجباري", fr: "Zouheir Jbari", en: "Zouheir Jbari" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["50 750 492"] },
  { name: { ar: "كريم الفردي", fr: "Karim El Ferdi", en: "Karim El Ferdi" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["94 468 679"] },
];

const copy = {
  ar: {
    eyebrow: "دليل مهنيي رأس الجبل",
    title: "مقدّمو الخدمات",
    subtitle: "حرفيون ومهنيون موثوقون في رأس الجبل، مع أرقام الاتصال المباشرة.",
    search: "ابحث بالاسم أو المهنة...",
    count: "مهني",
    call: "اتصل",
    location: "رأس الجبل، بنزرت",
    sourceBc: "تصفح على BizerteConnect",
  },
  fr: {
    eyebrow: "Annuaire professionnel de Ras Jebel",
    title: "Prestataires de services",
    subtitle: "Artisans et professionnels de confiance à Ras Jebel, avec leurs numéros directs.",
    search: "Rechercher par nom ou métier...",
    count: "prestataires",
    call: "Appeler",
    location: "Ras Jebel, Bizerte",
    sourceBc: "Voir sur BizerteConnect",
  },
  en: {
    eyebrow: "Ras Jebel professional directory",
    title: "Service providers",
    subtitle: "Trusted artisans and professionals in Ras Jebel, with direct phone numbers.",
    search: "Search by name or trade...",
    count: "providers",
    call: "Call",
    location: "Ras Jebel, Bizerte",
    sourceBc: "View on BizerteConnect",
  },
} as const;

const tradeFilters: Array<{ id: TradeGroup; label: Record<Locale, string> }> = [
  { id: "all", label: { ar: "الكل", fr: "Tous", en: "All" } },
  { id: "electricity", label: { ar: "كهرباء", fr: "Électricité", en: "Electrical" } },
  { id: "plumbing", label: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" } },
  { id: "construction", label: { ar: "بناء", fr: "Construction", en: "Construction" } },
  { id: "paint", label: { ar: "دهان وديكور", fr: "Peinture & Décor", en: "Paint & Decor" } },
  { id: "hvac", label: { ar: "تكييف وتدفئة", fr: "Clim & Chauffage", en: "HVAC & Heating" } },
  { id: "tech", label: { ar: "إصلاح وتقنية", fr: "Réparation & Tech", en: "Repair & Tech" } },
  { id: "other", label: { ar: "خدمات أخرى", fr: "Autres services", en: "Other services" } },
];

const categoryVisuals = {
  electricity: { src: "/figma/icon-cat-pro.svg", bg: "bg-[#dceeff]", tone: "text-[#004e89]" },
  plumbing: { src: "/figma/icon-cat-home.svg", bg: "bg-[#dff5f1]", tone: "text-[#087f72]" },
  construction: { src: "/figma/icon-cat-home-dark.svg", bg: "bg-[#fff0d8]", tone: "text-[#9b5b00]" },
  paint: { src: "/figma/icon-cat-home.svg", bg: "bg-[#f4e4ff]", tone: "text-[#7842a8]" },
  hvac: { src: "/figma/icon-cat-pro.svg", bg: "bg-[#e4f3ff]", tone: "text-[#004e89]" },
  tech: { src: "/figma/icon-cat-pro.svg", bg: "bg-[#e9e6ff]", tone: "text-[#4b43a5]" },
  other: { src: "/figma/icon-cat-resto.svg", bg: "bg-[#ffe8dc]", tone: "text-[#b84d1d]" },
} as const;

export default function Prestataires() {
  const { locale, setLocale, t } = useLocale();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<TradeGroup>("all");
  const languageCopy = copy[locale];

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return providers.filter((provider) => {
      if (group !== "all" && provider.group !== group) return false;
      if (!needle) return true;
      return [
        provider.name.ar,
        provider.name.fr,
        provider.name.en,
        provider.category.ar,
        provider.category.fr,
        provider.category.en,
        ...provider.phones,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [query, group]);

  return (
    <div className="min-h-screen bg-[#f7faf7] text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      <main className="container py-12 lg:py-16">
        {/* Generated Ras Jebel Artisans Hero Banner */}
        <section className="relative min-h-[380px] overflow-hidden rounded-[28px] border border-[#d8e1da] bg-[#f5f9ff] px-6 py-10 sm:px-10 lg:min-h-[430px] lg:px-14 lg:py-14">
          <img
            src="/figma/prestataires-hero.jpg"
            alt={languageCopy.title}
            className={`absolute inset-0 size-full object-cover object-center ${
              locale !== "ar" ? "scale-x-[-1]" : ""
            }`}
          />
          <div
            className={`absolute inset-0 ${
              locale === "ar"
                ? "bg-gradient-to-l from-[#f5f9ff] via-[#f5f9ff]/92 via-[48%] to-transparent"
                : "bg-gradient-to-r from-[#f5f9ff] via-[#f5f9ff]/92 via-[48%] to-transparent"
            }`}
            aria-hidden="true"
          />
          <div className="relative z-10 flex max-w-xl flex-col justify-center lg:min-h-[330px]">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#004e89]/25 bg-white/85 px-4 py-1.5 text-sm font-bold text-[#004e89] backdrop-blur-sm">
              <Wrench size={15} /> {languageCopy.eyebrow}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight text-[#082554] sm:text-5xl lg:text-6xl">
              {languageCopy.title}
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-[#3f4b56] sm:text-lg">
              {languageCopy.subtitle}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="https://bizerteconnect.com/prestataires"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-[44px] px-5 rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors !text-white text-sm font-bold"
              >
                <span className="!text-white">{languageCopy.sourceBc}</span>
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </section>

        {/* Category Tabs */}
        <div className="mt-8 flex flex-wrap items-center gap-2" role="tablist">
          {tradeFilters.map((tab) => {
            const active = group === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setGroup(tab.id)}
                className={`h-[42px] px-4 rounded-full border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#004e89] border-[#004e89] text-white"
                    : "bg-white border-[#d8e1da] text-[#0c1514] hover:border-[#004e89]"
                }`}
              >
                {tab.label[locale]}
              </button>
            );
          })}
        </div>

        {/* Search & Count Bar */}
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search size={17} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#5e6670]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={languageCopy.search}
              aria-label={languageCopy.search}
              className="h-12 w-full rounded-full border border-[#d8e1da] bg-white ps-11 pe-5 text-sm outline-none transition-colors focus:border-[#004e89]"
            />
          </div>
          <span className="text-sm font-bold text-[#5e6670]">
            {filtered.length} {languageCopy.count}
          </span>
        </div>

        {/* Providers Grid */}
        <section aria-label={languageCopy.title} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((provider) => {
            const visual = categoryVisuals[provider.group];
            return (
              <article
                key={`${provider.name.en}-${provider.phones.join("-")}`}
                className="group overflow-hidden rounded-[22px] border border-[#d8e1da] bg-white shadow-[0_8px_24px_rgba(13,20,20,0.05)] transition-transform hover:-translate-y-1 flex flex-col"
              >
                <div className={`${visual.bg} flex h-24 items-center justify-center border-b border-[#d8e1da]`}>
                  <img src={visual.src} alt="" aria-hidden="true" className={`size-14 ${visual.tone}`} />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start gap-4">
                    <span className="grid size-12 shrink-0 place-items-center rounded-[15px] bg-[#fcb07e]/25 text-[#004e89]">
                      <Wrench size={22} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-lg font-extrabold text-[#0c1514]">
                        {provider.name[locale]}
                      </h2>
                      <p className="mt-1 text-sm font-bold text-[#004e89]">
                        {provider.category[locale]}
                      </p>
                    </div>
                    <ArrowLeft
                      size={19}
                      className="mt-1 shrink-0 text-[#39bdf8] transition-transform group-hover:-translate-x-1"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="mt-auto pt-5">
                    <div className="border-t border-[#edf1ed] pt-4">
                      <div className="mb-2.5 flex items-center gap-2 text-xs text-[#5e6670]">
                        <MapPin size={14} className="text-[#ff6b35]" /> {languageCopy.location}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {provider.phones.map((phone) => (
                          <a
                            key={phone}
                            href={`tel:${phone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-2 rounded-full bg-[#004e89] px-3.5 py-2 text-sm font-bold !text-white transition-colors hover:bg-[#003d6b]"
                          >
                            <Phone size={14} /> <span className="!text-white">{phone}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {filtered.length === 0 && (
          <div className="mt-8 rounded-[20px] border border-[#d8e1da] bg-white p-10 text-center text-[#5e6670]">
            {t.empty}
          </div>
        )}
      </main>

      <Footer t={t} locale={locale} />
    </div>
  );
}
