import { useEffect } from "react";
import { Link, useRoute, useSearch } from "wouter";
import { ArrowRight, BedDouble, BookOpen, Bus, Check, Info, MapPin, Mountain, Navigation, Sun, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { BonPlanPlaceItem, HeritageSiteItem, LocalizedText } from "@shared/rasJebelTypes";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Icon, NdShell } from "../Layout";
import { Breadcrumb, EmptyState, FavoriteButton, InfoRow, PageHead, SectionTitle, Skeleton } from "../listing";

/* Découvrir Ras Jebel (maquettes 05.09) : accueil, lieux, fiche lieu. */

type Kind = "beach" | "nature" | "monument" | "cafe";
type Place = { id: string; kind: Kind; name: LocalizedText; tag: LocalizedText; description: LocalizedText; where: LocalizedText; image: string | null; lat?: number; lng?: number; phone?: string | null; more?: string | null; photoSource?: string; note?: LocalizedText };

const HOME: T3 = ["Accueil", "الرئيسية", "Home"];
const DISCOVER: T3 = ["Découvrir", "اكتشف", "Discover"];
const KINDS: Record<Kind, T3> = { beach: ["Plages", "الشواطئ", "Beaches"], nature: ["Nature et montagne", "الطبيعة والجبل", "Nature and hills"], monument: ["Patrimoine et histoire", "التراث والتاريخ", "Heritage and history"], cafe: ["Cafés et détente", "المقاهي والاستراحة", "Cafés and relaxing"] };
const ONE: Record<Kind, T3> = { beach: ["Plage", "شاطئ", "Beach"], nature: ["Nature", "طبيعة", "Nature"], monument: ["Patrimoine", "تراث", "Heritage"], cafe: ["Détente", "استراحة", "Relaxing"] };
const L = (t: LocalizedText, locale: Locale) => t[locale] || t.fr;
const hrefOf = (p: Place) => `/nature-tourisme/${p.id}`;

/* Lieux des anciennes pages « Nature » et « Patrimoine » absents du catalogue du serveur. Pas de point GPS vérifié : la carte s'ouvre par nom. */
const EXTRA: Place[] = [
  { id: "plage-chatt-mami", kind: "beach", name: { fr: "Chatt Mami", ar: "شط مامي", en: "Chatt Mami" }, tag: { fr: "Grande plage", ar: "شاطئ طويل", en: "Long beach" },
    description: { fr: "Présentée comme la plus grande plage de Ras Jebel, avec près de deux kilomètres de longueur. Elle est associée aux promenades familiales et aux activités nautiques.", ar: "يُعرف بأنه أكبر شواطئ رأس الجبل، بطول يقارب كيلومترين. يقصده الناس للنزهات العائلية والأنشطة البحرية.", en: "Described as the largest beach in Ras Jebel, close to two kilometres long. Known for family walks and water activities." },
    where: { fr: "Littoral de Ras Jebel, vers Cap Zebib", ar: "ساحل رأس الجبل، في اتجاه كاب زبيب", en: "Ras Jebel coast, towards Cap Zebib" }, image: "https://commons.wikimedia.org/wiki/Special:FilePath/PlageRasJebelTunisie2010.JPG?width=1200", photoSource: "https://commons.wikimedia.org/wiki/File:PlageRasJebelTunisie2010.JPG" },
  { id: "foret-ain-charchara", kind: "nature", name: { fr: "Forêt côtière d'Aïn Charchara", ar: "غابة عين الشرشارة الساحلية", en: "Aïn Charchara coastal forest" }, tag: { fr: "Forêt méditerranéenne", ar: "غابة متوسطية", en: "Mediterranean forest" },
    description: { fr: "Un espace naturel entre la ville et le littoral. Une source locale décrit une forêt d'environ 188 hectares, avec des arbres méditerranéens, des plantes aromatiques et une faune variée.", ar: "فضاء طبيعي بين المدينة والساحل. يصفها مصدر محلي بغابة تمتد على نحو 188 هكتارًا، بأشجار متوسطية ونباتات عطرية وحيوانات متنوعة.", en: "A natural area between the town and the coast. A local source describes a forest of about 188 hectares, with Mediterranean trees, aromatic plants and varied wildlife." },
    where: { fr: "Secteur forestier d'Aïn Charchara, Ras Jebel", ar: "منطقة عين الشرشارة الغابية، رأس الجبل", en: "Aïn Charchara forest area, Ras Jebel" }, image: "https://commons.wikimedia.org/wiki/Special:FilePath/Ras%20jebel%20beach%20and%20forest%20during%20sunset.jpg?width=1200", photoSource: "https://commons.wikimedia.org/wiki/File:Ras_jebel_beach_and_forest_during_sunset.jpg" },
  { id: "monument-jamaa-el-qarya", kind: "monument", name: { fr: "Jamaa El Qarya", ar: "جامع القرية", en: "Jamaa El Qarya" }, tag: { fr: "Mosquée reconstruite en 1948", ar: "جامع أُعيد بناؤه سنة 1948", en: "Mosque rebuilt in 1948" },
    description: { fr: "Mosquée reconstruite en 1948 à la demande des habitants, la Grande Mosquée ne pouvant plus accueillir tous les fidèles. Elle est devenue la deuxième mosquée de prêche de la ville en 1952. Son minaret est hexagonal.", ar: "أُعيد بناء الجامع سنة 1948 بطلب من الأهالي بعد أن ضاق الجامع الكبير بالمصلين، وأصبح ثاني جامع خطبة في المدينة سنة 1952. صومعته سداسية الشكل.", en: "Rebuilt in 1948 at the residents' request, as the Great Mosque could no longer hold all worshippers. It became the town's second Friday mosque in 1952. Its minaret is hexagonal." },
    where: { fr: "Place des Martyrs, Ras Jebel", ar: "ساحة الشهداء، رأس الجبل", en: "Place des Martyrs, Ras Jebel" }, image: "https://www.jcirasjebel.tn/wp-content/uploads/2024/05/k-scaled-e1755347381904-768x1249.jpg", more: "https://www.jcirasjebel.tn/index.php/2024/05/10/mosque-kariya/", photoSource: "https://www.jcirasjebel.tn/index.php/2024/05/10/mosque-kariya/" },
];

/* Vraies photos, avec leur source. Les fichiers .jpg de /rasjebel sont générés par IA (métadonnées C2PA) :
   on ne les montre pas comme des photos des lieux. null = pas de vraie photo connue. */
const WIKI = "https://commons.wikimedia.org/wiki/";
const JCI = "https://www.jcirasjebel.tn/wp-content/uploads/2024/05/";
const BEACH_PHOTO = `${WIKI}Special:FilePath/PlageRasJebelTunisie2010.JPG?width=1200`;
const PHOTOS: Record<string, { image: string; photoSource: string } | null> = {
  "nature-plage-hassan": { image: `${WIKI}Special:FilePath/Ras%20jebel%20beach%20and%20forest%20during%20sunset.jpg?width=1200`, photoSource: `${WIKI}File:Ras_jebel_beach_and_forest_during_sunset.jpg` },
  "nature-plage-kayes": { image: BEACH_PHOTO, photoSource: `${WIKI}File:PlageRasJebelTunisie2010.JPG` },
  "nature-montagnes": { image: `${WIKI}Special:FilePath/RasJebelPlain.JPG?width=1200`, photoSource: `${WIKI}File:RasJebelPlain.JPG` },
  "nature-cap-zebib": null,
  "monument-sidi-el-arbi": { image: `${JCI}sidi-el-arbi-10-scaled-e1755352166659-768x1038.jpg`, photoSource: "https://www.jcirasjebel.tn/index.php/2024/05/10/sidi-el-arbi/" },
  "monument-grande-mosquee": { image: `${JCI}1-scaled-e1755356756245-768x1247.jpg`, photoSource: "https://www.jcirasjebel.tn/index.php/2024/05/10/mosque-lkbir/" },
  "monument-sayyida-ajoula": { image: `${JCI}5-7-scaled-e1755358112394-768x1027.jpg`, photoSource: "https://www.jcirasjebel.tn/index.php/2024/05/10/lajoula/" },
};

function usePlaces() {
  const sites = trpc.catalog.heritage.useQuery(undefined, { staleTime: 3_600_000 });
  const plans = trpc.catalog.recommendedPlaces.useQuery(undefined, { staleTime: 3_600_000 });
  const places: Place[] = [
    ...((sites.data ?? []) as HeritageSiteItem[]).map((s): Place => ({ id: s.id, kind: s.category === "beach" ? "beach" : s.category === "monument" ? "monument" : "nature", name: s.name, tag: s.eraOrType, description: s.description, where: s.locationLabel, image: s.id in PHOTOS ? PHOTOS[s.id]?.image ?? null : s.image, photoSource: PHOTOS[s.id]?.photoSource, lat: s.lat, lng: s.lng, more: s.learnMoreUrl, note: s.distinctLocationNote })),
    ...(sites.data ? EXTRA : []),
    // Les entrées « nature » des bons plans répètent des plages déjà listées.
    ...((plans.data ?? []) as BonPlanPlaceItem[]).filter(p => p.category !== "nature").map((p): Place => ({ id: p.id, kind: "cafe", name: p.name, tag: p.highlightBadge, description: p.description, where: p.locationLabel, image: p.image, lat: p.lat, lng: p.lng, phone: p.phone, more: p.externalUrl })),
  ];
  return { places, loading: sites.isLoading || plans.isLoading, error: sites.isError && plans.isError };
}

/** Distance à vol d'oiseau, en km. */
function km(a: { lat?: number; lng?: number }, b: { lat?: number; lng?: number }) {
  if (a.lat === undefined || a.lng === undefined || b.lat === undefined || b.lng === undefined) return null;
  const r = Math.PI / 180; const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r); const y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}
const mapsUrl = (p: Place) => (p.lat !== undefined && p.lng !== undefined ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name.fr}, Ras Jebel, Tunisie`)}`);

function PlaceCard({ p, locale }: { p: Place; locale: Locale }) {
  return (
    <article className="nd-card relative flex flex-col overflow-hidden !rounded-xl hover:border-[var(--nd-brand)]">
      <div className="relative grid h-[190px] place-items-center overflow-hidden bg-[var(--nd-field)]">{p.image ? <img src={p.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /> : <Icon name="image" />}</div>
      <span className="absolute end-2.5 top-2.5 z-[1]"><FavoriteButton type="place" slug={p.id} label={L(p.name, locale)} locale={locale} /></span>
      <div className="flex flex-col gap-1 p-4"><span className="text-[12.5px] font-bold text-[var(--nd-brand)]">{tr(ONE[p.kind], locale)}</span><h3 className="text-[17px] font-bold leading-snug"><Link href={hrefOf(p)} className="after:absolute after:inset-0"><bdi>{L(p.name, locale)}</bdi></Link></h3><p className="flex items-center gap-1.5 text-[13px] text-[var(--nd-muted)]"><Icon name="pin" /><bdi className="truncate">{L(p.where, locale)}</bdi></p></div>
    </article>
  );
}
const Grid = ({ items, locale }: { items: Place[]; locale: Locale }) => <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{items.map(p => <PlaceCard key={p.id} p={p} locale={locale} />)}</div>;
const Loading = () => <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map(i => <Skeleton key={i} h="h-72" />)}</div>;

/* --------------------------------- Accueil --------------------------------- */
export function NdDiscover() {
  const { places, loading, error } = usePlaces();
  const picks = ["nature-plage-hassan", "monument-sidi-el-arbi"].map(id => places.find(p => p.id === id)).concat(places.filter(p => p.kind === "nature").slice(0, 1), places.filter(p => p.kind === "beach" && p.id !== "nature-plage-hassan" && p.image).slice(0, 1)).filter((p): p is Place => Boolean(p));
  const tiles: [string, LucideIcon, T3][] = [
    ["/nature-tourisme/lieux?type=beach", Sun, KINDS.beach], ["/nature-tourisme/lieux?type=nature", Mountain, KINDS.nature], ["/nature-tourisme/lieux?type=monument", BookOpen, KINDS.monument],
    ["/recherche?q=restaurant", UtensilsCrossed, ["Où manger", "أين تأكل", "Where to eat"]], ["/hebergement", BedDouble, ["Où dormir", "أين تقيم", "Where to stay"]], ["/transport", Bus, ["Comment venir", "كيف تصل", "Getting here"]],
  ];
  const day: [string, T3, string][] = [["09:00", ["Balade dans la vieille ville", "جولة في المدينة العتيقة", "Walk through the old town"], "/nature-tourisme/lieux?type=monument"], ["12:30", ["Déjeuner de poisson", "غداء سمك", "Fish lunch"], "/recherche?q=restaurant"], ["15:00", ["Baignade à la plage", "سباحة في الشاطئ", "Swim at the beach"], "/nature-tourisme/lieux?type=beach"], ["18:00", ["Coucher de soleil et café", "غروب الشمس وقهوة", "Sunset and coffee"], "/nature-tourisme/lieux?type=cafe"]];
  const ways: [T3, T3, string][] = [[["Comment venir ?", "كيف تصل؟", "Getting here"], ["Louages, taxis et bus.", "لواج وتاكسي وحافلات.", "Louages, taxis and buses."], "/transport"], [["Où dormir ?", "أين تقيم؟", "Where to stay"], ["Maisons d'hôtes et locations d'été.", "دور ضيافة وكراء صيفي.", "Guesthouses and summer rentals."], "/hebergement"], [["Où manger ?", "أين تأكل؟", "Where to eat"], ["Restaurants et cafés de la ville.", "مطاعم ومقاهي المدينة.", "Restaurants and cafés in town."], "/recherche?q=restaurant"]];
  return (
    <NdShell>
      {({ locale }) => (
        <>
          <div className="nd-container flex flex-col gap-4 pt-5">
            <Breadcrumb items={[["/", tr(HOME, locale)], [null, tr(DISCOVER, locale)]]} locale={locale} />
            <section className="relative flex min-h-[320px] items-end overflow-hidden rounded-2xl bg-[#123f4a] p-4 sm:min-h-[420px] sm:p-10">
              <img src={BEACH_PHOTO} alt="" className="absolute inset-0 size-full object-cover" />
              <div className="relative max-w-xl rounded-xl bg-[#123f4ae6] p-6 text-white"><p className="text-[14px] text-white/85">{tr(["Entre mer et montagne", "بين البحر والجبل", "Between sea and hills"], locale)}</p><h1 className="my-1 text-[32px] font-extrabold leading-tight sm:text-[44px]">{tr(["Découvrir Ras Jebel", "اكتشف رأس الجبل", "Discover Ras Jebel"], locale)}</h1><p className="text-white/85">{tr(["Plages, forêts, patrimoine et bonnes tables, au nord de la Tunisie.", "شواطئ وغابات وتراث وأطباق محلية في شمال تونس.", "Beaches, forests, heritage and good food in northern Tunisia."], locale)}</p></div>
            </section>
          </div>
          <section className="nd-container py-8"><h2 className="mb-5 text-[24px] font-bold sm:text-[28px]">{tr(["Que voulez-vous découvrir ?", "ماذا تريد أن تكتشف؟", "What would you like to discover?"], locale)}</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">{tiles.map(([href, I, label]) => <Link key={href} href={href} className="nd-card flex flex-col items-center gap-3 p-4 text-center hover:border-[var(--nd-brand)]"><span className="grid size-12 place-items-center rounded-full bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><I size={22} aria-hidden /></span><span className="text-[15px] font-semibold">{tr(label, locale)}</span></Link>)}</div></section>
          <section className="nd-container pb-10"><SectionTitle title={tr(["À ne pas manquer", "أماكن لا تفوّتها", "Not to be missed"], locale)} href="/nature-tourisme/lieux" more={["Tous les lieux", "كل الأماكن", "All places"]} locale={locale} />{loading ? <Loading /> : error ? <EmptyState text={tr(["Les lieux sont momentanément indisponibles.", "الأماكن غير متاحة مؤقتًا.", "Places are temporarily unavailable."], locale)} locale={locale} /> : <Grid items={picks} locale={locale} />}</section>
          <section className="nd-container pb-10"><h2 className="mb-5 text-[24px] font-bold sm:text-[28px]">{tr(["Une journée à Ras Jebel", "يوم في رأس الجبل", "A day in Ras Jebel"], locale)}</h2><ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{day.map(([time, label, href]) => <li key={time}><Link href={href} className="flex flex-col gap-1 rounded-xl bg-[var(--nd-brand-soft)] p-4 hover:underline"><span dir="ltr" className="self-start text-[18px] font-extrabold text-[var(--nd-brand)]">{time}</span><span className="font-semibold">{tr(label, locale)}</span></Link></li>)}</ol></section>
          <section className="nd-container grid gap-5 pb-14 md:grid-cols-3">{ways.map(([title, text, href]) => <div key={href} className="nd-card flex flex-col items-start gap-2 p-5"><h2 className="text-[19px] font-bold">{tr(title, locale)}</h2><p className="text-[14px] text-[var(--nd-muted)]">{tr(text, locale)}</p><Link href={href} className="nd-btn nd-btn--m nd-btn--outline !h-9">{tr(["Découvrir", "اكتشف", "Explore"], locale)}<ArrowRight size={15} className="rtl:rotate-180" aria-hidden /></Link></div>)}</section>
        </>
      )}
    </NdShell>
  );
}

/* ---------------------------------- Lieux ---------------------------------- */
export function NdPlaces({ preset }: { preset?: Kind }) {
  const { places, loading, error } = usePlaces();
  const asked = new URLSearchParams(useSearch()).get("type");
  const kind = asked && asked in KINDS ? (asked as Kind) : asked === "all" ? undefined : preset;
  const items = kind ? places.filter(p => p.kind === kind) : places;
  return (
    <NdShell>
      {({ locale }) => {
        const chip = (k: Kind | "all", label: T3) => { const on = (kind ?? "all") === k; return <Link key={k} href={`/nature-tourisme/lieux${k === "all" ? "" : `?type=${k}`}`} aria-current={on ? "page" : undefined} className={`flex h-9 shrink-0 items-center rounded-full border px-4 text-[14px] font-semibold ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white"}`}>{tr(label, locale)}</Link>; };
        const title = kind ? tr(KINDS[kind], locale) : tr(["Lieux à découvrir", "أماكن للاكتشاف", "Places to discover"], locale);
        return (
          <>
            <PageHead crumbs={[["/", tr(HOME, locale)], ["/nature-tourisme", tr(DISCOVER, locale)], [null, title]]} title={title} count={loading ? undefined : items.length} locale={locale}><nav aria-label={tr(["Type de lieu", "نوع المكان", "Type of place"], locale)} className="flex gap-2 overflow-x-auto pb-1">{chip("all", ["Tous", "الكل", "All"])}{(Object.keys(KINDS) as Kind[]).map(k => chip(k, KINDS[k]))}</nav></PageHead>
            <div className="nd-container pb-14">{loading ? <Loading /> : error || !items.length ? <EmptyState text={tr(["Aucun lieu disponible pour le moment.", "لا توجد أماكن متاحة حاليًا.", "No places available right now."], locale)} locale={locale} /> : <Grid items={items} locale={locale} />}</div>
          </>
        );
      }}
    </NdShell>
  );
}

/* ------------------------------- Fiche d'un lieu ------------------------------- */
const TIPS: Record<Kind, T3[]> = {
  beach: [["Prenez de l'eau et de quoi vous protéger du soleil", "احمل الماء وما يقيك من الشمس", "Bring water and sun protection"], ["Venez tôt en juillet et août", "تعالَ مبكرًا في جويلية وأوت", "Arrive early in July and August"], ["Gardez la plage propre", "حافظ على نظافة الشاطئ", "Keep the beach clean"]],
  nature: [["Mettez de bonnes chaussures et prenez de l'eau", "البس حذاءً مناسبًا واحمل الماء", "Wear good shoes and bring water"], ["Pas de feu en forêt", "لا تشعل النار في الغابة", "No fires in the forest"], ["Remportez vos déchets", "خذ نفاياتك معك", "Take your litter home"]],
  monument: [["Portez une tenue adaptée aux lieux de culte", "البس لباسًا محتشمًا في أماكن العبادة", "Dress modestly at places of worship"], ["Évitez les heures de prière pour visiter", "تجنّب أوقات الصلاة عند الزيارة", "Avoid visiting at prayer times"], ["Demandez avant de photographier", "استأذن قبل التصوير", "Ask before taking photos"]],
  cafe: [["Vérifiez les horaires avant de vous déplacer", "تثبّت من أوقات العمل قبل التنقل", "Check opening hours before going"]],
};

export function NdPlaceDetail() {
  const [, params] = useRoute("/nature-tourisme/:id"); const { places, loading } = usePlaces();
  const p = places.find(x => x.id === params?.id);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [params?.id]);
  return (
    <NdShell>
      {({ locale }) => {
        if (!p) return <div className="nd-container py-10">{loading ? <Skeleton h="h-96" /> : <EmptyState text={tr(["Lieu introuvable.", "المكان غير موجود.", "Place not found."], locale)} action={{ href: "/nature-tourisme/lieux", label: ["Tous les lieux", "كل الأماكن", "All places"] }} locale={locale} />}</div>;
        const name = L(p.name, locale);
        const near = places.filter(x => x.id !== p.id).map(x => ({ x, d: km(p, x) })).filter((n): n is { x: Place; d: number } => n.d !== null).sort((a, b) => a.d - b.d).map(n => n.x);
        const others = (near.length ? near : places.filter(x => x.id !== p.id && x.kind === p.kind)).slice(0, 4);
        return (
          <>
            <div className="nd-container flex flex-col gap-5 pb-10 pt-5">
              <Breadcrumb items={[["/nature-tourisme", tr(DISCOVER, locale)], [`/nature-tourisme/lieux?type=${p.kind}`, tr(KINDS[p.kind], locale)], [null, name]]} locale={locale} />
              <div className="flex items-start justify-between gap-3"><div><h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]"><bdi>{name}</bdi></h1><p className="mt-1 text-[15px] text-[var(--nd-muted)]">{L(p.tag, locale)}</p></div><FavoriteButton type="place" slug={p.id} label={name} locale={locale} className="!size-10 shrink-0 border border-[var(--nd-line)]" /></div>
              {p.image && <figure><img src={p.image} alt={name} className={`h-64 w-full rounded-xl sm:h-[440px] ${p.kind === "monument" ? "bg-[#123f4a] object-contain" : "bg-[var(--nd-field)] object-cover"}`} />{p.photoSource && <figcaption className="mt-1.5 text-[12.5px] text-[var(--nd-muted)]"><a href={p.photoSource} target="_blank" rel="noreferrer" className="hover:underline">{tr(["Source de la photo", "مصدر الصورة", "Photo source"], locale)} ↗</a></figcaption>}</figure>}
              <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
                <div className="flex min-w-0 flex-col gap-6">
                  <section><h2 className="mb-2 text-[20px] font-bold">{tr(["À propos du lieu", "عن المكان", "About this place"], locale)}</h2><p className="text-[15px] leading-7">{L(p.description, locale)}</p></section>
                  {p.note && <p className="flex items-start gap-2 rounded-lg bg-[var(--nd-brand-soft)] p-3 text-[14px]"><Info size={16} className="mt-1 shrink-0 text-[var(--nd-brand)]" aria-hidden />{L(p.note, locale)}</p>}
                  <section><h2 className="mb-3 text-[20px] font-bold">{tr(["Conseils", "نصائح", "Tips"], locale)}</h2><ul className="flex flex-col gap-2.5">{TIPS[p.kind].map(t => <li key={t[0]} className="flex items-center gap-3 text-[15px]"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><Check size={16} aria-hidden /></span>{tr(t, locale)}</li>)}</ul></section>
                  <a href={mapsUrl(p)} target="_blank" rel="noreferrer" className="nd-map"><span className="grid size-11 place-items-center rounded-full bg-[var(--nd-brand)] text-white"><MapPin size={20} aria-hidden /></span><span className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold">{tr(["Ouvrir la carte", "افتح الخريطة", "Open map"], locale)}</span></a>
                </div>
                <aside className="nd-card flex flex-col gap-1 p-5 lg:sticky lg:top-4">
                  <h2 className="text-[18px] font-bold">{tr(["Infos pratiques", "معلومات عملية", "Practical info"], locale)}</h2>
                  <InfoRow icon="pin-brand" label={tr(["Où", "المكان", "Where"], locale)} value={<bdi>{L(p.where, locale)}</bdi>} />
                  <InfoRow icon="navigate" label={tr(["Comment y aller", "كيف تصل", "Getting there"], locale)} value={<Link href="/transport" className="nd-link">{tr(["Taxis, louages et bus", "تاكسي ولواج وحافلات", "Taxis, louages and buses"], locale)}</Link>} />
                  {p.phone && <InfoRow icon="phone" label={tr(["Téléphone", "الهاتف", "Phone"], locale)} value={<a href={`tel:${p.phone}`} className="nd-link" dir="ltr">{p.phone}</a>} />}
                  <a href={mapsUrl(p)} target="_blank" rel="noreferrer" className="nd-btn mt-2"><Navigation size={17} aria-hidden />{tr(["Itinéraire", "الاتجاه", "Directions"], locale)}</a>
                  {p.more && <a href={p.more} target="_blank" rel="noreferrer" className="nd-btn nd-btn--outline">{tr(["En savoir plus", "لمزيد من المعلومات", "Learn more"], locale)} ↗</a>}
                </aside>
              </div>
            </div>
            {others.length > 0 && <section className="nd-container border-t border-[var(--nd-line)] pb-14 pt-8"><SectionTitle title={near.length ? tr(["Près d'ici", "بالقرب من هنا", "Nearby"], locale) : tr(["À voir aussi", "شاهد أيضًا", "See also"], locale)} href="/nature-tourisme/lieux" more={["Tous les lieux", "كل الأماكن", "All places"]} locale={locale} /><Grid items={others} locale={locale} /></section>}
          </>
        );
      }}
    </NdShell>
  );
}
