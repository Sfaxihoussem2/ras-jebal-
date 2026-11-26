import { Compass, SlidersHorizontal, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { DataNotice, EmptyState, Footer, Header, ProductCard, SectionHeading, useLocale } from "@/components/marketplace";

export default function Marketplace() {
  const { locale, setLocale, t } = useLocale();
  const searchString = useSearch();
  const query = useMemo(() => new URLSearchParams(searchString), [searchString]);
  const urlQ = query.get("q") ?? "";
  const urlCategory = query.get("category") ?? "all";
  const [q, setQ] = useState(urlQ);
  const [category, setCategory] = useState(urlCategory);
  const [page, setPage] = useState(1);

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

  const products = trpc.catalog.products.useQuery({ q: q || undefined, category: category === "all" ? undefined : category, page, pageSize: 12 });
  const totalPages = Math.max(1, Math.ceil((products.data?.total ?? 0) / 12));
  return <div className="min-h-screen bg-[#FBFCFC]"><Header locale={locale} setLocale={setLocale} t={t}/><main className="page-shell"><div className="container">{(products.data?.available === false || products.isError) && <DataNotice text={t.dataUnavailable}/>}<div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="eyebrow">Ras Jebel marketplace</p><h1 className="text-4xl font-extrabold tracking-[-.06em] text-ink md:text-6xl">Les produits près de vous</h1><p className="mt-4 max-w-2xl text-base leading-8 text-slate-500">Un catalogue local avec les prix, marques, marchands et dates de vérification lorsqu’ils ont été publiés.</p></div><div className="rounded-2xl border border-orange-100 bg-[#FFF8F2] px-4 py-3 text-sm font-semibold text-orange-700"><Sparkles className="me-2 inline" size={15}/> Prix et stock non inventés</div></div><div className="mb-8 grid gap-4 lg:grid-cols-[240px_1fr]"><aside className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-5 flex items-center gap-2 font-extrabold text-ink"><SlidersHorizontal size={17} className="text-teal-700"/> Affiner</div><label className="filter-label">Recherche</label><input value={q} onChange={e => {setQ(e.target.value);setPage(1)}} className="mb-5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-600" placeholder="Produit, marque, magasin"/><label className="filter-label">Catégorie</label><select value={selectedCategoryValue} onChange={e => {setCategory(e.target.value);setPage(1)}} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none"><option value="all">Toutes les catégories</option>{(categories.data?.items ?? []).map(item => <option key={item.id} value={item.name}>{item.name}</option>)}</select><div className="mt-6 rounded-xl bg-mist p-3 text-xs leading-5 text-slate-500">Les cartes reprennent les informations publiques et leurs sources. Une image absente n’est pas remplacée par une photo générique de produit.</div></aside><section><div className="mb-5 flex items-center justify-between"><SectionHeading title={`${products.data?.total ?? 0} produits recensés`} link=""/><select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600"><option>Pertinence</option><option>Nom</option><option>Marchand</option></select></div>{products.data?.items.length ? <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">{products.data.items.map(item => <ProductCard key={item.id} item={item} t={t}/>)}</div> : !products.isLoading && <div className="mt-5"><div className="empty-state"><p>{t.empty}</p>{q && <Link href={`/commerces?q=${encodeURIComponent(q)}`} className="primary-button mt-3"><Compass size={16}/> Chercher "{q}" dans les commerces</Link>}</div></div>}<div className="mt-8 flex items-center justify-between"><p className="text-sm text-slate-500">Page {page} / {totalPages}</p><div className="flex gap-2"><button className="secondary-button" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Précédent</button><button className="secondary-button" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Suivant</button></div></div></section></div></div></main><Footer t={t}/></div>;
}
