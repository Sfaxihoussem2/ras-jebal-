import { Filter, Grid2X2, List, Search, ShoppingBag, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { BusinessCard, DataNotice, Footer, Header, useLocale } from "@/components/marketplace";

export default function Commerces() {
  const { locale, setLocale, t } = useLocale();
  const searchString = useSearch();
  const query = useMemo(() => new URLSearchParams(searchString), [searchString]);
  const urlQ = query.get("q") ?? "";
  const urlCategory = query.get("category") ?? "all";
  const [q, setQ] = useState(urlQ);
  const [category, setCategory] = useState(urlCategory);
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">("grid");

  useEffect(() => {
    setQ(urlQ);
    setCategory(urlCategory);
    setPage(1);
  }, [urlQ, urlCategory]);

  const categories = trpc.catalog.categories.useQuery();
  const selectedCategoryValue = useMemo(() => {
    if (!category || category === "all") return "all";
    const items = categories.data?.items ?? [];
    const exact = items.find(c => c.name === category);
    if (exact) return exact.name;
    const partial = items.find(c => c.name.toLowerCase().includes(category.toLowerCase()) || category.toLowerCase().includes(c.name.toLowerCase()));
    return partial ? partial.name : category;
  }, [category, categories.data?.items]);

  const result = trpc.catalog.businesses.useQuery({ q: q || undefined, category: category === "all" ? undefined : category, page, pageSize: 12 });
  const totalPages = Math.max(1, Math.ceil((result.data?.total ?? 0) / 12));
  const filters = useMemo(() => [{ label: "Ouvert maintenant", disabled: true }, { label: "Vérifié", disabled: true }, { label: "Livraison disponible", disabled: true }, { label: "Réservation", disabled: true }], []);
  return <div className="min-h-screen bg-[#FBFCFC]"><Header locale={locale} setLocale={setLocale} t={t}/><main className="page-shell"><div className="container">{(result.data?.available === false || result.isError) && <DataNotice text={t.dataUnavailable}/>}<div className="mb-10 max-w-3xl"><p className="eyebrow">Commerce local</p><h1 className="text-4xl font-extrabold tracking-[-.06em] text-ink md:text-6xl">Les commerces de Ras Jebel</h1><p className="mt-4 text-base leading-8 text-slate-500">Une base locale structurée pour trouver les magasins, restaurants, professionnels et services à proximité. Les éléments non publiés restent signalés.</p></div><div className="mb-8 grid gap-4 lg:grid-cols-[250px_1fr]"><aside className="hidden rounded-2xl border border-slate-200 bg-white p-5 lg:block"><div className="mb-5 flex items-center gap-2 font-extrabold text-ink"><Filter size={17} className="text-teal-700"/> Filtres</div><label className="filter-label">Recherche</label><div className="relative mb-5"><Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={q} onChange={e => {setQ(e.target.value);setPage(1)}} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-9 py-2.5 text-sm outline-none focus:border-teal-600" placeholder="Nom, catégorie..."/></div><label className="filter-label">Catégorie</label><select value={selectedCategoryValue} onChange={e => {setCategory(e.target.value);setPage(1)}} className="mb-5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none"><option value="all">Toutes les catégories</option>{(categories.data?.items ?? []).map(item => <option key={item.id} value={item.name}>{item.name}</option>)}</select><div className="grid gap-3">{filters.map(filter => <label key={filter.label} className="flex items-center gap-2 text-sm text-slate-500"><input type="checkbox" disabled={filter.disabled} className="accent-teal-700"/><span>{filter.label}</span></label>)}</div></aside><section><div className="mb-4 flex flex-wrap items-center gap-3"><div className="relative min-w-[230px] flex-1 lg:hidden"><Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={q} onChange={e => {setQ(e.target.value);setPage(1)}} className="w-full rounded-xl border border-slate-200 bg-white px-9 py-2.5 text-sm outline-none focus:border-teal-600" placeholder={t.search}/></div><button className="secondary-button lg:hidden"><SlidersHorizontal size={16}/> Filtres</button><div className="ms-auto flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1"><button className={`icon-button ${view === "grid" ? "bg-slate-100 text-teal-700" : ""}`} onClick={() => setView("grid")} aria-label="Grille"><Grid2X2 size={16}/></button><button className={`icon-button ${view === "list" ? "bg-slate-100 text-teal-700" : ""}`} onClick={() => setView("list")} aria-label="Liste"><List size={16}/></button></div></div><div className={view === "grid" ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-4"}>{result.data?.items.map(item => <BusinessCard key={item.id} item={item} t={t} compact={view === "list"}/>)}</div>{!result.isLoading && !result.data?.items.length && <div className="mt-5"><div className="empty-state"><p>{t.empty}</p>{q && <Link href={`/marketplace?q=${encodeURIComponent(q)}`} className="primary-button mt-3"><ShoppingBag size={16}/> Chercher "{q}" dans les produits</Link>}</div></div>}<div className="mt-8 flex items-center justify-between"><p className="text-sm text-slate-500">{result.data?.total ?? 0} résultats</p><div className="flex items-center gap-2"><button className="secondary-button" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Précédent</button><span className="text-sm font-bold text-ink">{page} / {totalPages}</span><button className="secondary-button" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Suivant</button></div></div></section></div></div></main><Footer t={t}/></div>;
}
