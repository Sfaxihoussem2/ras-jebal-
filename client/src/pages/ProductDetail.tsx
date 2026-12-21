import { ArrowLeft, ExternalLink, Heart, Minus, Plus, ShoppingBag, Tag } from "lucide-react";
import { useState } from "react";
import { Link, useRoute } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { BusinessName } from "@/lib/businessName";
import { localizeField } from "@/lib/i18n";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { useCart } from "@/lib/cart";

export default function ProductDetail() {
  const { locale, setLocale, t } = useLocale();
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const [, params] = useRoute("/produits/:slug");
  const result = trpc.catalog.productBySlug.useQuery(
    { slug: params?.slug ?? "" },
    { enabled: Boolean(params?.slug) }
  );

  if (result.isLoading) return <Loading locale={locale} setLocale={setLocale} t={t} />;
  if (!result.data) return <NotFound locale={locale} setLocale={setLocale} t={t} />;

  const { product, comparison } = result.data;
  const stock = product.stock;
  const hasImage =
    typeof product.image === "string" &&
    /^https?:\/\/.+\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(product.image);

  const brandLabel = localizeField(product.brand, locale, t.brandUnknown);
  const formatLabel = localizeField(product.format, locale, t.formatUnknown);
  const priceLabel = localizeField(product.price, locale, t.priceMissing);
  const availabilityLabel = localizeField(product.availability, locale, t.availabilityMissing);
  const descriptionLabel = localizeField(product.description, locale, t.noData);

  return (
    <div className="min-h-screen bg-white text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />
      <main className="py-12 lg:py-16">
        <div className="container">
          <Link
            href="/marketplace"
            className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#5e6670] hover:text-[#004e89] transition-colors"
          >
            <ArrowLeft size={15} /> {t.backToMarketplace}
          </Link>

          <div className="grid gap-10 lg:grid-cols-[.9fr_1.1fr]">
            <div className="relative h-[360px] md:h-[480px] rounded-[24px] bg-[#ebe9e9] border border-[#dee2d6] overflow-hidden flex items-center justify-center">
              {hasImage ? (
                <img
                  src={product.image ?? undefined}
                  alt={product.name}
                  className="size-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="flex flex-col items-center gap-3 text-[#004e89]">
                  <Tag size={48} />
                  <span className="font-bold text-sm">
                    {product.brand !== "Non trouvé" ? product.brand : t.localProduct}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center">
              <span className="inline-flex w-fit items-center px-[14px] py-[5px] mb-3 rounded-full border border-[#0c1514] text-xs font-bold text-[#0c1514]">
                <BusinessName original={product.storeName} locale={locale} />
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#0c1514] md:text-5xl">
                {product.name}
              </h1>
              <p className="mt-3 text-sm text-[#5e6670]">
                {brandLabel} · {formatLabel}
              </p>

              <div className="my-7 border-y border-[#dee2d6] py-5">
                <p className="font-['Inter',sans-serif] text-3xl font-extrabold text-[#004e89]">
                  {priceLabel}
                </p>
                <p className="mt-2 text-sm text-[#5e6670]">{availabilityLabel}</p>
                <p className="mt-1 text-sm font-bold text-[#5e6670]">{stock === null ? "Stock non confirmé" : stock > 0 ? `${stock} disponible(s)` : "Rupture de stock"}</p>
              </div>

              <p className="max-w-xl leading-8 text-[#5e6670]">{descriptionLabel}</p>

              <div className="mt-7 flex flex-wrap gap-3">
                <div className="flex items-center gap-2 rounded-full border border-[#dee2d6] px-2 py-1">
                  <button type="button" aria-label="Diminuer la quantité" disabled={quantity <= 1} onClick={() => setQuantity(value => Math.max(1, value - 1))} className="grid size-9 place-items-center rounded-full hover:bg-[#f3f8f2] disabled:opacity-40"><Minus size={15} /></button>
                  <span className="min-w-6 text-center font-bold">{quantity}</span>
                  <button type="button" aria-label="Augmenter la quantité" disabled={stock === null || quantity >= stock} onClick={() => setQuantity(value => Math.min(stock ?? value, value + 1))} className="grid size-9 place-items-center rounded-full hover:bg-[#f3f8f2] disabled:opacity-40"><Plus size={15} /></button>
                </div>
                <button
                  type="button"
                  disabled={stock === null}
                  onClick={() => {
                    const added = cart.add({ productId: product.id, slug: product.slug, name: product.name, image: product.image ?? null, storeName: product.storeName, price: product.price ?? null, stock }, quantity);
                    if (added.ok) toast.success("Produit ajouté au panier"); else toast.error(added.message);
                  }}
                  className="h-[48px] px-6 rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <ShoppingBag size={17} /> {stock === null ? "Stock à confirmer" : t.cart}
                </button>
                <button
                  type="button"
                  onClick={() => toast.success(t.addedToFavorites)}
                  className="h-[48px] px-5 rounded-full border border-[#dee2d6] bg-[#f3f8f2] hover:border-[#004e89] transition-colors text-[#0c1514] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <Heart size={17} /> {t.favorites}
                </button>
                {product.source && product.source !== "Non trouvé" && (
                  <a
                    className="h-[48px] px-5 rounded-full border border-[#dee2d6] bg-white hover:border-[#004e89] transition-colors text-[#0c1514] font-bold text-sm inline-flex items-center gap-2"
                    href={product.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={16} /> {t.source}
                  </a>
                )}
              </div>

              <p className="mt-6 text-xs text-[#5e6670]">
                {t.verifiedDate}: {product.checkedAt}
              </p>
            </div>
          </div>

          <section className="mt-16">
            <div className="mb-5 flex items-end justify-between">
              <div>
                <span className="inline-flex items-center px-[14px] py-[4px] mb-2 rounded-full border border-[#0c1514] text-xs font-medium text-[#0c1514]">
                  {t.comparison}
                </span>
                <h2 className="text-2xl font-extrabold text-[#0c1514]">{t.comparisonTitle}</h2>
              </div>
            </div>

            {comparison.length > 1 ? (
              <div className="overflow-hidden rounded-[20px] border border-[#dee2d6] bg-white">
                <div className="grid grid-cols-[1.4fr_1fr_1fr] border-b border-[#dee2d6] bg-[#f3f8f2] px-5 py-3 text-xs font-bold uppercase tracking-[.1em] text-[#5e6670]">
                  <span>{t.merchant}</span>
                  <span>{t.price}</span>
                  <span>{t.checkedOn}</span>
                </div>
                {comparison.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-[1.4fr_1fr_1fr] border-b border-[#dee2d6] px-5 py-4 text-sm"
                  >
                    <span className="font-bold text-[#0c1514]"><BusinessName original={item.storeName} locale={locale} /></span>
                    <span className="font-extrabold text-[#004e89]">
                      {localizeField(item.price, locale, t.priceMissing)}
                    </span>
                    <span className="text-[#5e6670]">{item.checkedAt}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state !border-[#dee2d6] !bg-[#f3f8f2] !rounded-[20px]">
                {t.comparisonEmpty}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer t={t} locale={locale} />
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
            <Link href="/marketplace" className="primary-button">
              {t.backToMarketplace}
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
