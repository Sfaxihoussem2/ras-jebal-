import { Building2, CheckCircle2, ChevronDown, Home, LandPlot, MapPin, Plus, Search, ShieldCheck, Store, UserRound } from "lucide-react";
import { Link } from "wouter";
import * as React from "react";
import { useState } from "react";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";

const categories = ["Appartement", "Maison", "Villa", "Terrain", "Studio", "Local commercial", "Bureau"];
const categoryIcons = [Home, Home, Building2, LandPlot, Home, Store, Building2];

export default function Immobilier() {
  const { locale, setLocale, t } = useLocale();
  const [location, setLocation] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const recent = trpc.immobilier.listings.useQuery({ page: 1, pageSize: 6, sort: "newest" });
  const featured = trpc.immobilier.listings.useQuery({ page: 1, pageSize: 3, sort: "newest", featured: true });
  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set("q", location.trim());
    if (propertyType) params.set("propertyType", propertyType);
    if (maxPrice) params.set("maxPrice", maxPrice);
    window.location.href = `/immobilier/annonces?${params.toString()}`;
  };

  return <div className="min-h-screen bg-[#fbfcfa] text-[#0c1514]">
    <Header locale={locale} setLocale={setLocale} t={t}/>
    <main>
      <section className="relative isolate min-h-[610px] overflow-hidden bg-[#0c1514] text-white">
        <img src="/figma/hero.png" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-35"/>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(7,21,22,.96),rgba(7,21,22,.70),rgba(7,21,22,.40))]"/>
        <div className="container flex min-h-[610px] items-center py-16">
          <div className="max-w-4xl">
            <span className="inline-flex rounded-full border border-[#fcb07e]/60 bg-white/10 px-4 py-2 text-xs font-bold tracking-wide text-[#fcb07e]">MARCHÉ IMMOBILIER · RAS JEBEL</span>
            <h1 className="mt-6 max-w-3xl text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">Trouvez votre prochain logement à Ras Jebel.</h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-white/75 sm:text-lg">Maisons, appartements, studios, terrains et locaux proposés directement par des particuliers et des agences.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/immobilier/ajouter" className="inline-flex items-center gap-2 rounded-full bg-[#fcb07e] px-5 py-3 text-sm font-black text-[#0c1514] shadow-lg shadow-black/20"><Plus size={17}/> Publier mon bien</Link>
              <Link href="/immobilier/annonces" className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur hover:bg-white/20">Voir les annonces</Link>
              <Link href="/compte" className="inline-flex items-center rounded-full border border-white/20 px-5 py-3 text-sm font-bold text-white/80 hover:text-white">Mes annonces</Link>
            </div>
            <div className="mt-10 flex items-center gap-3 text-sm text-white/75"><div className="flex -space-x-2"><span className="grid size-9 place-items-center rounded-full border-2 border-[#0c1514] bg-[#fcb07e] text-[#0c1514]"><UserRound size={16}/></span><span className="grid size-9 place-items-center rounded-full border-2 border-[#0c1514] bg-[#b9ddd3] text-[#0c1514]"><Home size={16}/></span></div><span><strong className="text-white">{recent.data?.total ?? "—"}</strong> biens disponibles<br/><span className="text-xs">à Ras Jebel et environs</span></span></div>
          </div>
        </div>
        <div className="absolute bottom-0 start-1/2 w-full max-w-[1180px] -translate-x-1/2 translate-y-1/2 px-5"><form onSubmit={search} className="rounded-2xl border border-[#d8e1da] bg-white p-3 text-[#0c1514] shadow-[0_20px_60px_rgba(12,21,20,.25)]"><div className="grid gap-2 md:grid-cols-[1.4fr_1fr_1fr_auto]"><label className="relative flex items-center gap-2 rounded-xl bg-[#f3f8f2] px-4 py-2"><MapPin size={18} className="shrink-0 text-[#004e89]"/><span className="sr-only">Où ?</span><input value={location} onChange={e => setLocation(e.target.value)} placeholder="Quartier, ville ou zone" className="h-10 w-full bg-transparent text-sm outline-none"/></label><label className="relative flex items-center gap-2 rounded-xl bg-[#f3f8f2] px-4 py-2"><Building2 size={18} className="shrink-0 text-[#004e89]"/><span className="sr-only">Type de bien</span><select value={propertyType} onChange={e => setPropertyType(e.target.value)} className="h-10 w-full appearance-none bg-transparent text-sm outline-none"><option value="">Tous les types</option>{categories.map(category => <option key={category}>{category}</option>)}</select><ChevronDown size={15} className="pointer-events-none absolute end-4"/></label><label className="flex items-center gap-2 rounded-xl bg-[#f3f8f2] px-4 py-2"><span className="text-sm font-bold text-[#004e89]">TND</span><span className="sr-only">Budget maximum</span><input type="number" min="0" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} placeholder="Budget max" className="h-10 w-full bg-transparent text-sm outline-none"/></label><button className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-[#004e89] px-6 text-sm font-black text-white"><Search size={18}/> Rechercher</button></div><div className="mt-3 flex flex-wrap items-center gap-5 border-t border-[#edf1ed] px-2 pt-3 text-xs font-bold text-[#5e6670]"><span className="inline-flex items-center gap-2"><CheckCircle2 size={15} className="text-[#087f72]"/> Annonces vérifiées</span><span className="inline-flex items-center gap-2"><PhoneIcon/> Contact direct</span><span className="inline-flex items-center gap-2"><ShieldCheck size={15} className="text-[#087f72]"/> Sans intermédiaire</span></div></form></div>
      </section>

      <div className="container pb-16 pt-32 sm:pt-28">
        <section><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-bold text-[#ff6b35]">Explorer</p><h2 className="mt-1 text-3xl font-black">Rechercher par type</h2></div><Link href="/immobilier/annonces" className="text-sm font-bold text-[#004e89]">Toutes les annonces →</Link></div><div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">{categories.map((category, i) => { const Icon = categoryIcons[i]; return <Link key={category} href={`/immobilier/annonces?propertyType=${encodeURIComponent(category)}`} className="group rounded-2xl border border-[#d8e1da] bg-white p-4 transition hover:-translate-y-1 hover:border-[#004e89] hover:shadow-lg"><Icon size={24} className="text-[#004e89] transition group-hover:text-[#ff6b35]"/><span className="mt-5 block text-sm font-black">{category}</span><span className="mt-1 block text-xs text-[#5e6670]">Voir les biens</span></Link>; })}</div></section>

        <ListingSection title="Biens à la une" eyebrow="Sélection Ras Jebel" result={featured} empty="Aucun bien à la une pour le moment."/>
        <ListingSection title="Annonces récentes" eyebrow="Dernières publications" result={recent} empty="Aucune annonce publiée pour le moment."/>

        <section className="relative mt-20 overflow-hidden rounded-[28px] bg-[#0c1514] px-7 py-10 text-white sm:px-12"><div className="relative z-10 max-w-xl"><p className="text-sm font-bold text-[#fcb07e]">Vous êtes propriétaire ?</p><h2 className="mt-2 text-3xl font-black">Publiez votre bien gratuitement.</h2><p className="mt-3 leading-7 text-white/70">Présentez votre logement aux habitants de Ras Jebel. Votre annonce sera vérifiée avant publication.</p><Link href="/immobilier/ajouter" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#fcb07e] px-5 py-3 text-sm font-black text-[#0c1514]"><Plus size={17}/> Publier mon bien</Link></div><Home className="absolute -bottom-12 end-8 size-56 text-white/5"/></section>
        <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#f1d6c3] bg-[#fff8f2] p-5 sm:flex-row sm:items-center"><ShieldCheck className="shrink-0 text-[#b84d1d]" size={25}/><div><strong className="block">Votre sécurité avant tout</strong><p className="mt-1 text-sm leading-6 text-[#5e6670]">Ne versez jamais d’argent avant d’avoir visité le bien et vérifié l’identité de l’annonceur.</p></div></section>
      </div>
    </main><Footer t={t} locale={locale}/>
  </div>;
}

function ListingSection({ title, eyebrow, result, empty }: { title: string; eyebrow: string; result: any; empty: string }) { return <section className="mt-20"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-sm font-bold text-[#ff6b35]">{eyebrow}</p><h2 className="mt-1 text-3xl font-black">{title}</h2></div><Link href="/immobilier/annonces" className="text-sm font-bold text-[#004e89]">Voir plus →</Link></div>{result.isLoading ? <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(i => <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200"/>)}</div> : result.isError || result.data?.available === false ? <div className="mt-6 rounded-2xl border border-[#d8e1da] bg-white p-10 text-center text-slate-500">Les annonces sont momentanément indisponibles.</div> : (result.data?.items ?? []).length === 0 ? <div className="mt-6 rounded-2xl border border-[#d8e1da] bg-white p-10 text-center text-slate-500">{empty}</div> : <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{result.data.items.map((item: any) => <PropertyCard key={item.id} item={item}/>)}</div>}</section>; }
function PropertyCard({ item }: { item: any }) { return <Link href={`/immobilier/${item.id}`} className="group overflow-hidden rounded-2xl border border-[#d8e1da] bg-white transition hover:-translate-y-1 hover:shadow-xl"><div className="relative h-52 overflow-hidden bg-[#e7f0ed]">{item.mainImageUrl ? <img src={item.mainImageUrl} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105"/> : <div className="grid h-full place-items-center text-[#004e89]/30"><Home size={60}/></div>}<span className="absolute start-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-black text-[#087f72]">Disponible</span><span className="absolute end-4 top-4 rounded-full bg-[#0c1514]/85 px-3 py-1 text-xs font-bold text-white">{item.images?.length ?? 0} photo(s)</span></div><div className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-[#5e6670]">{item.propertyType} · {item.transactionType === "rent" ? "Location" : "Vente"}</p><h3 className="mt-1 line-clamp-2 text-lg font-black">{item.title}</h3></div><strong className="shrink-0 text-[#004e89]">{item.price ? `${Number(item.price).toLocaleString()} ${item.currency}` : "Sur demande"}</strong></div><p className="mt-4 flex items-center gap-1 text-sm text-[#5e6670]"><MapPin size={15}/>{item.neighborhood || item.city}</p><div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-[#5e6670]"><span className="rounded-full bg-[#f3f8f2] px-2.5 py-1">{item.sellerType === "agency" ? "Agence" : "Particulier"}</span>{item.surfaceArea && <span className="rounded-full bg-[#f3f8f2] px-2.5 py-1">{item.surfaceArea} m²</span>}</div></div></Link>; }
function PhoneIcon() { return <span className="grid size-[15px] place-items-center rounded-full bg-[#087f72] text-[9px] font-black text-white">☎</span>; }
