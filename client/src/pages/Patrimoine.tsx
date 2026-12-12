import { ExternalLink, Landmark, MapPin } from "lucide-react";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { GoogleMapsButton } from "@/components/GoogleMapsButton";

type HeritagePlace = {
  name: string;
  description: string;
  location: string;
  mapQuery: string;
  image: string;
  sourceUrl: string;
};

const heritagePlaces: HeritagePlace[] = [
  {
    name: "Sidi El Arbi — le wali et la zaouïa",
    description:
      "La zaouïa du cheikh El Arbi Ben Hammou, dont le décès est situé en 1759 selon les récits présentés par JCI. Le complexe comprend notamment un espace funéraire, une cour, une mosquée, un kouttab, une salle d’ablutions et des pièces pour les étudiants. Ses décors comprennent des carreaux de faïence et des ornements en plâtre.",
    location:
      "Aux limites sud de Ras Jebel, près de l’espace artisanal et des anciens fours de poterie.",
    mapQuery: "Zaouia Sidi El Arbi, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://www.jcirasjebel.tn/wp-content/uploads/2024/05/sidi-el-arbi-10-scaled-e1755352166659-768x1038.jpg",
    sourceUrl: "https://www.jcirasjebel.tn/index.php/2024/05/10/sidi-el-arbi/",
  },
  {
    name: "Maqam de la Sayedda El Ajoula",
    description:
      "Le maqam est consacré à Hawa, connue sous le nom d’El Ajoula. JCI situe son décès en octobre 1799 et rapporte la place particulière qu’elle occupait dans la mémoire des habitants de Ras Jebel. Le lieu comprend notamment une cour, la maison du mausolée surmontée d’une coupole et plusieurs dépendances.",
    location:
      "Houma Draïb, à l’extrémité nord de la zone résidentielle, avec vue sur le cimetière et la plaine côtière.",
    mapQuery: "Maqam Sayedda El Ajoula, Houma Draïb, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://www.jcirasjebel.tn/wp-content/uploads/2024/05/5-7-scaled-e1755358112394-768x1027.jpg",
    sourceUrl: "https://www.jcirasjebel.tn/index.php/2024/05/10/lajoula/",
  },
  {
    name: "La Grande Mosquée — جامع القصر",
    description:
      "La Grande Mosquée de Ras Jebel, aussi appelée جامع القصر, a été fondée à la fin du XVe siècle. JCI indique que la première prière du vendredi y a été célébrée le 1er Ramadan 904 de l’Hégire, correspondant au 12 avril 1499. Le monument comprend une salle de prière et une cour entourée de galeries, avec une minaret d’environ 25 mètres.",
    location: "Houma El Kasr, Ras Jebel. La superficie indiquée par JCI est d’environ 800 m².",
    mapQuery: "Grande Mosquée جامع القصر, Houma El Kasr, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://www.jcirasjebel.tn/wp-content/uploads/2024/05/1-scaled-e1755356756245-768x1247.jpg",
    sourceUrl: "https://www.jcirasjebel.tn/index.php/2024/05/10/mosque-lkbir/",
  },
  {
    name: "Jamaa El Qarya — جامع القرية",
    description:
      "JCI indique que la mosquée a été reconstruite en 1948 à la demande des habitants, la Grande Mosquée ne pouvant plus accueillir tous les fidèles. Elle est devenue la deuxième mosquée de prêche de la ville en 1952. L’article décrit également les transformations du bâtiment et sa minaret hexagonale.",
    location: "L’espace de la place des Martyrs, Ras Jebel.",
    mapQuery: "Jamaa El Qarya, Place des Martyrs, Ras Jebel, Bizerte, Tunisia",
    image:
      "https://www.jcirasjebel.tn/wp-content/uploads/2024/05/k-scaled-e1755347381904-768x1249.jpg",
    sourceUrl: "https://www.jcirasjebel.tn/index.php/2024/05/10/mosque-kariya/",
  },
];

const copy = {
  ar: {
    eyebrow: "معالم رأس الجبل",
    title: "معالم وتراث رأس الجبل",
    intro: "أماكن تاريخية موثقة من موقع JCI Ras Jebel.",
    location: "الموقع",
    more: "لمزيد من المعلومات",
    source: "المصدر: JCI Ras Jebel",
    maps: "الموقع على Google Maps",
  },
  fr: {
    eyebrow: "Mémoire locale",
    title: "Monuments et patrimoine de Ras Jebel",
    intro: "Découvrez les lieux historiques documentés par JCI Ras Jebel.",
    location: "Localisation",
    more: "En savoir plus",
    source: "Source : JCI Ras Jebel",
    maps: "Voir sur Google Maps",
  },
  en: {
    eyebrow: "Local heritage",
    title: "Monuments and heritage of Ras Jebel",
    intro: "Discover historical places documented by JCI Ras Jebel.",
    location: "Location",
    more: "Learn more",
    source: "Source: JCI Ras Jebel",
    maps: "View on Google Maps",
  },
} as const;

export default function Patrimoine() {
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
          <Landmark className="absolute -end-8 -bottom-12 size-64 text-white/5" aria-hidden="true" />
        </section>

        <section aria-label={text.title} className="mt-8 grid gap-5 md:grid-cols-2">
          {heritagePlaces.map((place) => (
            <article key={place.sourceUrl} className="overflow-hidden rounded-[22px] border border-[#d8e1da] bg-white shadow-[0_8px_24px_rgba(13,20,20,0.05)]">
              <img src={place.image} alt={place.name} className="h-64 w-full object-cover" loading="lazy" />
              <div className="p-6">
                <h2 className="text-2xl font-extrabold leading-tight">{place.name}</h2>
                <p className="mt-4 text-sm leading-7 text-[#5e6670]">{place.description}</p>
                <div className="mt-4 flex items-start gap-2 text-sm font-semibold text-[#5e6670]">
                  <MapPin size={18} className="mt-0.5 shrink-0 text-[#ff6b35]" aria-hidden="true" />
                  <span><strong className="text-[#0c1514]">{text.location} :</strong> {place.location}</span>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1ed] pt-4">
                  <span className="text-xs font-semibold text-[#7a8580]">{text.source}</span>
                  <div className="flex flex-wrap justify-end gap-2">
                    <GoogleMapsButton query={place.mapQuery} label={text.maps} variant="compact" />
                    <a href={place.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#004e89] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#003d6b]">
                      {text.more}
                      <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>
      <Footer t={t} locale={locale} />
    </div>
  );
}
