import { ExternalLink, Mountain, Waves, Trees, MapPin } from "lucide-react";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { GoogleMapsButton } from "@/components/GoogleMapsButton";

type NaturePlace = {
  name: string;
  description: string;
  location: string;
  coordinates?: { lat: number; lng: number };
  mapQuery: string;
  image: string;
  imageSourceUrl: string;
  sourceUrl?: string;
  category: "beach" | "mountain" | "lake" | "forest";
};

const naturePlaces: NaturePlace[] = [
  {
    name: "Plage Hassen — Aïn Charchara",
    description:
      "Une plage côtière connue localement sous les noms de Bhar Hassen et Aïn Charchara. Les sources la décrivent comme un espace de bord de mer fréquenté par les habitants et les visiteurs, avec un paysage mêlant sable et rochers.",
    location: "Aïn Charchara, Ras Jebel, près du littoral.",
    coordinates: { lat: 37.22803, lng: 10.1451 },
    mapQuery: "Plage Hassen Aïn Charchara, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Ras%20jebel%20beach%20and%20forest%20during%20sunset.jpg?width=1200",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Ras_jebel_beach_and_forest_during_sunset.jpg",
    sourceUrl: "https://www.tuniscope.com/article/96968/harrer-el-wakt/jaw/ras-jebel-331415",
    category: "beach",
  },
  {
    name: "Plage Kayes",
    description:
      "Une plage de la côte de Ras Jebel citée parmi les espaces côtiers alternant bassins rocheux et zones sableuses. Elle est distincte de Plage Hassen/Aïn Charchara.",
    location: "Littoral de Ras Jebel, en direction de Chatt Mami et Cap Zebib.",
    mapQuery: "Plage Kayas, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/PlageRasJebelTunisie2010.JPG?width=1200",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/Category:Beaches_of_Ras_Jebel",
    sourceUrl:
      "https://kounouzna.com/%D8%AA%D8%A7%D8%B1%D9%8A%D8%AE-%D9%8A%D9%81%D9%88%D8%AD-%D8%A8%D8%A7%D9%84%D9%8A%D8%A7%D8%B3%D9%85%D9%8A%D9%86-%D8%B1%D8%A3%D8%B3-%D8%A7%D9%84%D8%AC%D8%A8%D9%84-%D8%A3%D9%84%D9%82-%D8%A7%D9%84%D8%A3%D9%86%D8%AF%D9%84%D8%B3-%D8%A7%D9%84/",
    category: "beach",
  },
  {
    name: "Montagnes et parcours de randonnée",
    description:
      "Les reliefs de Ras Jebel et de sa délégation sont fréquentés pour la randonnée et les parcours de plein air. Les itinéraires communautaires recensés autour de Rass el Djebel montrent des parcours de randonnée et de trail de niveaux et de distances différents.",
    location: "Reliefs de la délégation de Ras Jebel, entre la ville et les zones côtières.",
    mapQuery: "Montagnes de Ras Jebel, Bizerte, Tunisia",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/RasJebelPlain.JPG?width=1200",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/Category:Ras_Jebel",
    sourceUrl: "https://it.wikiloc.com/percorsi/outdoor/tunisia/banzart/rass-el-djebel",
    category: "mountain",
  },
  {
    name: "Garaat (Garya)",
    description:
      "Ce nom est conservé séparément à la demande de l’utilisateur. Les recherches cartographiques publiques consultées ne fournissent pas de point GPS vérifiable pour un lac portant exactement ce nom à Ras Jebel. Il ne doit pas être confondu avec El Garia, qui est une localité, ni avec Garaat El Mabtouh ou d’autres plans d’eau du gouvernorat.",
    location: "Localisation exacte du lac non publiée ou non confirmée dans les sources consultées.",
    mapQuery: "Garaat Garya, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/RasJebelPlain.JPG?width=1200",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/Category:Ras_Jebel",
    category: "lake",
  },
  {
    name: "Forêt côtière de Ras Jebel — Aïn Charchara",
    description:
      "La forêt côtière de Ras Jebel forme un espace naturel entre la ville et le littoral. Une source locale décrit une forêt d’environ 188 hectares, avec des arbres méditerranéens, des plantes aromatiques et une faune variée.",
    location: "Secteur forestier côtier de Ras Jebel, autour d’Aïn Charchara.",
    mapQuery: "Forêt Aïn Charchara, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Ras%20jebel%20beach%20and%20forest%20during%20sunset.jpg?width=1200",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Ras_jebel_beach_and_forest_during_sunset.jpg",
    sourceUrl:
      "https://kounouzna.com/%D8%AA%D8%A7%D8%B1%D9%8A%D8%AE-%D9%8A%D9%81%D9%88%D8%AD-%D8%A8%D8%A7%D9%84%D9%8A%D8%A7%D8%B3%D9%85%D9%8A%D9%86-%D8%B1%D8%A3%D8%B3-%D8%A7%D9%84%D8%AC%D8%A8%D9%84-%D8%A3%D9%84%D9%82-%D8%A7%D9%84%D8%A3%D9%86%D8%AF%D9%84%D8%B3-%D8%A7%D9%84/",
    category: "forest",
  },
  {
    name: "Chatt Mami",
    description:
      "Un espace littoral présenté comme la plus grande plage de Ras Jebel, avec près de deux kilomètres de longueur selon la source documentaire. Il est associé aux promenades familiales et aux activités nautiques.",
    location: "Littoral de Ras Jebel, vers Cap Zebib.",
    mapQuery: "Chatt Mami, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Ras%20jebel%20beach%20and%20forest%20during%20sunset.jpg?width=1200",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Ras_jebel_beach_and_forest_during_sunset.jpg",
    sourceUrl:
      "https://kounouzna.com/%D8%AA%D8%A7%D8%B1%D9%8A%D8%AE-%D9%8A%D9%81%D9%88%D8%AD-%D8%A8%D8%A7%D9%84%D9%8A%D8%A7%D8%B3%D9%85%D9%8A%D9%86-%D8%B1%D8%A3%D8%B3-%D8%A7%D9%84%D8%AC%D8%A8%D9%84-%D8%A3%D9%84%D9%82-%D8%A7%D9%84%D8%A3%D9%86%D8%AF%D9%84%D8%B3-%D8%A7%D9%84%D8%B0%D9%8A-%D9%84%D8%A7-%D9%8A%D8%BA%D9%8A%D8%A8/",
    category: "beach",
  },
];

const copy = {
  ar: {
    eyebrow: "الطبيعة والسياحة",
    title: "الطبيعة والسياحة في رأس الجبل",
    intro: "شواطئ وغابات ومسالك طبيعية موثقة بمصادر عامة.",
    location: "الموقع",
    gps: "الإحداثيات",
    gpsUnavailable: "الإحداثيات الدقيقة غير منشورة",
    maps: "افتح في Google Maps",
    more: "لمزيد من المعلومات",
    source: "مصدر وثائقي",
    photo: "الصورة",
  },
  fr: {
    eyebrow: "Évasion locale",
    title: "Nature et tourisme à Ras Jebel",
    intro: "Plages, forêts, reliefs et espaces naturels documentés par des sources publiques.",
    location: "Localisation",
    gps: "GPS",
    gpsUnavailable: "Coordonnées exactes non publiées",
    maps: "Ouvrir dans Google Maps",
    more: "En savoir plus",
    source: "Source documentaire",
    photo: "Photo",
  },
  en: {
    eyebrow: "Local escape",
    title: "Nature and tourism in Ras Jebel",
    intro: "Beaches, forests, reliefs and natural spaces documented by public sources.",
    location: "Location",
    gps: "GPS",
    gpsUnavailable: "Exact coordinates not published",
    maps: "Open in Google Maps",
    more: "Learn more",
    source: "Documentary source",
    photo: "Photo",
  },
} as const;

const categoryIcon = {
  beach: Waves,
  mountain: Mountain,
  lake: Waves,
  forest: Trees,
};

export default function NatureTourisme() {
  const { locale, setLocale, t } = useLocale();
  const text = copy[locale];

  return (
    <div className="min-h-screen bg-[#f7faf7] text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif">
      <Header locale={locale} setLocale={setLocale} t={t} />
      <main className="container py-10 lg:py-14">
        <section className="relative overflow-hidden rounded-[28px] bg-[#0c1514] px-6 py-10 text-white sm:px-10 lg:px-14">
          <div className="relative z-10 max-w-3xl">
            <span className="inline-flex rounded-full border border-[#fcb07e]/50 bg-white/10 px-4 py-1.5 text-sm font-bold text-[#fcb07e]">
              {text.eyebrow}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-6xl">{text.title}</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/70 sm:text-lg">{text.intro}</p>
          </div>
          <Mountain className="absolute -end-8 -bottom-12 size-64 text-white/5" aria-hidden="true" />
        </section>

        <section aria-label={text.title} className="mt-8 grid gap-5 md:grid-cols-2">
          {naturePlaces.map((place) => {
            const Icon = categoryIcon[place.category];
            return (
              <article key={place.name} className="overflow-hidden rounded-[22px] border border-[#d8e1da] bg-white shadow-[0_8px_24px_rgba(13,20,20,0.05)]">
                <img src={place.image} alt={`${text.photo} : ${place.name}`} className="h-64 w-full object-cover" loading="lazy" />
                <div className="p-6">
                  <div className="flex items-start gap-3">
                    <Icon size={24} className="mt-1 shrink-0 text-[#ff6b35]" aria-hidden="true" />
                    <h2 className="text-2xl font-extrabold leading-tight">{place.name}</h2>
                  </div>
                  <p className="mt-4 text-sm leading-7 text-[#5e6670]">{place.description}</p>
                  <div className="mt-4 flex items-start gap-2 text-sm font-semibold text-[#5e6670]">
                    <MapPin size={18} className="mt-0.5 shrink-0 text-[#ff6b35]" aria-hidden="true" />
                    <span><strong className="text-[#0c1514]">{text.location} :</strong> {place.location}</span>
                  </div>
                  <p className="mt-3 text-xs font-semibold text-[#7a8580]">
                    {text.gps} : {place.coordinates ? `${place.coordinates.lat}, ${place.coordinates.lng}` : text.gpsUnavailable}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1ed] pt-4">
                    <a href={place.imageSourceUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#7a8580] underline-offset-2 hover:underline">
                      {text.photo}
                    </a>
                    <div className="flex flex-wrap justify-end gap-2">
                      <GoogleMapsButton lat={place.coordinates?.lat} lng={place.coordinates?.lng} query={place.mapQuery} label={text.maps} variant="compact" />
                      {place.sourceUrl && (
                        <a href={place.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#004e89] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#003d6b]">
                          {text.more}
                          <ExternalLink size={15} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </main>
      <Footer t={t} locale={locale} />
    </div>
  );
}
