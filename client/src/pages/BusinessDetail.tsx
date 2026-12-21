import { ArrowLeft, ExternalLink, Globe, Heart, MapPin, MessageCircle, Phone, Share2 } from "lucide-react";
import { useEffect } from "react";
import { Link, useRoute } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useBusinessName } from "@/lib/businessName";
import { localizeCategory, localizeField } from "@/lib/i18n";
import { Footer, Header, ProductCard, ServiceCard, useLocale } from "@/components/marketplace";
import { getRestaurantMedia } from "@/lib/restaurantMedia";
import { BusinessQueue } from "@/pages/salon/QueueCard";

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
  const track = trpc.pro.track.useMutation();
  const nameOf = useBusinessName(locale);
  const businessId = result.data?.business.id;
  useEffect(() => { if (businessId) track.mutate({ businessId, type: "view" }); }, [businessId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (result.isLoading) return <Loading locale={locale} setLocale={setLocale} t={t} />;
  if (!result.data) return <NotFound locale={locale} setLocale={setLocale} t={t} />;

  const { business, products, services, catalogues } = result.data;
  const displayName = nameOf(business.name);
  const restaurantMedia = getRestaurantMedia(business.name);
  const verified = business.verification?.toLowerCase().includes("confirm");
  const source = business.source?.split("; ")[0];
  const logoSrc = business.logoUrl || (params?.slug ? BUSINESS_LOGOS[params.slug] : undefined);
  const coverSrc = (params?.slug ? BUSINESS_COVERS[params.slug] : undefined) ?? restaurantMedia?.cover;
  const websiteUrl =
    params?.slug === "acacia-cafe-restaurant-67"
      ? `/commerces/${business.slug}/site`
      : business.website && business.website !== "Non trouvé"
        ? business.website
        : undefined;

  const categoryLabel = localizeCategory(business.category, locale);
  const descriptionLabel = localizeField(business.description, locale, t.noData);
  const addressLabel = localizeField(business.address, locale, t.addressMissing);
  const hoursLabel = localizeField(business.hours, locale, t.notFound);
  const verifiedAtLabel = localizeField(business.verifiedAt, locale, t.notFound);
  const deliveryLabel = localizeField(business.deliveryPayment, locale, t.notFound);

  return (
    <div className="min-h-screen bg-white text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />
      <main className="py-12 lg:py-16">
        <div className="container">
          <Link
            href="/commerces"
            className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#5e6670] hover:text-[#004e89] transition-colors"
          >
            <ArrowLeft size={15} /> {t.backToBusinesses}
          </Link>

          {coverSrc ? (
            <section className="detail-cover-with-image">
              <div className="detail-cover-bg">
                <img src={coverSrc} alt={displayName} />
              </div>
              <div className="detail-cover-overlay">
                <div className="flex flex-col gap-6 md:flex-row md:items-end">
                  {logoSrc ? (
                    <img src={logoSrc} alt={displayName} className="business-logo-img" />
                  ) : (
                    <div className="business-initials !h-24 !w-24 !rounded-3xl !text-2xl">
                      {displayName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="business-category">{categoryLabel}</span>
                      {verified && (
                        <span className="verified-badge">
                          <span className="sr-only">{t.verified}</span>✓
                        </span>
                      )}
                    </div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-white md:text-5xl">
                      {displayName}
                    </h1>
                    <p className="mt-3 max-w-3xl leading-7 text-white/80">{descriptionLabel}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      onClick={() => businessId && track.mutate({ businessId, type: "call" })}
                      href={business.phone !== "Non trouvé" ? `tel:${business.phone}` : undefined}
                      className="primary-button !bg-[#004e89] !text-white"
                    >
                      <Phone size={16} /> {t.call}
                    </a>
                    {websiteUrl ? (
                      websiteUrl.startsWith("http") ? (
                        <a
                          href={websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="secondary-button border-white/40 !text-white hover:bg-white/20 inline-flex items-center gap-2"
                        >
                          <Globe size={16} /> {t.website}
                        </a>
                      ) : (
                        <Link
                          href={websiteUrl}
                          className="secondary-button border-white/40 !text-white hover:bg-white/20 inline-flex items-center gap-2"
                        >
                          <Globe size={16} /> {t.website}
                        </Link>
                      )
                    ) : (
                      <a
                        onClick={() => businessId && track.mutate({ businessId, type: "whatsapp" })}
                        href={
                          business.whatsapp !== "Non trouvé"
                            ? `https://wa.me/${business.whatsapp?.replace(/\D/g, "")}`
                            : undefined
                        }
                        className="secondary-button border-white/40 !text-white hover:bg-white/20"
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
                  <img src={logoSrc} alt={displayName} className="business-logo-img" />
                ) : (
                  <div className="business-initials !h-24 !w-24 !rounded-3xl !text-2xl">
                    {displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="business-category">{categoryLabel}</span>
                    {verified && (
                      <span className="verified-badge">
                        <span className="sr-only">{t.verified}</span>✓
                      </span>
                    )}
                  </div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-[#0c1514] md:text-5xl">
                    {displayName}
                  </h1>
                  <p className="mt-3 max-w-3xl leading-7 text-[#5e6670]">{descriptionLabel}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    onClick={() => businessId && track.mutate({ businessId, type: "call" })}
                    href={business.phone !== "Non trouvé" ? `tel:${business.phone}` : undefined}
                    className="primary-button !bg-[#004e89] !text-white"
                  >
                    <Phone size={16} /> {t.call}
                  </a>
                  {websiteUrl ? (
                    websiteUrl.startsWith("http") ? (
                      <a
                        href={websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="secondary-button inline-flex items-center gap-2"
                      >
                        <Globe size={16} /> {t.website}
                      </a>
                    ) : (
                      <Link href={websiteUrl} className="secondary-button inline-flex items-center gap-2">
                        <Globe size={16} /> {t.website}
                      </Link>
                    )
                  ) : (
                    <a
                      onClick={() => businessId && track.mutate({ businessId, type: "whatsapp" })}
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
            <section className="restaurant-gallery" aria-label={displayName}>
              {restaurantMedia.photos.map((photo, index) => (
                <img
                  key={photo}
                  src={photo}
                  alt={`${displayName} — ${index + 1}`}
                  loading="lazy"
                />
              ))}
            </section>
          ) : null}

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_330px]">
            <div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Info label={t.address} value={addressLabel} icon={<MapPin size={16} />} />
                <Info label={t.hours} value={hoursLabel} icon={<span>◷</span>} />
                <Info label={t.verification} value={verifiedAtLabel} icon={<span>✓</span>} />
                <Info label={t.deliveryPayment} value={deliveryLabel} icon={<span>↗</span>} />
              </div>

              <div className="mt-8 flex flex-wrap gap-2 border-b border-[#dee2d6] pb-3 text-sm font-bold text-[#5e6670]">
                <a href="#overview" className="rounded-full bg-[#004e89] px-4 py-2 !text-white">
                  {t.overview}
                </a>
                <a href="#products" className="rounded-full px-4 py-2 hover:bg-[#f3f8f2] hover:text-[#004e89]">
                  {t.products}
                </a>
                <a href="#services" className="rounded-full px-4 py-2 hover:bg-[#f3f8f2] hover:text-[#004e89]">
                  {t.services}
                </a>
                <a href="#catalogues" className="rounded-full px-4 py-2 hover:bg-[#f3f8f2] hover:text-[#004e89]">
                  {t.catalogues}
                </a>
              </div>

              <section id="overview" className="py-8">
                <h2 className="mb-4 text-2xl font-extrabold text-[#0c1514]">{t.about}</h2>
                <p className="max-w-3xl leading-8 text-[#5e6670]">
                  {localizeField(business.services, locale, t.noData)}.{" "}
                  {business.products && business.products !== "Non trouvé" ? business.products : ""}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toast.success(t.addedToFavorites)}
                    className="secondary-button"
                  >
                    <Heart size={16} /> {t.favorites}
                  </button>
                  <button
                    type="button"
                    onClick={() => toast.success(t.share)}
                    className="secondary-button"
                  >
                    <Share2 size={16} /> {t.share}
                  </button>
                  {source && source !== "Non trouvé" && (
                    <a className="secondary-button" href={source} target="_blank" rel="noreferrer">
                      <ExternalLink size={15} /> {t.source}
                    </a>
                  )}
                </div>
              </section>

              <section id="products" className="py-8">
                <h2 className="mb-5 text-2xl font-extrabold text-[#0c1514]">{t.productsAndOffers}</h2>
                {products.length ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {products.map((item) => (
                      <ProductCard key={item.id} item={item} t={t} locale={locale} />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state !border-[#dee2d6] !bg-[#f3f8f2] !rounded-[20px]">
                    {t.noData}
                  </div>
                )}
              </section>

              <section id="services" className="py-8">
                <h2 className="mb-5 text-2xl font-extrabold text-[#0c1514]">{t.services}</h2>
                {services.length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {services.map((item) => (
                      <ServiceCard key={item.id} item={item} t={t} locale={locale} />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state !border-[#dee2d6] !bg-[#f3f8f2] !rounded-[20px]">
                    {t.noData}
                  </div>
                )}
              </section>

              <section id="catalogues" className="py-8">
                <h2 className="mb-5 text-2xl font-extrabold text-[#0c1514]">
                  {t.cataloguesAndPosts}
                </h2>
                {catalogues.length ? (
                  <div className="grid gap-3">
                    {catalogues.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-[20px] border border-[#dee2d6] bg-white p-5"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-[.13em] text-[#ff6b35]">
                              {item.type}
                            </p>
                            <h3 className="mt-2 font-extrabold text-[#0c1514]">
                              {item.description}
                            </h3>
                          </div>
                          <span className="text-xs font-semibold text-[#5e6670]">
                            {item.checkedAt}
                          </span>
                        </div>
                        {item.source && item.source !== "Non trouvé" && (
                          <a
                            href={item.source.split("; ")[0]}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#004e89]"
                          >
                            {t.viewSource} <ExternalLink size={13} />
                          </a>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state !border-[#dee2d6] !bg-[#f3f8f2] !rounded-[20px]">
                    {t.noData}
                  </div>
                )}
              </section>
            </div>

            <aside className="space-y-4">
              <BusinessQueue slug={business.slug} locale={locale} />
              <div className="map-card relative min-h-[250px]">
                {business.gps !== "Non trouvé" && (
                  <div className="absolute start-[45%] top-[35%] map-pin">
                    <MapPin size={15} />
                  </div>
                )}
                <div className="absolute bottom-4 start-4 rounded-xl bg-white/85 px-3 py-2 text-xs font-bold text-[#0c1514]">
                  {business.gps !== "Non trouvé" ? business.gps : t.addressMissing}
                </div>
              </div>

              <div className="rounded-[20px] border border-[#dee2d6] bg-white p-5">
                <h3 className="font-extrabold text-[#0c1514]">{t.contact}</h3>
                <p className="mt-3 text-sm text-[#5e6670]">
                  {business.phone !== "Non trouvé" ? business.phone : t.noData}
                </p>
                <div className="mt-4 grid gap-2">
                  {websiteUrl &&
                    (websiteUrl.startsWith("http") ? (
                      <a
                        className="primary-button !bg-[#0c1514] hover:!bg-[#1a2b29] !text-white flex items-center justify-center gap-2 text-xs"
                        href={websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Globe size={14} /> {t.officialWebsite}
                      </a>
                    ) : (
                      <Link
                        className="primary-button !bg-[#0c1514] hover:!bg-[#1a2b29] !text-white flex items-center justify-center gap-2 text-xs"
                        href={websiteUrl}
                      >
                        <Globe size={14} /> {t.officialWebsite}
                      </Link>
                    ))}
                  <a
                    className="secondary-button"
                    href={
                      business.facebook && business.facebook !== "Non trouvé"
                        ? business.facebook
                        : undefined
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Facebook
                  </a>
                  <a
                    className="secondary-button"
                    href={
                      business.instagram && business.instagram !== "Non trouvé"
                        ? business.instagram
                        : undefined
                    }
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
      <Footer t={t} locale={locale} />
    </div>
  );
}

function Info({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-[20px] border border-[#dee2d6] bg-[#f3f8f2] p-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.1em] text-[#004e89]">
        <span className="text-[#ff6b35]">{icon}</span>
        {label}
      </div>
      <p className="mt-3 text-sm leading-6 text-[#0c1514]">{value}</p>
    </div>
  );
}

function Loading({
  locale,
  setLocale,
  t,
}: {
  locale: import("@/lib/i18n").Locale;
  setLocale: (l: import("@/lib/i18n").Locale) => void;
  t: ReturnType<typeof import("@/lib/i18n").getCopy>;
}) {
  return (
    <>
      <Header locale={locale} setLocale={setLocale} t={t} />
      <main className="page-shell">
        <div className="container">
          <div className="empty-state">{t.loading}</div>
        </div>
      </main>
    </>
  );
}

function NotFound({
  locale,
  setLocale,
  t,
}: {
  locale: import("@/lib/i18n").Locale;
  setLocale: (l: import("@/lib/i18n").Locale) => void;
  t: ReturnType<typeof import("@/lib/i18n").getCopy>;
}) {
  return (
    <>
      <Header locale={locale} setLocale={setLocale} t={t} />
      <main className="page-shell">
        <div className="container">
          <div className="empty-state">
            <p>{t.empty}</p>
            <Link href="/commerces" className="primary-button">
              {t.backToBusinesses}
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
