import { ArrowLeft, ExternalLink, Globe, Heart, MapPin, MessageCircle, Phone, Share2 } from "lucide-react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Footer, Header, ProductCard, ServiceCard, useLocale } from "@/components/marketplace";
import { getRestaurantMedia } from "@/lib/restaurantMedia";

const BUSINESS_LOGOS: Record<string, string> = {
  "acacia-cafe-restaurant-67": "/acacia-logo.jpg",
};

const BUSINESS_COVERS: Record<string, string> = {
  "acacia-cafe-restaurant-67": "/acacia-cover.jpg",
};

export default function BusinessDetail() {
  const { locale, setLocale, t } = useLocale();
  const [, params] = useRoute("/commerces/:slug");
  const result = trpc.catalog.businessBySlug.useQuery(
    { slug: params?.slug ?? "" },
    { enabled: Boolean(params?.slug) }
  );

  if (result.isLoading) return <Loading t={t} />;
  if (!result.data) return <NotFound t={t} />;

  const { business, products, services, catalogues } = result.data;
  const restaurantMedia = getRestaurantMedia(business.name);
  const verified = business.verification?.toLowerCase().includes("confirm");
  const source = business.source?.split("; ")[0];
  const logoSrc = params?.slug ? BUSINESS_LOGOS[params.slug] : undefined;
  const coverSrc = (params?.slug ? BUSINESS_COVERS[params.slug] : undefined) ?? restaurantMedia?.cover;
  const websiteUrl = params?.slug === "acacia-cafe-restaurant-67" 
    ? `/commerces/${business.slug}/site`
    : (business.website && business.website !== "Non trouvé" ? business.website : undefined);

  return (
    <div className="min-h-screen bg-white text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />
      <main className="py-12 lg:py-16">
        <div className="container">
          <Link
            href="/commerces"
            className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#5e6670] hover:text-[#004e89] transition-colors"
          >
            <ArrowLeft size={15} /> Retour aux commerces
          </Link>

          {coverSrc ? (
            <section className="detail-cover-with-image">
              <div className="detail-cover-bg">
                <img src={coverSrc} alt={business.name} />
              </div>
              <div className="detail-cover-overlay">
                <div className="flex flex-col gap-6 md:flex-row md:items-end">
                  {logoSrc ? (
                    <img src={logoSrc} alt={business.name} className="business-logo-img" />
                  ) : (
                    <div className="business-initials !h-24 !w-24 !rounded-3xl !text-2xl">
                      {business.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="business-category">{business.category}</span>
                      {verified && (
                        <span className="verified-badge">
                          <span className="sr-only">{t.verified}</span>✓
                        </span>
                      )}
                    </div>
                    <h1 className="text-3xl font-extrabold tracking-[-.055em] text-white md:text-5xl">
                      {business.name}
                    </h1>
                    <p className="mt-3 max-w-3xl leading-7 text-white/80">
                      {business.description !== "Non trouvé" ? business.description : t.noData}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={business.phone !== "Non trouvé" ? `tel:${business.phone}` : undefined}
                      className="primary-button bg-white text-ink hover:bg-teal-50"
                    >
                      <Phone size={16} /> Appeler
                    </a>
                    {websiteUrl ? (
                      websiteUrl.startsWith("http") ? (
                        <a
                          href={websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="secondary-button border-white/40 text-white hover:bg-white/20 inline-flex items-center gap-2"
                        >
                          <Globe size={16} /> Site web
                        </a>
                      ) : (
                        <Link
                          href={websiteUrl}
                          className="secondary-button border-white/40 text-white hover:bg-white/20 inline-flex items-center gap-2"
                        >
                          <Globe size={16} /> Site web
                        </Link>
                      )
                    ) : (
                      <a
                        href={
                          business.whatsapp !== "Non trouvé"
                            ? `https://wa.me/${business.whatsapp?.replace(/\D/g, "")}`
                            : undefined
                        }
                        className="secondary-button border-white/40 text-white hover:bg-white/20"
                      >
                        <MessageCircle size={16} /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="detail-cover">
              <div className="flex flex-col gap-6 md:flex-row md:items-end">
                {logoSrc ? (
                  <img src={logoSrc} alt={business.name} className="business-logo-img" />
                ) : (
                  <div className="business-initials !h-24 !w-24 !rounded-3xl !text-2xl">
                    {business.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="business-category">{business.category}</span>
                    {verified && (
                      <span className="verified-badge">
                        <span className="sr-only">{t.verified}</span>✓
                      </span>
                    )}
                  </div>
                  <h1 className="text-3xl font-extrabold tracking-[-.055em] text-ink md:text-5xl">
                    {business.name}
                  </h1>
                  <p className="mt-3 max-w-3xl leading-7 text-slate-600">
                    {business.description !== "Non trouvé" ? business.description : t.noData}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={business.phone !== "Non trouvé" ? `tel:${business.phone}` : undefined}
                    className="primary-button"
                  >
                    <Phone size={16} /> Appeler
                  </a>
                  {websiteUrl ? (
                    websiteUrl.startsWith("http") ? (
                      <a
                        href={websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="secondary-button inline-flex items-center gap-2"
                      >
                        <Globe size={16} /> Site web
                      </a>
                    ) : (
                      <Link
                        href={websiteUrl}
                        className="secondary-button inline-flex items-center gap-2"
                      >
                        <Globe size={16} /> Site web
                      </Link>
                    )
                  ) : (
                    <a
                      href={
                        business.whatsapp !== "Non trouvé"
                          ? `https://wa.me/${business.whatsapp?.replace(/\D/g, "")}`
                          : undefined
                      }
                      className="secondary-button"
                    >
                      <MessageCircle size={16} /> WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </section>
          )}

          {restaurantMedia?.photos.length ? (
            <section className="restaurant-gallery" aria-label={`Photos de ${business.name}`}>
              {restaurantMedia.photos.map((photo, index) => (
                <img key={photo} src={photo} alt={`${business.name} — photo ${index + 1}`} loading="lazy" />
              ))}
            </section>
          ) : null}

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_330px]">
            <div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Info label="Adresse" value={business.address} icon={<MapPin size={16} />} />
                <Info label="Horaires" value={business.hours} icon={<span>◷</span>} />
                <Info label="Vérification" value={business.verifiedAt} icon={<span>✓</span>} />
                <Info label="Livraison / paiement" value={business.deliveryPayment} icon={<span>↗</span>} />
              </div>

              <div className="mt-8 flex flex-wrap gap-2 border-b border-[#dee2d6] pb-3 text-sm font-bold text-[#5e6670]">
                <a href="#overview" className="rounded-full bg-[#004e89] px-4 py-2 text-white">Aperçu</a>
                <a href="#products" className="rounded-full px-4 py-2 hover:bg-[#f3f8f2] hover:text-[#004e89]">Produits</a>
                <a href="#services" className="rounded-full px-4 py-2 hover:bg-[#f3f8f2] hover:text-[#004e89]">Services</a>
                <a href="#catalogues" className="rounded-full px-4 py-2 hover:bg-[#f3f8f2] hover:text-[#004e89]">Catalogues</a>
              </div>

              <section id="overview" className="py-8">
                <h2 className="mb-4 text-2xl font-extrabold text-ink">À propos</h2>
                <p className="max-w-3xl leading-8 text-slate-600">
                  {business.services !== "Non trouvé" ? business.services : t.noData}.{" "}
                  {business.products !== "Non trouvé" ? business.products : ""}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button className="secondary-button"><Heart size={16} /> {t.favorites}</button>
                  <button className="secondary-button"><Share2 size={16} /> Partager</button>
                  {source && source !== "Non trouvé" && (
                    <a className="secondary-button" href={source} target="_blank" rel="noreferrer">
                      <ExternalLink size={15} /> {t.source}
                    </a>
                  )}
                </div>
              </section>

              <section id="products" className="py-8">
                <h2 className="mb-5 text-2xl font-extrabold text-ink">Produits et offres</h2>
                {products.length ? (
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                    {products.map((item) => (
                      <ProductCard key={item.id} item={item} t={t} />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">{t.noData}</div>
                )}
              </section>

              <section id="services" className="py-8">
                <h2 className="mb-5 text-2xl font-extrabold text-ink">Services</h2>
                {services.length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {services.map((item) => (
                      <ServiceCard key={item.id} item={item} t={t} />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">{t.noData}</div>
                )}
              </section>

              <section id="catalogues" className="py-8">
                <h2 className="mb-5 text-2xl font-extrabold text-ink">Catalogues et publications</h2>
                {catalogues.length ? (
                  <div className="grid gap-3">
                    {catalogues.map((item) => (
                      <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-[.13em] text-orange-600">{item.type}</p>
                            <h3 className="mt-2 font-extrabold text-ink">{item.description}</h3>
                          </div>
                          <span className="text-xs font-semibold text-slate-400">{item.checkedAt}</span>
                        </div>
                        {item.source && item.source !== "Non trouvé" && (
                          <a
                            href={item.source.split("; ")[0]}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-700"
                          >
                            Consulter la source <ExternalLink size={13} />
                          </a>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">{t.noData}</div>
                )}
              </section>
            </div>

            <aside className="space-y-4">
              <div className="map-card relative min-h-[250px]">
                {business.gps !== "Non trouvé" && (
                  <div className="absolute start-[45%] top-[35%] map-pin">
                    <MapPin size={15} />
                  </div>
                )}
                <div className="absolute bottom-4 start-4 rounded-xl bg-white/85 px-3 py-2 text-xs font-bold text-ink">
                  {business.gps !== "Non trouvé" ? business.gps : t.addressMissing}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="font-extrabold text-ink">Contact</h3>
                <p className="mt-3 text-sm text-slate-500">
                  {business.phone !== "Non trouvé" ? business.phone : t.noData}
                </p>
                <div className="mt-4 grid gap-2">
                  {websiteUrl && (
                    websiteUrl.startsWith("http") ? (
                      <a
                        className="primary-button bg-[#16332A] hover:bg-[#20493c] text-white flex items-center justify-center gap-2 text-xs"
                        href={websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Globe size={14} /> Site web officiel
                      </a>
                    ) : (
                      <Link
                        className="primary-button bg-[#16332A] hover:bg-[#20493c] text-white flex items-center justify-center gap-2 text-xs"
                        href={websiteUrl}
                      >
                        <Globe size={14} /> Site web officiel
                      </Link>
                    )
                  )}
                  <a
                    className="secondary-button"
                    href={business.facebook && business.facebook !== "Non trouvé" ? business.facebook : undefined}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Facebook
                  </a>
                  <a
                    className="secondary-button"
                    href={business.instagram && business.instagram !== "Non trouvé" ? business.instagram : undefined}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Instagram
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer t={t} />
    </div>
  );
}

function Info({ label, value, icon }: { label: string; value: string | null; icon: React.ReactNode }) {
  return (
    <div className="rounded-[20px] border border-[#dee2d6] bg-[#f3f8f2] p-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.1em] text-[#004e89]">
        <span className="text-[#ff6b35]">{icon}</span>
        {label}
      </div>
      <p className="mt-3 text-sm leading-6 text-[#0c1514]">
        {value && value !== "Non trouvé" ? value : "Non trouvé"}
      </p>
    </div>
  );
}

function Loading({ t }: { t: ReturnType<typeof import("@/lib/i18n").getCopy> }) {
  return (
    <>
      <Header locale="fr" setLocale={() => {}} t={t} />
      <main className="page-shell">
        <div className="container">
          <div className="empty-state">Chargement…</div>
        </div>
      </main>
    </>
  );
}

function NotFound({ t }: { t: ReturnType<typeof import("@/lib/i18n").getCopy> }) {
  return (
    <>
      <Header locale="fr" setLocale={() => {}} t={t} />
      <main className="page-shell">
        <div className="container">
          <div className="empty-state">
            <p>{t.empty}</p>
            <Link href="/commerces" className="primary-button">
              Voir les commerces
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
