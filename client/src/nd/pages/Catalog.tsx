import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { toast } from "sonner";
import { useBusinessName } from "@/lib/businessName";
import { useCart } from "@/lib/cart";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/verticals";
import { Icon, NdShell } from "../Layout";
import { offerCard, untilLabel, type Offer } from "./shared";
import { ActiveFilters, Chips, EmptyState, FavoriteButton, FilterGroup, FilterPanel, OfferCard, PageHead, Pagination, ProductCard, SearchBox, SectionTitle, Skeleton, SortSelect, known, type OfferCardData } from "../listing";

const PAGE = 12;
const home = (l: Locale): [string, string] => ["/", tr(["Accueil", "الرئيسية", "Home"], l)];
export const dateTagLocal = (l: Locale) => (l === "ar" ? "ar-TN" : l === "en" ? "en-GB" : "fr-FR");

/** Lecture des paramètres d'URL, réécrits à chaque filtre (pages indexables, retour arrière fiable). */
function useUrlState(base: string) {
  const search = useSearch(); const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const go = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(search);
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k);
    if (!("page" in changes)) next.delete("page");
    navigate(`${base}${next.toString() ? `?${next}` : ""}`);
  };
  return { params, go };
}

/* --------------------------- Produits : liste (04.07) --------------------------- */
type Sort = "relevance" | "newest" | "priceAsc" | "priceDesc" | "name";
export function NdProducts() {
  const { params, go } = useUrlState("/marketplace");
  const q = params.get("q") ?? ""; const store = params.get("magasin") ?? ""; const min = params.get("min") ?? ""; const max = params.get("max") ?? "";
  const sort = (["newest", "priceAsc", "priceDesc", "name"].includes(params.get("tri") ?? "") ? params.get("tri") : "relevance") as Sort;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const result = trpc.catalog.products.useQuery({ q: q || undefined, store: store || undefined, minPrice: min ? Number(min) : undefined, maxPrice: max ? Number(max) : undefined, sort, page, pageSize: PAGE });
  const fresh = trpc.catalog.products.useQuery({ sort: "newest", page: 1, pageSize: 4 }, { enabled: !q && !store && !min && !max && page === 1 });
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);
  return (
    <NdShell>
      {({ locale }) => {
        const nameOf = useBusinessName(locale);
        const total = result.data?.total ?? 0;
        const card = (p: { id: number; slug: string; name: string; price: string | null; oldPrice: string | null; promotion: string | null; storeName: string; image: string | null }) => <ProductCard key={p.id} locale={locale} data={{ href: `/produits/${p.slug}`, slug: p.slug, title: p.name, price: known(p.price), oldPrice: known(p.oldPrice), discount: known(p.promotion) && /%/.test(p.promotion ?? "") ? p.promotion!.match(/-?\d+\s?%/)?.[0] ?? null : null, store: nameOf(p.storeName), image: p.image && /^https?:\/\//.test(p.image) ? p.image : null }} />;
        const tags = [
          ...(q ? [{ label: `« ${q} »`, remove: () => go({ q: null }) }] : []),
          ...(store ? [{ label: nameOf(store), remove: () => go({ magasin: null }) }] : []),
          ...(min || max ? [{ label: `${min || "0"} – ${max || "∞"} ${tr(["DT", "د.ت", "TND"], locale)}`, remove: () => go({ min: null, max: null }) }] : []),
        ];
        return (
          <>
            <PageHead locale={locale} crumbs={[home(locale), [null, tr(["Shopping et produits", "التسوّق والمنتجات", "Shopping & products"], locale)]]} title={tr(["Shopping et produits", "التسوّق والمنتجات", "Shopping & products"], locale)}
              intro={tr(["Découvrez les produits des magasins de Ras Jebel et contactez directement le vendeur. Aucun paiement sur la plateforme.", "اكتشف منتجات محلات رأس الجبل وتواصل مباشرة مع البائع. لا دفع ولا شراء عبر المنصة.", "Browse products from Ras Jebel shops and contact the seller directly. No payment through the platform."], locale)} />
            {(fresh.data?.items.length ?? 0) > 0 && <section className="nd-container pb-8"><SectionTitle locale={locale} title={tr(["Nouveautés", "وصل حديثًا", "Just arrived"], locale)} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{fresh.data!.items.map(card)}</div></section>}
            <div className="nd-container flex flex-col gap-4 pb-4">
              <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
                <SearchBox value={q} onSearch={v => go({ q: v || null })} locale={locale} placeholder={tr(["Rechercher un produit…", "ابحث عن منتج…", "Search products…"], locale)} />
                <div className="flex items-center gap-3"><h2 className="text-[20px] font-bold">{tr(["Tous les produits", "كل المنتجات", "All products"], locale)}</h2>{result.data && <span className="text-[14px] text-[var(--nd-muted)]">{total}</span>}<SortSelect value={sort} onChange={v => go({ tri: v === "relevance" ? null : v })} locale={locale} options={[["relevance", ["Pertinence", "الأنسب", "Relevance"]], ["newest", ["Plus récents", "الأحدث", "Newest"]], ["priceAsc", ["Prix croissant", "السعر تصاعديًا", "Price: low to high"]], ["priceDesc", ["Prix décroissant", "السعر تنازليًا", "Price: high to low"]], ["name", ["Nom (A-Z)", "الاسم (أ-ي)", "Name (A-Z)"]]]} /></div>
              </div>
              <ActiveFilters tags={tags} onClear={() => go({ q: null, magasin: null, min: null, max: null })} locale={locale} />
            </div>
            <div className="nd-container grid items-start gap-6 pb-12 lg:grid-cols-[1fr_302px]">
              <FilterPanel locale={locale} onReset={tags.length ? () => go({ q: null, magasin: null, min: null, max: null }) : undefined}>
                <FilterGroup title={tr(["Prix (DT)", "السعر (د.ت)", "Price (TND)"], locale)}>
                  <form className="grid grid-cols-2 gap-2" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); go({ min: String(f.get("min") || "") || null, max: String(f.get("max") || "") || null }); }}>
                    <label className="flex flex-col gap-1 text-[13px] text-[var(--nd-muted)]">{tr(["De", "من", "From"], locale)}<input key={min} name="min" type="number" min={0} inputMode="decimal" defaultValue={min} className="nd-input !h-10" /></label>
                    <label className="flex flex-col gap-1 text-[13px] text-[var(--nd-muted)]">{tr(["À", "إلى", "To"], locale)}<input key={max} name="max" type="number" min={0} inputMode="decimal" defaultValue={max} className="nd-input !h-10" /></label>
                    <button className="nd-btn nd-btn--m nd-btn--outline col-span-2 !h-9">{tr(["Appliquer", "تطبيق", "Apply"], locale)}</button>
                  </form>
                </FilterGroup>
                {store && <FilterGroup title={tr(["Magasin", "المحل", "Shop"], locale)}><button type="button" className="nd-link self-start text-[14px]" onClick={() => go({ magasin: null })}>✕ <bdi>{nameOf(store)}</bdi></button></FilterGroup>}
              </FilterPanel>
              <section aria-label={tr(["Résultats", "النتائج", "Results"], locale)} aria-busy={result.isFetching} className="min-w-0 lg:col-start-1 lg:row-start-1">
                {result.isError || result.data?.available === false ? <EmptyState locale={locale} text={tr(["Les produits ne peuvent pas être chargés pour le moment.", "تعذّر تحميل المنتجات حاليًا.", "Products cannot be loaded right now."], locale)} />
                  : result.isLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} />)}</div>
                  : !result.data?.items.length ? <EmptyState locale={locale} text={tr(["Aucun produit ne correspond.", "لا توجد منتجات مطابقة.", "No matching products."], locale)} />
                  : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{result.data.items.map(card)}</div>}
                <Pagination page={page} pages={Math.ceil(total / PAGE)} onPage={p => go({ page: p > 1 ? String(p) : null })} locale={locale} />
              </section>
            </div>
          </>
        );
      }}
    </NdShell>
  );
}

/* --------------------------- Produits : fiche (04.08) --------------------------- */
export function NdProductDetail() {
  const [, params] = useRoute<{ slug: string }>("/produits/:slug");
  const result = trpc.catalog.productBySlug.useQuery({ slug: params?.slug ?? "" }, { enabled: Boolean(params?.slug) });
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  return (
    <NdShell>
      {({ locale }) => {
        const nameOf = useBusinessName(locale);
        if (result.isLoading) return <div className="nd-container py-8"><Skeleton h="h-[420px]" /></div>;
        if (!result.data) return <div className="nd-container py-12"><EmptyState locale={locale} text={tr(["Ce produit est introuvable.", "هذا المنتج غير موجود.", "This product cannot be found."], locale)} action={{ href: "/marketplace", label: ["Tous les produits", "كل المنتجات", "All products"] }} /></div>;
        const { product: p, comparison } = result.data;
        const image = p.image && /^https?:\/\//.test(p.image) ? p.image : null;
        const store = nameOf(p.storeName);
        const stock = p.stock;
        const facts: [string, string | null][] = [[tr(["Marque", "العلامة", "Brand"], locale), known(p.brand)], [tr(["Format", "الحجم", "Size"], locale), known(p.format)], [tr(["Référence", "المرجع", "Reference"], locale), known(p.reference)], [tr(["Catégorie", "الفئة", "Category"], locale), known(p.category)], [tr(["Disponibilité", "التوفر", "Availability"], locale), known(p.availability)], [tr(["Prix relevé le", "تاريخ التحقق من السعر", "Price checked on"], locale), known(p.checkedAt)]];
        return (
          <>
            <PageHead locale={locale} crumbs={[home(locale), ["/marketplace", tr(["Produits", "المنتجات", "Products"], locale)], [null, p.name]]} title="" />
            <div className="nd-container grid items-start gap-8 pb-10 lg:grid-cols-2">
              <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl border border-[var(--nd-line)] bg-[var(--nd-field)]">{image ? <img src={image} alt={p.name} className="size-full object-cover" /> : <Icon name="image" />}<div className="absolute end-3 top-3"><FavoriteButton type="product" slug={p.slug} label={p.name} locale={locale} /></div></div>
              <div className="flex flex-col gap-4">
                <Link href={`/marketplace?magasin=${encodeURIComponent(p.storeName)}`} className="nd-link flex items-center gap-1.5 text-[14px]"><Icon name="building" /><bdi>{store}</bdi></Link>
                <h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]" dir="auto">{p.name}</h1>
                {known(p.price) && <p className="flex items-baseline gap-3"><bdi className="text-[32px] font-extrabold text-[var(--nd-promo)]">{p.price}</bdi>{known(p.oldPrice) && <bdi className="text-[16px] text-[var(--nd-placeholder)] line-through">{p.oldPrice}</bdi>}{known(p.promotion) && <span className="rounded-md bg-[var(--nd-promo)] px-2.5 py-0.5 text-[13px] font-bold text-white" dir="auto">{p.promotion}</span>}</p>}
                <p className="text-[14px] font-semibold text-[var(--nd-muted)]">{stock === null ? tr(["Stock à confirmer avec le magasin", "المخزون يُؤكَّد مع المحل", "Stock to confirm with the shop"], locale) : stock > 0 ? tr([`${stock} disponible(s)`, `${stock} متوفر`, `${stock} available`], locale) : tr(["Rupture de stock", "نفد المخزون", "Out of stock"], locale)}</p>
                {known(p.description) && <p className="leading-8 text-[var(--nd-ink-2)]" dir="auto">{p.description}</p>}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-12 items-center gap-1 rounded-lg border border-[var(--nd-line)] bg-white px-1"><button type="button" aria-label={tr(["Diminuer", "إنقاص", "Decrease"], locale)} disabled={quantity <= 1} onClick={() => setQuantity(v => Math.max(1, v - 1))} className="grid size-10 place-items-center text-[20px] disabled:opacity-40">−</button><span aria-live="polite" className="min-w-8 text-center font-bold">{quantity}</span><button type="button" aria-label={tr(["Augmenter", "زيادة", "Increase"], locale)} disabled={stock === null || quantity >= stock} onClick={() => setQuantity(v => Math.min(stock ?? v, v + 1))} className="grid size-10 place-items-center text-[20px] disabled:opacity-40">+</button></div>
                  <button type="button" className="nd-btn flex-1" disabled={stock === null || stock < 1} onClick={() => { const r = cart.add({ productId: p.id, slug: p.slug, name: p.name, image: p.image ?? null, storeName: p.storeName, price: p.price ?? null, stock }, quantity); if (r.ok) toast.success(tr(["Ajouté au panier", "أُضيف إلى السلة", "Added to basket"], locale)); else toast.error(r.message); }}>{stock === null ? tr(["Stock à confirmer", "المخزون غير مؤكد", "Stock to confirm"], locale) : tr(["Ajouter au panier", "أضف إلى السلة", "Add to basket"], locale)}</button>
                </div>
                <dl className="nd-card grid gap-x-6 p-5 sm:grid-cols-2">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="border-b border-[var(--nd-line-soft)] py-2.5"><dt className="text-[13px] text-[var(--nd-muted)]">{k}</dt><dd className="font-semibold" dir="auto">{v}</dd></div>)}</dl>
                {known(p.source) && <a href={p.source!.split("; ")[0]} target="_blank" rel="noreferrer" className="nd-link text-[13px]">{tr(["Source de l'information", "مصدر المعلومة", "Information source"], locale)} ↗</a>}
              </div>
            </div>
            <section className="border-t border-[var(--nd-line)] bg-white py-10"><div className="nd-container"><SectionTitle locale={locale} title={tr(["Comparer les prix à Ras Jebel", "قارن الأسعار في رأس الجبل", "Compare prices in Ras Jebel"], locale)} />
              {comparison.length > 1 ? <div className="nd-card overflow-x-auto"><table className="w-full text-[14px]"><thead><tr className="border-b border-[var(--nd-line)] text-start text-[var(--nd-muted)]"><th scope="col" className="p-3 text-start font-semibold">{tr(["Magasin", "المحل", "Shop"], locale)}</th><th scope="col" className="p-3 text-start font-semibold">{tr(["Prix", "السعر", "Price"], locale)}</th><th scope="col" className="p-3 text-start font-semibold">{tr(["Relevé le", "تاريخ التحقق", "Checked on"], locale)}</th></tr></thead><tbody>{comparison.map(c => <tr key={c.id} className={`border-b border-[var(--nd-line-soft)] ${c.id === p.id ? "bg-[var(--nd-brand-soft)]" : ""}`}><td className="p-3 font-semibold"><Link href={`/produits/${c.slug}`} className="hover:underline"><bdi>{nameOf(c.storeName)}</bdi></Link></td><td className="p-3 font-bold text-[var(--nd-brand)]"><bdi>{known(c.price) ?? "—"}</bdi></td><td className="p-3 text-[var(--nd-muted)]">{known(c.checkedAt) ?? "—"}</td></tr>)}</tbody></table></div>
                : <p className="text-[var(--nd-muted)]">{tr(["Ce produit n'est référencé que dans ce magasin pour le moment.", "هذا المنتج متوفر في هذا المحل فقط حاليًا.", "This product is only listed in this shop for now."], locale)}</p>}
            </div></section>
          </>
        );
      }}
    </NdShell>
  );
}

/* ---------------------------- Offres : liste (04.05) ---------------------------- */
export function NdOffers() {
  const { params, go } = useUrlState("/offres");
  const category = params.get("categorie") ?? ""; const page = Math.max(1, Number(params.get("page")) || 1);
  const sort = params.get("tri") === "remise" ? "remise" : "fin";
  const all = trpc.catalog.bonsPlans.useQuery();
  const catalogues = trpc.catalog.catalogues.useQuery({ page: 1, pageSize: 6 });
  return (
    <NdShell>
      {({ locale }) => {
        const items = ((all.data?.items ?? []) as Offer[]);
        const categories = Array.from(new Set(items.map(o => o.category))).sort();
        const shown = items.filter(o => !category || o.category === category).sort((a, b) => sort === "remise" ? (b.discountPercentage ?? 0) - (a.discountPercentage ?? 0) : +new Date(a.expiresAt) - +new Date(b.expiresAt));
        const today = items.filter(o => untilLabel(o.expiresAt, locale).urgent).slice(0, 4);
        const pages = Math.ceil(shown.length / PAGE);
        return (
          <>
            <div className="nd-container pt-5"><PageHeadCrumbsOnly locale={locale} /></div>
            <section className="nd-container pb-8 pt-3"><div className="flex flex-col gap-3 rounded-2xl bg-[#fff1e6] p-6 sm:p-10">
              <p className="text-[14px] font-bold text-[var(--nd-promo)]">{tr(["Ne ratez pas l'occasion !", "لا تفوّتك الفرصة!", "Don't miss out!"], locale)}</p>
              <h1 className="text-[32px] font-extrabold leading-tight sm:text-[40px]">{tr(["Offres et promotions", "العروض والتخفيضات", "Offers and discounts"], locale)}</h1>
              <p className="max-w-2xl text-[15px] text-[var(--nd-ink-2)]">{tr(["Les réductions des commerces de Ras Jebel. Chaque offre a une date de début et de fin, et disparaît automatiquement à son échéance.", "تخفيضات وعروض حقيقية من محلات ومطاعم ومهنيي رأس الجبل. كل عرض له تاريخ بداية ونهاية، ويختفي تلقائيًا عند انتهائه.", "Real deals from Ras Jebel shops. Each offer has a start and end date, and disappears automatically when it ends."], locale)}</p>
              {all.data && <p className="text-[14px] font-semibold text-[var(--nd-muted)]">{tr([`${items.length} offres en cours`, `${items.length} عرضًا ساريًا`, `${items.length} live offers`], locale)}</p>}
            </div></section>
            {today.length > 0 && !category && page === 1 && <section className="nd-container pb-8"><SectionTitle locale={locale} title={tr(["Se terminent bientôt", "عروض اليوم", "Ending soon"], locale)} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{today.map(o => <OfferCard key={o.id} locale={locale} data={offerCard(o, locale)} />)}</div></section>}
            <section className="nd-container pb-12">
              <div role="tablist" aria-label={tr(["Catégories d'offres", "أصناف العروض", "Offer categories"], locale)} className="mb-4 flex gap-6 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">
                {["", ...categories].map(c => { const n = c ? items.filter(o => o.category === c).length : items.length; const on = category === c; return <button key={c || "all"} role="tab" type="button" aria-selected={on} onClick={() => go({ categorie: c || null })} className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 text-[15px] font-semibold ${on ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)]"}`}><bdi>{c || tr(["Toutes les offres", "جميع العروض", "All offers"], locale)}</bdi><span className={`rounded-full px-2 text-[12px] font-bold ${on ? "bg-[var(--nd-brand)] text-white" : "bg-[var(--nd-line)]"}`}>{n}</span></button>; })}
              </div>
              <div className="mb-4"><SortSelect value={sort} onChange={v => go({ tri: v === "fin" ? null : v })} locale={locale} options={[["fin", ["Se termine bientôt", "ينتهي قريبًا", "Ending soon"]], ["remise", ["Meilleure remise", "نسبة التخفيض", "Best discount"]]]} /></div>
              {all.isError || all.data?.available === false ? <EmptyState locale={locale} text={tr(["Les offres ne peuvent pas être chargées.", "تعذّر تحميل العروض.", "Offers cannot be loaded."], locale)} />
                : all.isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} />)}</div>
                : !shown.length ? <EmptyState locale={locale} text={tr(["Aucune offre en cours pour le moment.", "لا توجد عروض سارية حاليًا.", "No live offers right now."], locale)} />
                : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{shown.slice((page - 1) * PAGE, page * PAGE).map(o => <OfferCard key={o.id} locale={locale} data={offerCard(o, locale)} />)}</div>}
              <Pagination page={page} pages={pages} onPage={p => go({ page: p > 1 ? String(p) : null })} locale={locale} />
            </section>
            {(catalogues.data?.items.length ?? 0) > 0 && <section className="border-t border-[var(--nd-line)] bg-white py-10"><div className="nd-container"><SectionTitle locale={locale} title={tr(["Catalogues des magasins", "كتالوجات المحلات", "Shop catalogues"], locale)} /><div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{catalogues.data!.items.map((c: { id: number; businessName: string; type: string | null; description: string | null; source: string | null }) => <article key={c.id} className="nd-card p-5"><p className="text-[12px] font-bold uppercase text-[var(--nd-promo)]">{c.type}</p><h3 className="mt-1 font-bold"><bdi>{c.businessName}</bdi></h3><p className="mt-1 line-clamp-3 text-[14px] text-[var(--nd-muted)]" dir="auto">{c.description}</p></article>)}</div></div></section>}
            <section className="nd-container py-10"><div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-[var(--nd-brand)] p-6 text-white sm:flex-row sm:items-center sm:p-8"><div><h2 className="text-[22px] font-bold">{tr(["Vous avez une réduction ou une offre ?", "عندك تخفيض أو عرض خاص؟", "Have a discount or special offer?"], locale)}</h2><p className="text-white/80">{tr(["Publiez-la depuis votre espace pro : elle apparaît ici après validation.", "انشره من لوحة التحكم، ويظهر هنا بعد مصادقة الإدارة.", "Publish it from your pro space: it shows here once approved."], locale)}</p></div><Link href="/pro" className="nd-btn nd-btn--outline !border-white shrink-0">+ {tr(["Publier mon offre", "انشر عرضك مجانًا", "Publish my offer"], locale)}</Link></div></section>
          </>
        );
      }}
    </NdShell>
  );
}
function PageHeadCrumbsOnly({ locale }: { locale: Locale }) {
  return <nav aria-label={tr(["Fil d'Ariane", "مسار التصفّح", "Breadcrumb"], locale)} className="text-[13px] text-[var(--nd-muted)]"><ol className="flex gap-1.5"><li><Link href="/" className="hover:underline">{tr(["Accueil", "الرئيسية", "Home"], locale)}</Link></li><li aria-hidden>›</li><li aria-current="page" className="font-semibold text-[var(--nd-ink)]">{tr(["Offres", "العروض", "Offers"], locale)}</li></ol></nav>;
}

/* ---------------------------- Offres : fiche (04.06) ---------------------------- */
export function NdOfferDetail() {
  const [, params] = useRoute<{ slug: string }>("/offres/:slug");
  const result = trpc.catalog.offerBySlug.useQuery({ slug: params?.slug ?? "" }, { enabled: Boolean(params?.slug) });
  const others = trpc.catalog.bonsPlans.useQuery();
  return (
    <NdShell>
      {({ locale }) => {
        if (result.isLoading) return <div className="nd-container py-8"><Skeleton h="h-[420px]" /></div>;
        const o = result.data as Offer & { status: string; startsAt: Date | string } | undefined;
        if (!o) return <div className="nd-container py-12"><EmptyState locale={locale} text={tr(["Cette offre n'existe plus.", "هذا العرض لم يعد متوفرًا.", "This offer no longer exists."], locale)} action={{ href: "/offres", label: ["Toutes les offres", "كل العروض", "All offers"] }} /></div>;
        const expired = o.status !== "approved" || new Date(o.expiresAt).getTime() < Date.now();
        const until = untilLabel(o.expiresAt, locale);
        const fmt = (d: Date | string) => new Intl.DateTimeFormat(dateTagLocal(locale), { day: "numeric", month: "long", year: "numeric" }).format(new Date(d));
        const more = ((others.data?.items ?? []) as Offer[]).filter(x => x.id !== o.id && (x.merchantName === o.merchantName || x.category === o.category)).slice(0, 4);
        return (
          <>
            <PageHead locale={locale} crumbs={[home(locale), ["/offres", tr(["Offres", "العروض", "Offers"], locale)], [`/offres?categorie=${encodeURIComponent(o.category)}`, o.category], [null, o.title]]} title="" />
            {expired && <div className="nd-container pb-4"><p role="status" className="rounded-xl border border-[#fecdca] bg-[#fef3f2] p-4 font-semibold text-[var(--nd-danger)]">{tr(["Cette offre est terminée.", "انتهى هذا العرض.", "This offer has ended."], locale)}</p></div>}
            <div className="nd-container grid items-start gap-8 pb-10 lg:grid-cols-[1fr_408px]">
              <div className="flex flex-col gap-5">
                <div className={`relative grid h-[280px] place-items-center overflow-hidden rounded-2xl bg-[var(--nd-field)] sm:h-[420px] ${expired ? "grayscale" : ""}`}>{o.image ? <img src={o.image} alt="" className="absolute inset-0 size-full object-cover" /> : <Icon name="image" />}{o.discountPercentage ? <span className="absolute start-4 top-4 rounded-lg bg-[var(--nd-promo)] px-3 py-1 text-[18px] font-extrabold text-white">-{o.discountPercentage}%</span> : null}</div>
                <h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]" dir="auto">{o.title}</h1>
                <p className="whitespace-pre-line leading-8 text-[var(--nd-ink-2)]" dir="auto">{o.description}</p>
              </div>
              <aside className="nd-card flex flex-col gap-4 p-6 shadow-[0_4px_16px_#0000000f] lg:sticky lg:top-4">
                {known(o.discountedPrice) && <p className="flex items-baseline gap-3"><bdi className="text-[32px] font-extrabold text-[var(--nd-promo)]">{o.discountedPrice}</bdi>{known(o.originalPrice) && <bdi className="text-[16px] text-[var(--nd-placeholder)] line-through">{o.originalPrice}</bdi>}</p>}
                <p className={`flex items-center gap-2 font-semibold ${until.urgent && !expired ? "text-[var(--nd-promo)]" : "text-[var(--nd-ink-2)]"}`}><Icon name="clock" />{expired ? tr(["Terminée", "منتهٍ", "Ended"], locale) : until.text}</p>
                <dl className="flex flex-col gap-2 border-y border-[var(--nd-line)] py-4 text-[14px]"><div className="flex justify-between gap-3"><dt className="text-[var(--nd-muted)]">{tr(["Commerce", "المحل", "Business"], locale)}</dt><dd className="font-semibold"><bdi>{o.merchantName}</bdi></dd></div><div className="flex justify-between gap-3"><dt className="text-[var(--nd-muted)]">{tr(["Du", "من", "From"], locale)}</dt><dd className="font-semibold">{fmt(o.startsAt)}</dd></div><div className="flex justify-between gap-3"><dt className="text-[var(--nd-muted)]">{tr(["Au", "إلى", "To"], locale)}</dt><dd className="font-semibold">{fmt(o.expiresAt)}</dd></div></dl>
                {o.detailsUrl && !expired && <a href={o.detailsUrl} target="_blank" rel="noreferrer" className="nd-btn w-full">{tr(["Voir les détails chez le commerçant", "تفاصيل العرض لدى التاجر", "Details at the merchant"], locale)}</a>}
                <Link href={`/commerces?q=${encodeURIComponent(o.merchantName)}`} className="nd-btn nd-btn--soft w-full">{tr(["Trouver le commerce", "صفحة المحل", "Find the business"], locale)}</Link>
                <div className="flex justify-center"><FavoriteButton type="offer" slug={o.slug} label={o.title} locale={locale} className="border border-[var(--nd-line)]" /></div>
                <p className="text-[12px] text-[var(--nd-placeholder)]">{tr(["Offre valable dans la limite des stocks. Conditions à vérifier sur place.", "العرض صالح في حدود الكمية المتوفرة. تُراجع الشروط في المحل.", "Offer valid while stocks last. Check conditions in store."], locale)}</p>
              </aside>
            </div>
            {more.length > 0 && <section className="border-t border-[var(--nd-line)] bg-white py-10"><div className="nd-container"><SectionTitle locale={locale} title={tr(["Autres offres", "عروض أخرى", "More offers"], locale)} href="/offres" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{more.map(x => <OfferCard key={x.id} locale={locale} data={offerCard(x, locale)} />)}</div></div></section>}
            <div className="nd-container pb-10"><Chips items={[{ href: "/offres", label: tr(["Toutes les offres", "كل العروض", "All offers"], locale) }, { href: "/marketplace", label: tr(["Produits", "المنتجات", "Products"], locale) }, { href: "/commerces", label: tr(["Commerces", "المحلات", "Businesses"], locale) }]} /></div>
          </>
        );
      }}
    </NdShell>
  );
}
