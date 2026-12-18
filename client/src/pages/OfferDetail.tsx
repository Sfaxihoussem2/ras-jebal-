import { Link, useRoute } from "wouter";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";

export default function OfferDetail() {
  const [, params] = useRoute("/offres/:slug");
  const { locale, setLocale, t } = useLocale();
  const query = trpc.catalog.offerBySlug.useQuery({ slug: params?.slug ?? "" }, { enabled: Boolean(params?.slug) });
  const offer = query.data;
  return <div className="min-h-screen bg-[#f3f8f2] text-[#0c1514]"><Header locale={locale} setLocale={setLocale} t={t} /><main className="container py-12">
    {query.isPending ? <p>Chargement…</p> : query.isError ? <p role="alert">Impossible de charger cette offre.</p> : !offer ? <p>Cette offre n’est plus disponible.</p> : <article className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-[#dee2d6] bg-white shadow-sm">
      {offer.image ? <img src={offer.image} alt="" className="h-64 w-full object-cover" /> : null}
      <div className="space-y-5 p-6 sm:p-10"><p className="text-sm font-bold uppercase tracking-[0.16em] text-[#ff6b35]">{offer.category} · {offer.merchantName}</p><h1 className="text-3xl font-extrabold sm:text-5xl">{offer.title}</h1><p className="leading-8 text-[#5e6670]">{offer.description}</p><div className="flex flex-wrap gap-3 text-sm font-semibold"><span>{offer.originalPrice ?? ""}</span><span className="text-[#004e89]">{offer.discountedPrice ?? ""}</span><span>{offer.discountPercentage ? `-${offer.discountPercentage}%` : ""}</span></div><p className="text-sm text-[#5e6670]">Valable du {new Date(offer.startsAt).toLocaleDateString(locale)} au {new Date(offer.expiresAt).toLocaleDateString(locale)}</p><Link href="/" className="inline-flex rounded-full bg-[#004e89] px-5 py-3 font-bold text-white">Retour à l’accueil</Link></div>
    </article>}
  </main><Footer t={t} locale={locale} /></div>;
}
