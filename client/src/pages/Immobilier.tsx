import { Building2, Check, ChevronDown, ExternalLink, Home, MapPin, Plus, Search, ShieldCheck, UserRound, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Footer, Header, useLocale } from "@/components/marketplace";

type Listing = {
  id: string;
  title: string;
  description: string;
  type: string;
  transaction: "sale" | "rent";
  price: number | null;
  surface: number | null;
  bedrooms: number | null;
  locality: string;
  source: "agency" | "individual";
  agency?: string;
};

const seedListings: Listing[] = [
  { id: "EDF-2737", title: "Maison de campagne — projet maison d’hôte", description: "Maison de campagne à Ras Jebel, idéale pour un projet de maison d’hôte.", type: "Maison", transaction: "sale", price: null, surface: 11171, bedrooms: null, locality: "Ras Jebel, Bizerte", source: "agency", agency: "EDF Immobilier" },
  { id: "EDF-2692", title: "Appartement S+3 au centre-ville", description: "Appartement avec salon, 3 chambres, 2 salles de bain et balcon.", type: "Appartement", transaction: "sale", price: null, surface: 164, bedrooms: 3, locality: "Ras Jebel", source: "agency", agency: "EDF Immobilier" },
  { id: "EDF-2652", title: "Villa en bord de mer avec piscine", description: "Villa avec accès direct à la plage, piscine privée et jardin arboré.", type: "Villa", transaction: "sale", price: null, surface: 150, bedrooms: 3, locality: "Ras Jebel", source: "agency", agency: "EDF Immobilier" },
  { id: "TA-3475077", title: "Immeuble R+1 avec 5 appartements", description: "Titre foncier, jardin, garage et installation photovoltaïque.", type: "Immeuble", transaction: "sale", price: 520000, surface: 500, bedrooms: 10, locality: "Ras Jebel, Bizerte", source: "agency", agency: "Best Service" },
  { id: "TA-3476410", title: "Terrain agricole arboré", description: "Terrain avec titre de propriété sur la route de la plage Suisserie.", type: "Terrain", transaction: "sale", price: 395000, surface: 2322, bedrooms: null, locality: "Ras Jebel, Bizerte", source: "individual" },
  { id: "TA-3473724", title: "Terrain à vendre", description: "Terrain nu à Ras Jebel, titre et prix disponibles.", type: "Terrain", transaction: "sale", price: 160000, surface: null, bedrooms: null, locality: "Ras Jebel, Bizerte", source: "individual" },
  { id: "TA-3472426", title: "Appartement S+1 meublé à louer", description: "Appartement meublé avec Wi-Fi, cuisine et salle à manger.", type: "Appartement", transaction: "rent", price: 400, surface: null, bedrooms: 1, locality: "Ras Jebel", source: "individual" },
  { id: "TA-3472346", title: "Terrain agricole — 6 570 m²", description: "Terrain sur la route d’El Alia, potentiel maison de campagne.", type: "Terrain", transaction: "sale", price: 50000, surface: 6570, bedrooms: null, locality: "Ras Jebel, Bizerte", source: "individual" },
  { id: "CAVA-1015416", title: "Villa contemporaine à personnaliser", description: "Villa en cours d’achèvement près de la plage, entre mer et nature.", type: "Villa", transaction: "sale", price: null, surface: 200, bedrooms: 6, locality: "Rafraf Plage, Bizerte", source: "individual" },
];

const copy = {
  ar: { eyebrow: "سوق العقارات في رأس الجبل", title: "اعثر على عقارك القادم", subtitle: "إعلانات بيع وكراء من وكالات وأفراد في رأس الجبل وبنزرت.", search: "ابحث عن شقة، منزل، أرض...", all: "الكل", agency: "مع وكالة", individual: "من المالك", sale: "للبيع", rent: "للكراء", add: "إضافة عقار", admin: "فضاء الإدارة", hide: "إغلاق الإدارة", verified: "في انتظار التحقق", noPrice: "السعر عند الاتصال", area: "م²", bedroom: "غرف", location: "الموقع", source: "المصدر", publish: "معاينة الإعلان", titleField: "عنوان العقار", descriptionField: "الوصف", typeField: "النوع", priceField: "السعر (دينار)", submit: "إضافة للمعاينة", sourceField: "نوع المعلن" },
  fr: { eyebrow: "Marché immobilier de Ras Jebel", title: "Trouvez votre prochain bien", subtitle: "Annonces de vente et de location publiées par des agences et des particuliers.", search: "Appartement, maison, terrain...", all: "Toutes", agency: "Avec agence", individual: "Sans agence", sale: "À vendre", rent: "À louer", add: "Ajouter un bien", admin: "Espace administration", hide: "Fermer l’administration", verified: "En attente de vérification", noPrice: "Prix sur demande", area: "m²", bedroom: "chambres", location: "Localisation", source: "Source", publish: "Aperçu de l’annonce", titleField: "Titre du bien", descriptionField: "Description", typeField: "Type de bien", priceField: "Prix (TND)", submit: "Ajouter à l’aperçu", sourceField: "Type d’annonceur" },
  en: { eyebrow: "Ras Jebel real estate", title: "Find your next property", subtitle: "Homes, land and apartments listed by agencies and private owners.", search: "Apartment, house, land...", all: "All", agency: "With agency", individual: "Private owner", sale: "For sale", rent: "For rent", add: "Add a property", admin: "Admin area", hide: "Close admin", verified: "Pending verification", noPrice: "Price on request", area: "m²", bedroom: "bedrooms", location: "Location", source: "Source", publish: "Listing preview", titleField: "Property title", descriptionField: "Description", typeField: "Property type", priceField: "Price (TND)", submit: "Add to preview", sourceField: "Advertiser type" },
} as const;

export default function Immobilier() {
  const { locale, setLocale, t } = useLocale();
  const text = copy[locale];
  const [listings, setListings] = useState(seedListings);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "agency" | "individual">("all");
  const [transaction, setTransaction] = useState<"all" | "sale" | "rent">("all");
  const [adminOpen, setAdminOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", type: "Appartement", price: "", source: "individual" as "agency" | "individual" });

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return listings.filter((item) => {
      const matchesQuery = !needle || `${item.title} ${item.description} ${item.locality} ${item.type}`.toLowerCase().includes(needle);
      return matchesQuery && (filter === "all" || item.source === filter) && (transaction === "all" || item.transaction === transaction);
    });
  }, [filter, listings, query, transaction]);

  const addListing = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim()) return;
    setListings((current) => [{ id: `LOCAL-${Date.now()}`, title: form.title, description: form.description, type: form.type, transaction: "sale", price: form.price ? Number(form.price) : null, surface: null, bedrooms: null, locality: "Ras Jebel", source: form.source }, ...current]);
    setForm({ title: "", description: "", type: "Appartement", price: "", source: "individual" });
  };

  return <div className="min-h-screen bg-[#f7faf7] text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
    <Header locale={locale} setLocale={setLocale} t={t} />
    <main className="container py-10 lg:py-14">
      <section className="relative overflow-hidden rounded-[28px] bg-[#0c1514] px-6 py-10 text-white sm:px-10 lg:px-14">
        <div className="relative z-10 max-w-2xl"><span className="inline-flex rounded-full border border-[#fcb07e]/50 bg-white/10 px-4 py-1.5 text-sm font-bold text-[#fcb07e]">{text.eyebrow}</span><h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-6xl">{text.title}</h1><p className="mt-4 max-w-xl text-base leading-7 text-white/70 sm:text-lg">{text.subtitle}</p><div className="mt-7 flex flex-wrap gap-3"><a href="https://bizerteconnect.com/locations" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#fcb07e] px-5 py-3 text-sm font-bold text-[#0c1514]"><MapPin size={16} /> Bizerte Connect <ExternalLink size={14} /></a><button type="button" onClick={() => setAdminOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-bold text-white hover:bg-white/10"><ShieldCheck size={16} /> {adminOpen ? text.hide : text.admin}</button></div></div>
        <Building2 className="absolute -end-8 -bottom-12 size-64 text-white/5" aria-hidden="true" />
      </section>

      {adminOpen && <section className="mt-7 rounded-[22px] border border-[#fcb07e] bg-[#fffaf5] p-5 sm:p-7"><div className="mb-5 flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#b84d1d]">{text.admin}</p><h2 className="mt-1 text-2xl font-extrabold">{text.publish}</h2></div><button type="button" aria-label={text.hide} onClick={() => setAdminOpen(false)} className="rounded-full p-2 hover:bg-[#fee7d4]"><X size={18} /></button></div><form onSubmit={addListing} className="grid gap-4 md:grid-cols-2"><label className="grid gap-1.5 text-sm font-bold">{text.titleField}<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="h-11 rounded-xl border border-[#d8e1da] bg-white px-3 font-normal outline-none focus:border-[#004e89]" /></label><label className="grid gap-1.5 text-sm font-bold">{text.typeField}<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className="h-11 rounded-xl border border-[#d8e1da] bg-white px-3 font-normal"><option>Appartement</option><option>Maison</option><option>Villa</option><option>Terrain</option><option>Immeuble</option></select></label><label className="grid gap-1.5 text-sm font-bold md:col-span-2">{text.descriptionField}<textarea required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={3} className="rounded-xl border border-[#d8e1da] bg-white p-3 font-normal outline-none focus:border-[#004e89]" /></label><label className="grid gap-1.5 text-sm font-bold">{text.priceField}<input type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} className="h-11 rounded-xl border border-[#d8e1da] bg-white px-3 font-normal outline-none focus:border-[#004e89]" /></label><label className="grid gap-1.5 text-sm font-bold">{text.sourceField}<select value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value as "agency" | "individual" })} className="h-11 rounded-xl border border-[#d8e1da] bg-white px-3 font-normal"><option value="individual">{text.individual}</option><option value="agency">{text.agency}</option></select></label><button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#004e89] px-5 text-sm font-bold text-white md:col-span-2"><Plus size={17} /> {text.submit}</button></form></section>}

      <section className="mt-8 flex flex-col gap-4 rounded-[20px] border border-[#d8e1da] bg-white p-4 sm:p-5"><div className="flex flex-col gap-3 lg:flex-row lg:items-center"><div className="relative flex-1"><Search size={17} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#5e6670]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={text.search} aria-label={text.search} className="h-12 w-full rounded-full border border-[#d8e1da] bg-[#f7faf7] ps-11 pe-4 text-sm outline-none focus:border-[#004e89]" /></div><div className="flex flex-wrap gap-2">{([["all", text.all], ["agency", text.agency], ["individual", text.individual]] as const).map(([value, label]) => <button type="button" key={value} onClick={() => setFilter(value)} className={`rounded-full border px-4 py-2 text-xs font-bold ${filter === value ? "border-[#004e89] bg-[#004e89] text-white" : "border-[#d8e1da] bg-white text-[#0c1514]"}`}>{label}</button>)}</div></div><div className="flex flex-wrap gap-2">{([["all", text.all], ["sale", text.sale], ["rent", text.rent]] as const).map(([value, label]) => <button type="button" key={value} onClick={() => setTransaction(value)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${transaction === value ? "bg-[#fcb07e] text-[#0c1514]" : "bg-[#f3f8f2] text-[#5e6670]"}`}>{label}</button>)}</div></section>

      <div className="mt-7 flex items-center justify-between gap-3"><h2 className="text-2xl font-extrabold">{filtered.length} {locale === "fr" ? "annonces" : locale === "en" ? "listings" : "إعلانات"}</h2><span className="text-xs font-semibold text-[#5e6670]">{text.verified}</span></div><section aria-label={text.title} className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((item) => <article key={item.id} className="flex flex-col overflow-hidden rounded-[20px] border border-[#d8e1da] bg-white shadow-[0_8px_24px_rgba(13,20,20,0.05)]"><div className="relative flex h-36 items-center justify-center bg-[#e7f0ed]"><Home size={54} className="text-[#004e89]/25" /><span className="absolute start-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-[#004e89]">{item.type}</span><span className="absolute end-4 top-4 rounded-full bg-[#0c1514] px-3 py-1 text-[11px] font-bold text-white">{item.transaction === "rent" ? text.rent : text.sale}</span></div><div className="flex flex-1 flex-col p-5"><div className="flex items-start justify-between gap-3"><h3 className="line-clamp-2 text-lg font-extrabold">{item.title}</h3><Check size={17} className="mt-1 shrink-0 text-[#087f72]" aria-label={text.verified} /></div><p className="mt-2 line-clamp-2 text-sm leading-6 text-[#5e6670]">{item.description}</p><div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[#5e6670]"><span className="inline-flex items-center gap-1"><MapPin size={14} className="text-[#ff6b35]" />{item.locality}</span>{item.surface && <span>{item.surface.toLocaleString()} {text.area}</span>}{item.bedrooms && <span>{item.bedrooms} {text.bedroom}</span>}</div><div className="mt-auto flex items-center justify-between border-t border-[#edf1ed] pt-4"><strong className="text-[#004e89]">{item.price ? `${item.price.toLocaleString()} TND` : text.noPrice}</strong><span className="inline-flex items-center gap-1 text-xs font-bold text-[#5e6670]">{item.source === "agency" ? <Building2 size={14} /> : <UserRound size={14} />}{item.source === "agency" ? item.agency : text.individual}</span></div></div></article>)}</section>
      {filtered.length === 0 && <div className="mt-6 rounded-[20px] border border-[#d8e1da] bg-white p-10 text-center text-[#5e6670]">{text.noPrice}</div>}
    </main><Footer t={t} locale={locale} />
  </div>;
}
