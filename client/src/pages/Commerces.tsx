import { Filter, Grid2X2, List, Search, ShoppingBag, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { localizeCategory } from "@/lib/i18n";
import { BusinessCard, DataNotice, Footer, Header, useLocale } from "@/components/marketplace";

export default function Commerces() {
  const { locale, setLocale, t } = useLocale();
  const searchString = useSearch();
  const query = useMemo(() => new URLSearchParams(searchString), [searchString]);
  const urlQ = query.get("q") ?? "";
  const urlCategory = query.get("category") ?? "all";

  const [q, setQ] = useState(urlQ);
  const [category, setCategory] = useState(urlCategory);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<"name" | "category">("name");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [openNow, setOpenNow] = useState(false);
  const [delivery, setDelivery] = useState(false);
  const [reservation, setReservation] = useState(false);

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

  const result = trpc.catalog.businesses.useQuery({
    q: q || undefined,
    category: category === "all" ? undefined : category,
    verified: verifiedOnly || undefined,
    openNow: openNow || undefined,
    delivery: delivery || undefined,
    reservation: reservation || undefined,
    sort,
    page,
    pageSize: 12,
  });

  const totalPages = Math.max(1, Math.ceil((result.data?.total ?? 0) / 12));

  return (
    <div className="min-h-screen bg-white text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      <main className="py-12 lg:py-16">
        <div className="container">
          {(result.data?.available === false || result.isError) && (
            <DataNotice text={t.dataUnavailable} />
          )}

          {/* Page Header Zone */}
          <div className="mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#dee2d6] pb-10">
            <div className="max-w-3xl">
              <span className="inline-flex items-center px-[16px] py-[6px] mb-4 rounded-full border border-[#0c1514] text-[13px] font-medium text-[#0c1514]">
                {t.commerceEyebrow}
              </span>
              <h1 className="text-4xl font-extrabold tracking-tight text-[#0c1514] md:text-5xl lg:text-[54px] leading-tight">
                {t.commerceTitle}
              </h1>
              <p className="mt-4 text-base leading-7 text-[#5e6670]">{t.commerceDesc}</p>
            </div>
            <div className="bg-[#f3f8f2] border border-[#dee2d6] rounded-[16px] px-5 py-3 text-sm font-bold text-[#004e89] shrink-0">
              {result.data?.total ?? 0} {t.businessesCountUnit}
            </div>
          </div>

          {/* Main Grid: Filter Sidebar + Results */}
          <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
            <aside className="hidden rounded-[20px] border border-[#dee2d6] bg-[#f3f8f2] p-6 lg:block h-fit">
              <div className="mb-5 flex items-center gap-2 font-extrabold text-[#0c1514]">
                <span className="size-8 rounded-[10px] bg-[#ff6b35] text-white grid place-items-center">
                  <Filter size={15} />
                </span>
                <span>{t.filters}</span>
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
                  placeholder={t.searchPlaceholder}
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
                className="mb-5 w-full rounded-[12px] border border-[#dee2d6] bg-white px-3 py-2.5 text-sm text-[#0c1514] outline-none focus:border-[#004e89]"
              >
                <option value="all">{t.allCategories}</option>
                {(categories.data?.items ?? []).map((item) => (
                  <option key={item.id} value={item.name}>
                    {localizeCategory(item.name, locale)}
                  </option>
                ))}
              </select>

              <label className="block text-xs font-bold text-[#5e6670] mb-1.5">
                {t.sortLabel}
              </label>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as "name" | "category");
                  setPage(1);
                }}
                className="mb-5 w-full rounded-[12px] border border-[#dee2d6] bg-white px-3 py-2.5 text-sm text-[#0c1514] outline-none focus:border-[#004e89]"
              >
                <option value="name">{t.sortName}</option>
                <option value="category">{t.sortCategory}</option>
              </select>

              <div className="pt-3 border-t border-[#dee2d6] grid gap-3">
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#0c1514] cursor-pointer">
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
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#0c1514] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={openNow}
                    onChange={(e) => {
                      setOpenNow(e.target.checked);
                      setPage(1);
                    }}
                    className="size-4 accent-[#004e89] rounded"
                  />
                  <span>{t.openNow}</span>
                </label>
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#0c1514] cursor-pointer">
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
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#0c1514] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reservation}
                    onChange={(e) => {
                      setReservation(e.target.checked);
                      setPage(1);
                    }}
                    className="size-4 accent-[#004e89] rounded"
                  />
                  <span>{t.reservation}</span>
                </label>
              </div>
            </aside>

            <section>
              {/* Toolbar */}
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <div className="relative min-w-[230px] flex-1 lg:hidden">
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
                    className="w-full rounded-[12px] border border-[#dee2d6] bg-[#f3f8f2] ps-9 pe-3 py-2.5 text-sm outline-none focus:border-[#004e89]"
                    placeholder={t.search}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setVerifiedOnly((v) => !v)}
                  className={`lg:hidden inline-flex items-center gap-2 h-[42px] px-4 rounded-full border text-xs font-bold cursor-pointer ${
                    verifiedOnly
                      ? "bg-[#004e89] border-[#004e89] text-white"
                      : "bg-white border-[#0c1514] text-[#0c1514]"
                  }`}
                >
                  <SlidersHorizontal size={14} /> {t.verified}
                </button>

                <div className="ms-auto flex items-center gap-1.5 rounded-full border border-[#dee2d6] bg-[#f3f8f2] p-1">
                  <button
                    type="button"
                    className={`size-[34px] rounded-full grid place-items-center transition-colors cursor-pointer ${
                      view === "grid" ? "bg-[#004e89] text-white" : "text-[#5e6670]"
                    }`}
                    onClick={() => setView("grid")}
                    aria-label="Grid"
                  >
                    <Grid2X2 size={15} />
                  </button>
                  <button
                    type="button"
                    className={`size-[34px] rounded-full grid place-items-center transition-colors cursor-pointer ${
                      view === "list" ? "bg-[#004e89] text-white" : "text-[#5e6670]"
                    }`}
                    onClick={() => setView("list")}
                    aria-label="List"
                  >
                    <List size={15} />
                  </button>
                </div>
              </div>

              {/* Cards Grid */}
              <div
                className={
                  view === "grid" ? "grid gap-6 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-4"
                }
              >
                {result.data?.items.map((item) => (
                  <BusinessCard
                    key={item.id}
                    item={item}
                    t={t}
                    locale={locale}
                    compact={view === "list"}
                  />
                ))}
              </div>

              {/* Empty State */}
              {!result.isLoading && !result.data?.items.length && (
                <div className="mt-5">
                  <div className="empty-state !border-[#dee2d6] !bg-[#f3f8f2] !rounded-[20px]">
                    <p>{t.empty}</p>
                    {q && (
                      <Link
                        href={`/marketplace?q=${encodeURIComponent(q)}`}
                        className="mt-3 inline-flex items-center gap-2 h-[44px] px-6 rounded-full bg-[#004e89] !text-white font-bold text-sm"
                      >
                        <ShoppingBag size={16} /> {t.searchInProducts}: "{q}"
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* Pagination */}
              <div className="mt-10 flex items-center justify-between border-t border-[#dee2d6] pt-6">
                <p className="text-sm text-[#5e6670]">
                  {result.data?.total ?? 0} {t.results}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="h-[40px] px-4 rounded-full border border-[#dee2d6] bg-white text-sm font-bold text-[#0c1514] hover:border-[#004e89] disabled:opacity-40 cursor-pointer"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    {t.previous}
                  </button>
                  <span className="px-3 text-sm font-bold text-[#0c1514]">
                    {page} / {totalPages}
                  </span>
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
