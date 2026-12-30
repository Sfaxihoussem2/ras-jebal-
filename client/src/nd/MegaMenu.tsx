import { ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Bike, BookOpen, Building, ChevronDown, CloudSun, Compass, Gift, Moon, ShoppingBag, Store, Tag, Utensils, Wrench, type LucideIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { getNextPrayer } from "@/lib/prayerTimes";
import { useSiteSettings } from "@/lib/siteSettings";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";

/* Méga-menu (Figma 02 et 04) : 6 liens au plus par colonne, puis « Voir tout ». Chaque lien mène à une page qui existe. */
type L = [href: string, label: T3]; type Column = { title: T3; links: L[]; all: string };
type Tile = "shop" | "offers" | "party" | "guide";
export type Section = { href: string; label: T3; icon: LucideIcon; columns: Column[]; tile?: Tile };
const find = (q: string) => `/commerces?q=${encodeURIComponent(q)}`; const cat = (slug: string) => `/commerces/categorie/${slug}`;
const FOOD = "/restaurants-et-cafes"; const HOME = cat("maison-construction-et-bricolage-a-ras-jebel-5");

const rank = (href: string) => href === "/immobilier" ? 3 : href === "/guide" ? 2 : href === "/nature-tourisme" ? 1 : 0;
export const SECTIONS: Section[] = [
  { href: "/restaurants-et-cafes", label: ["Restaurants & Cafés", "المطاعم والمقاهي", "Restaurants & Cafés"], icon: Utensils, columns: [
    { title: ["À table & pauses", "الأكل والمشروبات", "Dining & cafés"], all: "/restaurants-et-cafes", links: [["/restaurants-et-cafes?categorie=restaurant", ["Restaurants", "المطاعم", "Restaurants"]], ["/restaurants-et-cafes?categorie=cafe", ["Cafés", "المقاهي", "Cafés"]], ["/restaurants-et-cafes?categorie=fast-food", ["Fast Food & Snacks", "الوجبات السريعة", "Fast Food & Snacks"]], ["/restaurants-et-cafes?categorie=salon-de-the", ["Salons de thé", "قاعات الشاي", "Tea rooms"]]] },
    { title: ["Douceurs & fournil", "الحلويات والمخابز", "Bakery & sweets"], all: FOOD, links: [["/restaurants-et-cafes?categorie=patisserie", ["Pâtisseries", "المرطبات", "Pastry shops"]], ["/restaurants-et-cafes?categorie=boulangerie", ["Boulangeries", "المخابز", "Bakeries"]], ["/restaurants-et-cafes?categorie=glacier", ["Glaciers", "المثلجات", "Ice cream shops"]]] },
  ] },
  { href: "/commerces", label: ["Shopping", "التسوّق", "Shopping"], icon: ShoppingBag, tile: "shop", columns: [
    { title: ["Mode et beauté", "الموضة والجمال", "Fashion and beauty"], all: cat("vetements-et-accessoires-a-ras-jebel-2"), links: [[find("vêtement"), ["Vêtements", "الملابس", "Clothing"]], [find("bijoux"), ["Bijoux", "المجوهرات", "Jewellery"]], [find("accessoires"), ["Accessoires", "الإكسسوارات", "Accessories"]], [find("beauté"), ["Beauté", "الجمال", "Beauty"]]] },
    { title: ["Maison et électronique", "البيت والإلكترونيات", "Home and electronics"], all: HOME, links: [[find("mobilier"), ["Meubles et déco", "الأثاث والديكور", "Furniture and decor"]], [find("électroménager"), ["Électroménager", "الأجهزة المنزلية", "Appliances"]], [find("téléphon"), ["Téléphones", "الهواتف", "Phones"]], [find("quincaillerie"), ["Quincaillerie", "مواد البناء والعقاقير", "Hardware"]]] },
    { title: ["Quotidien et local", "اليومي والمحلي", "Everyday and local"], all: cat("alimentation-et-commerces-alimentaires-1"), links: [[find("épicerie"), ["Épiceries", "المواد الغذائية", "Groceries"]], [find("supérette"), ["Supérettes", "السوبيرات", "Minimarkets"]], [find("boulangerie"), ["Boulangeries", "المخابز", "Bakeries"]], [find("bureautique"), ["Bureautique", "اللوازم المكتبية", "Office supplies"]]] },
    { title: ["Tout parcourir", "تصفّح الكل", "Browse all"], all: "/a-proximite", links: [["/commerces", ["Tous les commerces", "جميع المحلات التجارية", "All businesses"]], ["/marketplace", ["Tous les produits", "جميع المنتجات", "All products"]], ["/commerces?vue=carte", ["Commerces sur la carte", "المحلات على الخريطة", "Businesses on the map"]]] },
  ] },
  { href: "/livraison", label: ["Livraison", "التوصيل", "Delivery"], icon: Bike, columns: [
    { title: ["Commander", "اطلب", "Order"], all: "/livraison", links: [["/livraison", ["Restaurants et pâtisseries", "مطاعم ومرطبات", "Restaurants and pastry shops"]], ["/livraison/commandes", ["Mes livraisons", "طلبات التوصيل", "My deliveries"]]] },
    { title: ["Travailler avec nous", "اعمل معنا", "Work with us"], all: "/livraison/inscription", links: [["/livraison/livreur", ["Espace livreur", "فضاء الموصّل", "Courier space"]], ["/livraison/etablissement", ["Espace établissement", "فضاء المحل", "Business space"]]] },
  ] },
  { href: "/offres", label: ["Offres", "العروض", "Offers"], icon: Tag, tile: "offers", columns: [
    { title: ["Par période", "حسب الفترة", "By period"], all: "/offres", links: [["/offres", ["Toutes les offres", "جميع العروض", "All offers"]], ["/offres?tri=remise", ["Plus fortes réductions", "أكبر التخفيضات", "Biggest discounts"]]] },
    { title: ["Bons plans", "نصائح وعناوين", "Good deals"], all: "/bons-plans", links: [["/bons-plans", ["Cafés et adresses", "مقاهٍ وعناوين", "Cafés and spots"]], ["/annonces", ["Petites annonces", "إعلانات مبوّبة", "Classifieds"]], ["/compte/alertes", ["Alertes nouvelles offres", "تنبيهات العروض الجديدة", "New offer alerts"]]] },
  ] },
  { href: "/prestataires", label: ["Services", "الخدمات", "Services"], icon: Wrench, columns: [
    { title: ["Artisans et dépannage", "الحرفيون والصيانة", "Trades and repairs"], all: "/prestataires", links: [["/prestataires?metier=plumbing", ["Plomberie", "السباكة", "Plumbing"]], ["/prestataires?metier=electricity", ["Électricité", "الكهرباء", "Electricity"]], ["/prestataires?metier=construction", ["Construction", "البناء", "Building"]], ["/prestataires?metier=paint", ["Peinture", "الدهان", "Painting"]], ["/prestataires?metier=hvac", ["Chauffage et climatisation", "التبريد والتكييف", "Heating and cooling"]], ["/prestataires?metier=tech", ["Réparation informatique", "إصلاح الحواسيب", "Computer repair"]]] },
    { title: ["Santé", "الصحة", "Health"], all: "/sante", links: [[find("médecin"), ["Médecins", "الأطباء", "Doctors"]], [find("dentiste"), ["Dentistes", "أطباء الأسنان", "Dentists"]], ["/pharmacies", ["Pharmacies de garde", "صيدليات الحراسة", "On-duty pharmacies"]], [find("laboratoire"), ["Laboratoires d'analyses", "مخابر التحاليل", "Medical labs"]], [find("opticien"), ["Opticiens", "النظاراتي", "Opticians"]], ["/numeros-utiles", ["Numéros d'urgence", "أرقام الطوارئ", "Emergency numbers"]]] },
    { title: ["Beauté et bien-être", "الجمال والعناية", "Beauty and wellness"], all: "/beaute", links: [["/beaute/coiffure", ["Coiffure femme", "صالونات الحلاقة النسائية", "Women's hair salons"]], ["/beaute/barber", ["Barbiers", "الحلاقة الرجالية", "Barbers"]], [cat("beaute-et-soins-personnels-a-ras-jebel-gouvernorat-de-bizerte-tunisie-6"), ["Instituts de beauté", "مراكز التجميل", "Beauty salons"]], [find("salle de sport"), ["Salles de sport", "قاعات الرياضة", "Gyms"]]] },
    { title: ["Autres services", "خدمات أخرى", "Other services"], all: "/commerces", links: [[cat("education-et-formation-12"), ["Éducation et formation", "التعليم والتكوين", "Education and training"]], [cat("technologie-et-informatique-3"), ["Informatique", "خدمات الإعلامية", "IT services"]], [cat("entreprises-et-services-professionnels-a-ras-jebel-gouvernorat-de-bizerte-tunisie-11"), ["Services professionnels", "الخدمات المهنية", "Professional services"]], ["/transport", ["Transport et taxi", "النقل والتاكسي", "Transport and taxi"]], ["/emploi", ["Emploi", "الشغل", "Jobs"]]] },
  ] },
  { href: "/evenementiel", label: ["Fêtes", "المناسبات", "Celebrations"], icon: Gift, tile: "party", columns: [
    { title: ["Lieux et matériel", "الأماكن والمعدات", "Venues and equipment"], all: "/evenementiel", links: [["/evenementiel/salles", ["Salles des fêtes", "قاعات الأفراح", "Function rooms"]], ["/evenementiel/materiel", ["Tables, tentes et sono", "كراء معدات الحفلات", "Tables, tents and sound"]]] },
    { title: ["Repas et douceurs", "الأكل والحلويات", "Food and sweets"], all: "/evenementiel/prestataires", links: [["/evenementiel/prestataires", ["Traiteurs et prestataires", "الطبخ والتموين", "Caterers and suppliers"]], [find("pâtisserie"), ["Pâtisseries", "المرطبات والحلويات", "Pastry shops"]]] },
    { title: ["Image", "الصورة", "Pictures"], all: "/evenementiel/photographes", links: [["/evenementiel/photographes", ["Photographes", "التصوير والفيديو", "Photographers"]], [find("photographe"), ["Studios photo", "استوديوهات التصوير", "Photo studios"]]] },
    { title: ["Mariée et organisation", "العروس والتنظيم", "Bride and planning"], all: "/evenementiel/tenues", links: [["/evenementiel/tenues", ["Tenues de fête", "فساتين الزفاف والسهرة", "Party outfits"]], [find("robe"), ["Robes et couture", "الخياطة والفساتين", "Dresses and tailoring"]], ["/location-voitures", ["Voitures de mariage", "كراء سيارات الأفراح", "Wedding cars"]], ["/evenementiel/devis", ["Demander un devis", "اطلب عرض سعر", "Get a quote"]]] },
  ] },
  { href: "/immobilier", label: ["Immobilier", "العقارات", "Real estate"], icon: Building, columns: [] },
  { href: "/guide", label: ["Guide de la ville", "دليل المدينة", "City guide"], icon: BookOpen, tile: "guide", columns: [
    { title: ["Horaires", "المواقيت", "Times"], all: "/guide", links: [["/meteo", ["Météo", "الطقس", "Weather"]], ["/prieres", ["Horaires de prière", "مواقيت الصلاة", "Prayer times"]], ["/buses", ["Horaires des bus", "مواقيت الحافلات", "Bus times"]]] },
    { title: ["Santé et urgences", "الصحة والطوارئ", "Health and emergencies"], all: "/numeros-utiles", links: [["/pharmacies", ["Pharmacies de garde", "صيدليات الحراسة", "On-duty pharmacies"]], ["/numeros-utiles", ["Numéros d'urgence", "أرقام الطوارئ", "Emergency numbers"]]] },
    { title: ["Services publics", "المرافق العمومية", "Public services"], all: "/services-publics", links: [["/services-publics", ["Municipalité et administrations", "البلدية والإدارات", "Town hall and offices"]], ["/transport", ["Louages et taxis", "اللواج والتاكسي", "Louages and taxis"]]] },
    { title: ["Vie de la ville", "حياة المدينة", "Town life"], all: "/actualites", links: [["/actualites", ["Actualités", "أخبار المدينة", "Town news"]], ["/projets", ["Projets locaux", "المشاريع المحلية", "Local projects"]], ["/influenceurs", ["Pages locales", "الصفحات المحلية", "Local pages"]]] },
  ] },
  { href: "/nature-tourisme", label: ["Découvrir", "اكتشف", "Discover"], icon: Compass, columns: [
    { title: ["Restaurants et cafés", "المطاعم والمقاهي", "Restaurants and cafés"], all: FOOD, links: [[find("restaurant"), ["Restaurants", "المطاعم", "Restaurants"]], [find("café"), ["Cafés", "المقاهي", "Cafés"]], [find("pâtisserie"), ["Pâtisseries", "المرطبات", "Pastry shops"]], [find("boulangerie"), ["Boulangeries", "المخابز", "Bakeries"]], [find("fast-food"), ["Fast Food & Snacks", "الوجبات السريعة", "Fast Food & Snacks"]], [find("salon de thé"), ["Salons de thé", "قاعات الشاي", "Tea rooms"]], [find("glacier"), ["Glaciers", "المثلجات", "Ice cream shops"]]] },
    { title: ["Hébergement", "الإقامة", "Stays"], all: "/hebergement", links: [["/hebergement", ["Maisons d'hôtes", "دور الضيافة", "Guest houses"]], ["/hebergement/ete", ["Locations d'été", "منازل للكراء الموسمي", "Summer rentals"]]] },
    { title: ["Nature et tourisme", "الطبيعة والسياحة", "Nature and tourism"], all: "/nature-tourisme/lieux", links: [["/nature-tourisme/lieux?type=beach", ["Plages", "الشواطئ", "Beaches"]], ["/nature-tourisme/lieux?type=nature", ["Nature", "الطبيعة", "Nature"]], ["/nature-tourisme/lieux?type=monument", ["Monuments et patrimoine", "المعالم التاريخية", "Monuments and heritage"]]] },
    { title: ["Activités et événements", "الأنشطة والفعاليات", "Activities and events"], all: "/evenements", links: [["/evenements/sport", ["Sport", "الأنشطة الرياضية", "Sport"]], ["/evenements/ateliers", ["Ateliers", "الورشات", "Workshops"]], ["/evenements/culture", ["Culture", "الأنشطة الثقافية", "Culture"]], ["/evenements/proposer", ["Proposer un événement", "اقترح فعالية", "Suggest an event"]]] },
    { title: ["Location de voitures", "كراء السيارات", "Car rental"], all: "/location-voitures", links: [["/location-voitures", ["Voitures disponibles", "السيارات المتاحة", "Available cars"]]] },
  ] },
];
/** Sections ouvertes, sans les liens vers les rubriques fermées dans les réglages. */
export function useSections() {
  const { isClosed } = useSiteSettings();
  return { isClosed, sections: SECTIONS.filter(s => !isClosed(s.href)).map(s => ({ ...s, columns: s.columns.map(c => ({ ...c, links: c.links.filter(([h]) => !isClosed(h)) })).filter(c => c.links.length) })) };
}

const PRAYER_TILE_LABELS: Record<string, T3> = { Fajr: ["Fajr", "الفجر", "Fajr"], Dhuhr: ["Dhuhr", "الظهر", "Dhuhr"], Asr: ["Asr", "العصر", "Asr"], Maghrib: ["Maghrib", "المغرب", "Maghrib"], Isha: ["Isha", "العشاء", "Isha"] };

/** Encart à droite du panneau : du contenu réel (offre en cours, météo, prière), pas une fausse photo. */
function FeatureTile({ tile, locale }: { tile: Tile; locale: Locale }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (tile !== "guide") return;
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [tile]);
  const offers = trpc.catalog.bonsPlans.useQuery(undefined, { enabled: tile === "offers", staleTime: 600_000 }); const weather = trpc.catalog.weather.useQuery(undefined, { enabled: tile === "guide", staleTime: 900_000 }); const prayer = trpc.catalog.prayerTimes.useQuery(undefined, { enabled: tile === "guide", staleTime: 3_600_000 });
  const t = (x: T3) => tr(x, locale); const offer = (offers.data?.items as { slug: string; title: string; merchantName: string; image: string | null }[] | undefined)?.[0]; const next = prayer.data?.timings ? getNextPrayer(now, prayer.data.timings) : null;
  const panel = (Icon: LucideIcon) => <span className="grid h-[110px] w-full place-items-center rounded-xl bg-[var(--rj-ink,#07131f)] text-[var(--rj-neon,#2ef59a)]"><Icon size={44} strokeWidth={1.5} aria-hidden /></span>;
  const card = (href: string, visual: ReactNode, title: string, note: string) => <Link href={href} className="flex w-[260px] shrink-0 flex-col gap-2.5 rounded-2xl border border-[var(--nd-line)] bg-[var(--rj-mist,#f4f7fa)] p-4 transition hover:border-[var(--rj-neon-700,#0fa968)] hover:bg-[var(--rj-lime,#dcfce9)]/60">{visual}<bdi className="text-[15px] font-bold text-[var(--rj-ink,#07131f)]">{title}</bdi><bdi className="text-[13px] text-[var(--nd-muted)]">{note}</bdi></Link>;
  if (tile === "shop") return card("/marketplace", panel(Store), t(["Produits de Ras Jebel", "منتجات محلية من رأس الجبل", "Products from Ras Jebel"]), t(["Voir le catalogue", "عرض الكتالوج", "See the catalogue"]));
  if (tile === "party") return card("/evenementiel/devis", panel(Gift), t(["Vous préparez une fête ?", "تحضّر لعرسك أو لمناسبتك؟", "Planning a celebration?"]), t(["Demandez un devis gratuit", "اطلب عرض سعر مجانيًا", "Ask for a free quote"]));
  if (tile === "offers") return offer ? card(`/offres/${offer.slug}`, offer.image ? <img src={offer.image} alt="" className="h-[110px] w-full rounded-xl object-cover" /> : panel(Tag), offer.title, offer.merchantName) : card("/offres", panel(Tag), t(["Offres du moment", "عروض هذا الأسبوع", "Current offers"]), t(["Voir toutes les offres", "عرض كل العروض", "See all offers"]));
  return card(next ? "/prieres" : "/guide", <span className="grid h-[110px] w-full grid-cols-2 divide-x divide-white/15 rounded-xl bg-[var(--rj-ink,#07131f)] text-white rtl:divide-x-reverse"><span className="flex flex-col items-center justify-center gap-1"><CloudSun size={24} aria-hidden className="text-[var(--rj-neon,#2ef59a)]" /><strong dir="ltr" className="text-[22px] leading-none tabular-nums">{weather.data ? `${weather.data.temperature}°` : "—"}</strong></span><span className="flex flex-col items-center justify-center gap-1"><Moon size={24} aria-hidden className="text-[var(--rj-neon,#2ef59a)]" /><strong dir="ltr" className="text-[22px] leading-none tabular-nums">{next?.time ?? "—"}</strong>{next && <span className="text-[11px] font-semibold text-white/75">{t(PRAYER_TILE_LABELS[next.key])}</span>}</span></span>, t(["Aujourd'hui à Ras Jebel", "اليوم في رأس الجبل", "Today in Ras Jebel"]), next ? t([`Prochaine : ${PRAYER_TILE_LABELS[next.key][0]} ${next.time}${next.isNextDay ? " (demain)" : ""}`, `القادمة: ${PRAYER_TILE_LABELS[next.key][1]} ${next.time}${next.isNextDay ? " (غدًا)" : ""}`, `Next: ${PRAYER_TILE_LABELS[next.key][2]} ${next.time}${next.isNextDay ? " (tomorrow)" : ""}`]) : t(["Température et prochaine prière", "الحرارة والصلاة القادمة", "Temperature and next prayer"]));
}

const All = ({ href, locale }: { href: string; locale: Locale }) => <Link href={href} className="mt-0.5 inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--nd-brand)] hover:underline">{tr(["Voir tout", "عرض الكل", "See all"], locale)}<ArrowLeft size={14} className="ltr:rotate-180" aria-hidden /></Link>;

/** Barre du menu sur ordinateur. Survol ou flèche pour ouvrir ; le nom de la section reste un lien. */
export function DesktopMenu({ locale }: { locale: Locale }) {
  const [location] = useLocation(); const { sections } = useSections(); const [open, setOpen] = useState<string | null>(null); const timer = useRef<number>(0); const root = useRef<HTMLDivElement>(null);
  const later = (v: string | null, ms: number) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(v), ms); };
  useEffect(() => { clearTimeout(timer.current); setOpen(null); }, [location]); useEffect(() => () => clearTimeout(timer.current), []);
  const section = sections.find(s => s.href === open);
  return (
    <div ref={root} className="hidden lg:block" onMouseLeave={() => later(null, 220)} onMouseEnter={() => clearTimeout(timer.current)} onBlur={e => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(null); }}
      onKeyDown={e => { if (e.key === "Escape" && open) { const back = root.current?.querySelector<HTMLElement>(`[data-section="${open}"]`); setOpen(null); back?.focus(); } }} onClick={e => { if ((e.target as Element).closest("a")) { clearTimeout(timer.current); setOpen(null); } }}>
      <ul className="nd-container flex h-14 items-center gap-0.5 xl:gap-1">{[...sections].sort((a, b) => rank(a.href) - rank(b.href)).map(s => { const on = open === s.href; const here = location === s.href || location.startsWith(`${s.href}/`); return (
        <li key={s.href} className={`relative flex h-14 items-center ${s.href === "/immobilier" ? "ms-auto" : ""} ${on ? "after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-[var(--nd-brand)]" : ""}`} onMouseEnter={() => later(s.columns.length ? s.href : null, open ? 60 : 140)}>
          <span className={`flex h-10 items-center rounded-lg ${on || here ? "bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]" : "hover:bg-[var(--nd-brand-soft)] hover:text-[var(--nd-brand)]"}`}><Link href={s.href} aria-current={here ? "page" : undefined} className={`flex h-10 items-center whitespace-nowrap text-[14.5px] font-semibold xl:text-[16px] ${s.columns.length ? "pe-0.5 ps-2 xl:pe-1 xl:ps-3.5" : "px-2 xl:px-3.5"}`}>{tr(s.label, locale)}</Link>
            {s.columns.length > 0 && <button type="button" data-section={s.href} aria-expanded={on} aria-controls="nd-mega" aria-label={tr([`Sous-menu ${s.label[0]}`, `قائمة ${s.label[1]}`, `${s.label[2]} submenu`], locale)} onClick={() => { clearTimeout(timer.current); setOpen(on ? null : s.href); }} className="grid h-10 w-6 place-items-center pe-1 xl:w-8 xl:pe-1.5"><ChevronDown size={16} aria-hidden className={`transition-transform motion-reduce:transition-none ${on ? "rotate-180" : ""}`} /></button>}</span>
        </li>); })}</ul>
      {section && <><div aria-hidden className="absolute inset-x-0 top-full z-30 h-screen bg-black/35" onMouseEnter={() => later(null, 80)} onClick={() => setOpen(null)} />
        <div id="nd-mega" role="group" aria-label={tr(section.label, locale)} className="absolute inset-x-0 top-full z-40 border-t border-[var(--nd-line)] bg-white shadow-[0_8px_24px_#00000014]"><div className="nd-container flex items-start justify-between gap-8 pb-9 pt-8">
          <div className="flex flex-1 flex-wrap gap-x-6 gap-y-6">{section.columns.map((c, i) => <div key={c.title[0]} className="flex w-[176px] flex-col items-start gap-2.5 pt-1"><h2 className="text-[15px] font-bold text-[var(--nd-brand)]">{tr(c.title, locale)}</h2><ul className="flex flex-col gap-2.5">{c.links.slice(0, 7).map(([href, label]) => <li key={href + label[0]}><Link href={href} className="text-[14.5px] text-[var(--nd-ink-2)] hover:text-[var(--nd-brand)] hover:underline">{tr(label, locale)}</Link></li>)}</ul>{section.columns.findLastIndex(column => column.all === c.all) === i && <All href={c.all} locale={locale} />}</div>)}</div>
          {section.tile && <FeatureTile tile={section.tile} locale={locale} />}
        </div></div></>}
    </div>
  );
}

/** Menu mobile en accordéon (Figma 04). */
export function MobileMenu({ locale, setLocale, onNavigate }: { locale: Locale; setLocale: (l: Locale) => void; onNavigate: () => void }) {
  const { sections } = useSections(); const [open, setOpen] = useState<string | null>(null);
  return (
    <div onClick={e => { if ((e.target as Element).closest("a")) onNavigate(); }}>
      <ul>{sections.map(s => { const on = open === s.href; const Icon = s.icon; const links = Array.from(new Map(s.columns.flatMap(c => c.links).filter(([h]) => h !== s.href).map(l => [l[0], l])).values()); return (
        <li key={s.href} className="border-b border-[var(--nd-line)]">
          {links.length ? <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : s.href)} className={`flex h-[52px] w-full items-center gap-3 text-[17px] ${on ? "font-bold text-[var(--nd-brand)]" : "font-semibold"}`}><Icon size={20} aria-hidden />{tr(s.label, locale)}<ChevronDown size={18} aria-hidden className={`ms-auto transition-transform motion-reduce:transition-none ${on ? "rotate-180" : ""}`} /></button>
            : <Link href={s.href} className="flex h-[52px] items-center gap-3 text-[17px] font-semibold"><Icon size={20} aria-hidden />{tr(s.label, locale)}</Link>}
          {on && <ul className="flex flex-col pb-3 ps-8">{links.map(([href, label]) => <li key={href}><Link href={href} className="flex min-h-10 items-center text-[15.5px] text-[var(--nd-ink-2)]">{tr(label, locale)}</Link></li>)}<li><Link href={s.href} className="flex min-h-10 items-center text-[15.5px] font-semibold text-[var(--nd-brand)]">{tr(["Voir tout", "عرض الكل", "See all"], locale)} · {tr(s.label, locale)}</Link></li></ul>}
        </li>); })}</ul>
      <ul className="py-2">{([["/a-propos", ["À propos", "من نحن", "About us"]], ["/contact", ["Contact", "اتصل بنا", "Contact"]]] as L[]).map(([href, label]) => <li key={href}><Link href={href} className="flex min-h-11 items-center text-[16px]">{tr(label, locale)}</Link></li>)}</ul>
      <div role="group" aria-label="Langue · اللغة · Language" className="mb-4 flex gap-2">{([["ar", "العربية"], ["fr", "Français"], ["en", "English"]] as [Locale, string][]).map(([k, l]) => <button key={k} type="button" lang={k} aria-pressed={locale === k} onClick={() => setLocale(k)} className={`h-10 rounded-full px-4 text-[14px] font-bold transition ${locale === k ? "bg-[var(--rj-neon,#2ef59a)] text-[var(--rj-ink,#07131f)]" : "border border-[var(--nd-line)] bg-white"}`}>{l}</button>)}</div>
      <Link href="/pro/inscription" className="nd-btn nd-btn--neon w-full rounded-full">{tr(["Ajouter mon activité", "أضف نشاطك التجاري", "Add my business"], locale)}</Link>
    </div>
  );
}
