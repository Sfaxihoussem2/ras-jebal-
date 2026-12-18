import { Compass, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { localizeCategory } from "@/lib/i18n";
import {
  DataNotice,
  Footer,
  Header,
  ProductCard,
  SectionHeading,
  useLocale,
} from "@/components/marketplace";

export default function Marketplace() {
  const { locale, setLocale, t } = useLocale();
  const searchString = useSearch();
  const query = useMemo(() => new URLSearchParams(searchString), [searchString]);
  const urlQ = query.get("q") ?? "";
  const urlCategory = query.get("category") ?? "all";

  const [q, setQ] = useState(urlQ);
  const [category, setCategory] = useState(urlCategory);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<"relevance" | "name" | "store" | "priceAsc" | "priceDesc" | "newest">("relevance");
  const [page, setPage] = useState(1);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [delivery, setDelivery] = useState(false);

  useEffect(() => {
    setQ(urlQ);
    setCategory(urlCategory);
    setPage(1);
  }, [urlQ, urlCategory]);

  const categories = trpc.catalog.categories.useQuery();
  const selectedCategoryValue = useMemo(() => {
    if (!category || category === "all") return "all";
    const items = categories.data?.items ?? [];
    const exact = items.find((c) => c.name === category);
    if (exact) return exact.name;
    const partial = items.find(
      (c) =>
        c.name.toLowerCase().includes(category.toLowerCase()) ||
        category.toLowerCase().includes(c.name.toLowerCase())
    );
    return partial ? partial.name : category;
  }, [category, categories.data?.items]);

  const products = trpc.catalog.products.useQuery({
    q: q || undefined,
    category: category === "all" ? undefined : category,
    sort,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    verified: verifiedOnly || undefined,
    delivery: delivery || undefined,
    page,
    pageSize: 12,
  });

  const totalPages = Math.max(1, Math.ceil((products.data?.total ?? 0) / 12));

  return (
    <div className="min-h-screen bg-white text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      <main className="py-12 lg:py-16">
        <div className="container">
          {(products.data?.available === false || products.isError) && (
            <DataNotice text={t.dataUnavailable} />
          )}

          {/* Page Header Zone */}
          <div className="mb-10 flex flex-col justify-between gap-6 border-b border-[#dee2d6] pb-10 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center px-[16px] py-[6px] mb-4 rounded-full border border-[#0c1514] text-[13px] font-medium text-[#0c1514]">
                {t.marketplaceEyebrow}
              </span>
              <h1 className="text-4xl font-extrabold tracking-tight text-[#0c1514] md:text-5xl lg:text-[54px] leading-tight">
                {t.marketplaceTitle}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-[#5e6670]">
                {t.marketplaceDesc}
              </p>
            </div>
            <div className="rounded-full border border-[#fcb07e] bg-[#fee7d4]/60 px-5 py-2.5 text-sm font-bold text-[#0c1514] shrink-0">
              <Sparkles className="me-2 inline text-[#ff6b35]" size={15} />
              {t.noInventedPrices}
            </div>
          </div>

          {/* Filter Sidebar + Product Grid */}
          <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
            <aside className="rounded-[20px] border border-[#dee2d6] bg-[#f3f8f2] p-6 h-fit">
              <div className="mb-5 flex items-center gap-2 font-extrabold text-[#0c1514]">
                <span className="size-8 rounded-[10px] bg-[#ff6b35] text-white grid place-items-center">
                  <SlidersHorizontal size={15} />
                </span>
                <span>{t.refine}</span>
              </div>

              <label className="block text-xs font-bold text-[#5e6670] mb-1.5">
                {t.searchLabel}
              </label>
              <div className="relative mb-5">
                <Search
                  size={15}
                  className="absolute start-3 top-1/2 -translate-y-1/2 text-[#5e6670]"
                />
                <input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-[12px] border border-[#dee2d6] bg-white ps-9 pe-3 py-2.5 text-sm text-[#0c1514] outline-none focus:border-[#004e89]"
                  placeholder={t.productSearchPlaceholder}
                />
              </div>

              <label className="block text-xs font-bold text-[#5e6670] mb-1.5">
                {t.categoryLabel}
              </label>
              <select
                value={selectedCategoryValue}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-[12px] border border-[#dee2d6] bg-white px-3 py-2.5 text-sm text-[#0c1514] outline-none focus:border-[#004e89]"
              >
                <option value="all">{t.allCategories}</option>
                {(categories.data?.items ?? []).map((item) => (
                  <option key={item.id} value={item.name}>
                    {localizeCategory(item.name, locale)}
                  </option>
                ))}
              </select>

              <div className="mt-5 grid grid-cols-2 gap-2">
                <label className="text-xs font-bold text-[#5e6670]">Min TND<input type="number" min="0" step="0.001" value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1); }} className="mt-1 w-full rounded-[12px] border border-[#dee2d6] bg-white px-2 py-2 text-sm" /></label>
                <label className="text-xs font-bold text-[#5e6670]">Max TND<input type="number" min="0" step="0.001" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }} className="mt-1 w-full rounded-[12px] border border-[#dee2d6] bg-white px-2 py-2 text-sm" /></label>
              </div>

              <div className="mt-6 rounded-[14px] bg-white border border-[#dee2d6] p-3.5 text-xs leading-5 text-[#5e6670]">
                {t.disclaimerText}
              </div>

              <div className="pt-3 border-t border-[#dee2d6] grid gap-3">
                <label className="flex items-center gap-2 text-sm font-medium text-[#0c1514] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => {
                      setVerifiedOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="size-4 accent-[#004e89] rounded"
                  />
                  <span>{t.verifiedOnly}</span>
                </label>
                <label className="flex items-center gap-2 text-sm font-medium text-[#0c1514] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={delivery}
                    onChange={(e) => {
                      setDelivery(e.target.checked);
                      setPage(1);
                    }}
                    className="size-4 accent-[#004e89] rounded"
                  />
                  <span>{t.deliveryPayment}</span>
                </label>
              </div>
            </aside>

            <section>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <SectionHeading
                  title={`${products.data?.total ?? 0} ${t.productsListed}`}
                  link=""
                />
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as "relevance" | "name" | "store" | "priceAsc" | "priceDesc" | "newest");
                    setPage(1);
                  }}
                  aria-label={t.sortLabel}
                  className="rounded-full border border-[#dee2d6] bg-[#f3f8f2] px-4 py-2 text-xs font-bold text-[#0c1514] outline-none focus:border-[#004e89]"
                >
                  <option value="relevance">{t.sortRelevance}</option>
                  <option value="name">{t.sortName}</option>
                  <option value="store">{t.sortStore}</option>
                  <option value="priceAsc">Prix croissant</option>
                  <option value="priceDesc">Prix décroissant</option>
                  <option value="newest">Nouveautés</option>
                </select>
              </div>

              {products.data?.items.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {products.data.items.map((item) => (
                    <ProductCard key={item.id} item={item} t={t} locale={locale} />
                  ))}
                </div>
              ) : (
                !products.isLoading && (
                  <div className="mt-5">
                    <div className="empty-state !border-[#dee2d6] !bg-[#f3f8f2] !rounded-[20px]">
                      <p>{t.empty}</p>
                      {q && (
                        <Link
                          href={`/commerces?q=${encodeURIComponent(q)}`}
                          className="mt-3 inline-flex items-center gap-2 h-[44px] px-6 rounded-full bg-[#004e89] !text-white font-bold text-sm"
                        >
                          <Compass size={16} /> {t.searchInBusinesses}: "{q}"
                        </Link>
                      )}
                    </div>
                  </div>
                )
              )}

              <div className="mt-10 flex items-center justify-between border-t border-[#dee2d6] pt-6">
                <p className="text-sm text-[#5e6670]">
                  {t.pageLabel} {page} / {totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="h-[40px] px-4 rounded-full border border-[#dee2d6] bg-white text-sm font-bold text-[#0c1514] hover:border-[#004e89] disabled:opacity-40 cursor-pointer"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    {t.previous}
                  </button>
                  <button
                    type="button"
                    className="h-[40px] px-4 rounded-full bg-[#004e89] text-sm font-bold text-white hover:bg-[#003d6b] disabled:opacity-40 cursor-pointer"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t.next}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer t={t} locale={locale} />
    </div>
  );
}
