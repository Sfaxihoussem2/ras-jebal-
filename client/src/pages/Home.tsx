import { ReactNode } from "react";
import { Link } from "wouter";
import { BedDouble, BookOpen, Building2, CalendarDays, HeartPulse, LucideIcon, MoreHorizontal, PartyPopper, ShoppingBag, Sparkles, Sun, Tag, Truck, Utensils, Wrench } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { NdShell } from "@/nd/Layout";
import { OfferCard, ProCard, ProductCard, SectionTitle, known } from "@/nd/listing";
import { businessCard, offerCard } from "@/nd/pages/shared";

/* Accueil V2 — Figma « ras-jebal-app », cadre 3:62651. */
const QUICK: [string, LucideIcon, T3][] = [
  ["/offres", Tag, ["Offres", "العروض", "Offers"]],
  ["/commerces?q=restaurant", Utensils, ["Restaurants & cafés", "المطاعم والمقاهي", "Restaurants & cafés"]],
  ["/marketplace", ShoppingBag, ["Shopping", "التسوّق", "Shopping"]],
  ["/prestataires", Wrench, ["Artisans & services", "الحرفيين والخدمات", "Craftsmen & services"]],
  ["/evenementiel", PartyPopper, ["Fêtes", "المناسبات", "Celebrations"]],
  ["/sante", HeartPulse, ["Santé", "الصحة", "Health"]],
  ["/beaute", Sparkles, ["Beauté & soins", "الجمال والعناية", "Beauty & care"]],
  ["/hebergement", BedDouble, ["Hébergement", "الإقامة", "Stays"]],
  ["/immobilier", Building2, ["Immobilier", "العقارات", "Real estate"]],
  ["/evenements", CalendarDays, ["Activités & événements", "الأنشطة والفعاليات", "Activities & events"]],
  ["/guide", BookOpen, ["Guide de la ville", "دليل المدينة", "City guide"]],
  ["/a-proximite", MoreHorizontal, ["Plus", "المزيد", "More"]],
];
const GUIDE: [string, T3, T3][] = [
  ["/meteo", ["Météo", "الطقس", "Weather"], ["Ciel et vent", "السماء والرياح", "Sky and wind"]],
  ["/prieres", ["Heures de prière", "مواقيت الصلاة", "Prayer times"], ["Adhan et rappels", "الأذان والتذكير", "Adhan and reminders"]],
  ["/buses", ["Horaires des bus", "مواقيت الحافلات", "Bus times"], ["Départs", "المغادرات", "Departures"]],
  ["/pharmacies", ["Pharmacies de garde", "صيدليات الحراسة", "Duty pharmacies"], ["Jour et nuit", "ليلاً ونهارًا", "Day and night"]],
  ["/services-publics", ["Services publics", "الخدمات العمومية", "Public services"], ["Adresses et horaires", "العناوين والأوقات", "Addresses and hours"]],
  ["/numeros-utiles", ["Numéros utiles", "أرقام مفيدة", "Useful numbers"], ["Urgences", "الطوارئ", "Emergencies"]],
];
const PLACES: [string, string, T3][] = [
  ["/nature-tourisme", "plage-hassan.jpg", ["Plages", "الشواطئ", "Beaches"]],
  ["/patrimoine", "grande-mosquee-el-ksar.jpg", ["Monuments et patrimoine", "المعالم والتراث", "Landmarks and heritage"]],
  ["/nature-tourisme/lieux", "montagnes-ras-jebel.jpg", ["Nature", "الغابات", "Nature"]],
  ["/hebergement", "cap-zebib.jpg", ["Hébergement", "الإقامة", "Stays"]],
];

const Section = ({ children, tint }: { children: ReactNode; tint?: boolean }) => <section className={`py-10 lg:py-14 ${tint ? "bg-[#f5f6f7]" : ""}`}><div className="nd-container">{children}</div></section>;
const Grid = ({ children }: { children: ReactNode }) => <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{children}</div>;

export default function Home() {
  const stats = trpc.catalog.stats.useQuery();
  const offers = trpc.catalog.bonsPlans.useQuery();
  const categories = trpc.catalog.categories.useQuery();
  const food = categories.data?.items.find((c: any) => /restau|café|cafe/i.test(c.name))?.name;
  const restaurants = trpc.catalog.businesses.useQuery({ page: 1, pageSize: 4, category: food }, { enabled: Boolean(food) });
  const shops = trpc.catalog.businesses.useQuery({ page: 1, pageSize: 4 });
  const products = trpc.catalog.products.useQuery({ page: 1, pageSize: 4 });
  const names = trpc.catalog.names.useQuery();
  const weather = trpc.catalog.weather.useQuery();
  const events = trpc.directory.list.useQuery({ vertical: "events", filters: {}, page: 1, pageSize: 50 });
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = ((events.data?.items ?? []) as any[]).filter(e => String(e.attrs?.date ?? "").slice(0, 10) >= today).sort((a, b) => String(a.attrs.date).localeCompare(String(b.attrs.date))).slice(0, 4);

  return (
    <NdShell hideSearch>
      {({ locale }) => {
        const business = (b: any) => <ProCard key={b.id} locale={locale} data={businessCard(b, (names.data as any)?.[b.id]?.[locale] ?? b.name, locale)} />;
        const counters: [keyof NonNullable<typeof stats.data>, T3][] = [["businesses", ["Commerces", "المحلات", "Businesses"]], ["products", ["Produits", "المنتجات", "Products"]], ["services", ["Services", "الخدمات", "Services"]], ["catalogues", ["Catalogues", "الكتالوجات", "Catalogues"]]];
        return (
          <>
            {/* Hero immersif : 611 px à 1440, photo et voile repris du Figma */}
            <section className="relative flex min-h-[460px] items-center justify-center bg-[#10202c] px-4 text-center lg:min-h-[611px]">
              <img src="/figma/hero-v2.jpg" alt="" className="absolute inset-0 size-full object-cover" />
              <div className="relative w-full max-w-[760px]">
                {weather.data && <Link href="/meteo" className="mb-5 inline-flex items-center gap-3 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-white backdrop-blur"><span className="leading-tight"><bdi dir="ltr" className="block text-[13px] font-bold">{weather.data.temperature}°C</bdi><span className="text-[11px] text-white/80">{tr(["Ras Jebel", "رأس الجبل", "Ras Jebel"], locale)}</span></span><Sun size={22} className="text-[#ffc83d]" aria-hidden /></Link>}
                <h1 className="text-[36px] font-extrabold leading-tight text-white sm:text-[44px]">{tr(["Votre ville,", "مدينتك", "Your town,"], locale)} <span className="bg-gradient-to-l from-[#27c4c4] to-[#1f6bff] bg-clip-text text-transparent">{tr(["plus proche", "أقرب إليك", "closer to you"], locale)}</span></h1>
                <p className="mt-4 text-[18px] text-white/85">{tr(["Découvrez les commerces, offres et services de Ras Jebel", "اكتشف المحلات والعروض والخدمات في رأس الجبل", "Discover shops, offers and services in Ras Jebel"], locale)}</p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-[13px] text-white">
                  <span className="text-white/75">{tr(["Suggestions :", "مقترحات:", "Suggestions:"], locale)}</span>
                  {([["/commerces?q=restaurant", ["Restaurants", "مطاعم", "Restaurants"]], ["/evenementiel/salles", ["Salles des fêtes", "قاعات أفراح", "Wedding venues"]], ["/sante", ["Médecins", "أطباء", "Doctors"]], ["/prestataires", ["Artisans", "حرفيون", "Craftsmen"]]] as [string, T3][]).map(([href, label]) => <Link key={href} href={href} className="rounded-full border border-white/30 bg-white/10 px-3.5 py-1 font-semibold backdrop-blur">{tr(label, locale)}</Link>)}
                </div>
              </div>
            </section>

            {stats.data?.available && (
              <div className="nd-container pt-12"><div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--nd-line)] lg:grid-cols-5">
                {counters.map(([key, label]) => <div key={key} className="border-e border-[var(--nd-line)] p-6 text-center"><p className="text-[30px] font-extrabold">{String(stats.data![key])}</p><p className="text-[13px] text-[var(--nd-muted)]">{tr(label, locale)}</p></div>)}
                <p className="col-span-2 self-center px-6 py-4 text-[15px] font-extrabold text-[#0f7a5c] lg:col-span-1">{tr(["Des informations publiques vérifiées, sans prix ni avis inventés.", "معلومات عامة متحققة، من غير أسعار ولا تقييمات مخترعة.", "Checked public information, with no invented prices or reviews."], locale)}</p>
              </div></div>
            )}

            <Section>
              <SectionTitle locale={locale} title={tr(["Explorez votre ville", "استكشف مدينتك", "Explore your town"], locale)} />
              <Link href="/livraison" className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0f2942] p-5 text-white">
                <span className="flex items-center gap-3"><Truck size={28} aria-hidden /><span><strong className="block text-[18px]">{tr(["Livraison à Ras Jebel", "التوصيل في رأس الجبل", "Delivery in Ras Jebel"], locale)}</strong><span className="text-[14px] text-white/75">{tr(["Restaurants, courses et pharmacie. Paiement en espèces.", "مطاعم، بقالة وصيدلية. الدفع نقدًا عند الاستلام.", "Food, groceries and pharmacy. Cash on delivery."], locale)}</span></span></span>
                <span className="nd-btn nd-btn--neon nd-btn--m">{tr(["Commander", "اطلب الآن", "Order now"], locale)}</span>
              </Link>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {QUICK.map(([href, Icon, label]) => <Link key={href} href={href} className="nd-card flex flex-col items-center gap-3 p-5 text-center text-[14px] font-semibold hover:border-[var(--nd-brand)]"><span className="rounded-xl bg-[#e8f0ff] p-3 text-[#1e6bff]"><Icon size={22} aria-hidden /></span>{tr(label, locale)}</Link>)}
              </div>
            </Section>

            {!!offers.data?.items.length && <Section tint>
              <SectionTitle locale={locale} href="/offres" title={tr(["Dernières offres et remises", "أحدث العروض والتخفيضات", "Latest offers and discounts"], locale)} />
              <Grid>{offers.data.items.slice(0, 4).map((o: any) => <OfferCard key={o.id} locale={locale} data={offerCard(o, locale)} />)}</Grid>
            </Section>}

            {!!restaurants.data?.items.length && <Section>
              <SectionTitle locale={locale} href="/commerces?q=restaurant" title={tr(["Où manger aujourd’hui ?", "وين ناكلوا اليوم؟", "Where to eat today?"], locale)} />
              <Grid>{restaurants.data.items.map(business)}</Grid>
            </Section>}

            <Section>
              <div className="rounded-3xl bg-[#0f2942] p-7 text-white lg:p-12">
                <p className="text-[14px] font-bold text-[var(--rj-neon,#2ef59a)]">{tr(["Fêtes", "المناسبات", "Celebrations"], locale)}</p>
                <h2 className="mt-2 text-[28px] font-extrabold sm:text-[34px]">{tr(["Vous préparez un mariage ou une fête ?", "تحضّر لعرسك أو لمناسبتك؟", "Planning a wedding or a party?"], locale)}</h2>
                <p className="mt-2 text-white/75">{tr(["Tout pour organiser votre événement au même endroit", "كل ما تحتاجه لتنظيم مناسبتك في مكان واحد", "Everything for your event in one place"], locale)}</p>
                <div className="mt-5 flex flex-wrap gap-2.5">{([["/evenementiel/salles", ["Salles", "قاعات الأفراح", "Venues"]], ["/evenementiel/photographes", ["Photographes", "التصوير", "Photographers"]], ["/evenementiel/prestataires", ["Prestataires", "المرطبات والحلويات", "Providers"]], ["/evenementiel/tenues", ["Tenues", "الأزياء", "Outfits"]], ["/evenementiel/materiel", ["Matériel", "كراء المعدات", "Equipment"]]] as [string, T3][]).map(([href, label]) => <Link key={href} href={href} className="rounded-full border border-white/30 px-4 py-2 text-[14px] font-semibold">{tr(label, locale)}</Link>)}</div>
                <Link href="/evenementiel" className="nd-btn nd-btn--neon nd-btn--m mt-6">{tr(["Découvrir les services", "اكتشف خدمات المناسبات", "Discover event services"], locale)}</Link>
              </div>
            </Section>

            {!!shops.data?.items.length && <Section tint>
              <SectionTitle locale={locale} href="/commerces" title={tr(["Services près de chez vous", "خدمات قريبة منك", "Services near you"], locale)} />
              <Grid>{shops.data.items.map(business)}</Grid>
            </Section>}

            {!!products.data?.items.length && <Section>
              <SectionTitle locale={locale} href="/marketplace" title={tr(["Achetez dans les boutiques de la ville", "تسوّق من محلات مدينتك", "Shop from local stores"], locale)} />
              <Grid>{products.data.items.map((p: any) => <ProductCard key={p.id} locale={locale} data={{ href: `/produits/${p.slug}`, slug: p.slug, title: p.name, price: known(p.price), store: p.storeName, image: p.image }} />)}</Grid>
            </Section>}

            {!!upcoming.length && <Section>
              <SectionTitle locale={locale} href="/evenements" title={tr(["Que se passe-t-il à Ras Jebel ?", "شنوة فما في رأس الجبل؟", "What’s on in Ras Jebel?"], locale)} />
              <Grid>{upcoming.map(e => <Link key={e.id} href="/evenements" className="nd-card p-4"><bdi className="text-[13px] font-bold text-[var(--nd-brand)]">{String(e.attrs.date).slice(0, 10)}</bdi><h3 className="mt-1 text-[16px] font-bold"><bdi>{e.title}</bdi></h3></Link>)}</Grid>
            </Section>}

            <section className="bg-[#0f2942] py-12 text-white">
              <div className="nd-container">
                <h2 className="mb-5 text-[26px] font-bold">{tr(["Le guide de votre quotidien", "دليل حياتك اليومية", "Your daily guide"], locale)}</h2>
                <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">{GUIDE.map(([href, title, note]) => <Link key={href} href={href} className="rounded-2xl bg-white p-4 text-center text-[#07131f]"><strong className="block text-[14px]">{tr(title, locale)}</strong><span className="text-[12.5px] text-[#64748b]">{tr(note, locale)}</span></Link>)}</div>
              </div>
            </section>

            <Section>
              <SectionTitle locale={locale} href="/nature-tourisme" title={tr(["Découvrez la beauté de Ras Jebel", "اكتشف جمال رأس الجبل", "Discover the beauty of Ras Jebel"], locale)} />
              <Grid>{PLACES.map(([href, image, label]) => <Link key={href} href={href} className="relative block h-[240px] overflow-hidden rounded-2xl"><img src={`/rasjebel/${image}`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07131f]/85 to-transparent p-4 text-[18px] font-bold text-white">{tr(label, locale)}</span></Link>)}</Grid>
            </Section>

            <Section>
              <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-[#0f2942] p-7 text-white lg:p-10">
                <div><h2 className="text-[26px] font-extrabold">{tr(["Vous avez un projet ou un commerce à Ras Jebel ?", "عندك مشروع أو محل في رأس الجبل؟", "Do you have a business in Ras Jebel?"], locale)}</h2><p className="mt-2 text-white/75">{tr(["Présentez votre activité et recevez des appels.", "عرّف بنشاطك ووصّل خدماتك لحرفاء جدد.", "Show your business and reach new customers."], locale)}</p></div>
                <Link href="/pro/inscription" className="nd-btn nd-btn--neon nd-btn--m">{tr(["Ajouter mon activité gratuitement", "أضف نشاطك مجانًا", "Add my business for free"], locale)}</Link>
              </div>
            </Section>
          </>
        );
      }}
    </NdShell>
  );
}
