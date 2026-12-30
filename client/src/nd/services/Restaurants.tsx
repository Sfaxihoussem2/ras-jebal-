import { useState } from "react";
import { Link } from "wouter";
import { CalendarDays, Search, ShoppingBag, Sparkles, Truck, Utensils } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { NdShell } from "@/nd/Layout";

/* Liste des restaurants et cafés, dans la présentation de la page Livraison. */
const FILTERS = [
  ["all", Sparkles, ["Tout", "الكل", "All"]],
  ["reservation", CalendarDays, ["Réservation de table", "حجز طاولة", "Table booking"]],
  ["delivery", Truck, ["Livraison", "التوصيل", "Delivery"]],
  ["takeaway", ShoppingBag, ["À emporter", "للأخذ", "Takeaway"]],
] as const;

export default function Restaurants() {
  const list = trpc.tables.restaurants.useQuery();
  const [q, setQ] = useState(""); const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const needle = q.trim().toLowerCase();
  const shown = (list.data ?? []).filter(r => (filter === "all" || r[filter]) && (!needle || r.name.toLowerCase().includes(needle)));
  return (
    <NdShell>
      {({ locale }) => (
        <div className="nd-container pb-14 pt-8">
          <h1 className="text-[28px] font-extrabold sm:text-[34px]">{tr(["Restaurants & cafés", "المطاعم والمقاهي", "Restaurants & cafés"], locale)}</h1>
          <p className="mt-2 text-[15px] text-[#5b636b]">{tr(["Réservez une table, faites-vous livrer ou commandez à emporter.", "احجز طاولة، اطلب التوصيل أو خوذ طلبك معاك.", "Book a table, get it delivered or take it away."], locale)}</p>
          <label className="mt-5 flex min-h-14 max-w-xl items-center gap-2.5 rounded-xl border border-[var(--nd-line)] bg-white px-4"><Search size={19} aria-hidden className="text-[var(--nd-muted)]" /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={tr(["Chercher un restaurant ou un café", "ابحث عن مطعم أو مقهى", "Search a restaurant or café"], locale)} className="w-full bg-transparent text-[15px] outline-none" /></label>
          <div className="mt-6 flex gap-3 overflow-x-auto pb-2">{FILTERS.map(([key, Icon, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`flex h-12 shrink-0 items-center gap-2.5 rounded-full pe-5 ps-1.5 text-[14px] font-bold shadow-sm ${filter === key ? "bg-[#0e5e6f] text-white" : "bg-white"}`}><span className="grid size-9 place-items-center rounded-full bg-white text-[#0e5e6f]"><Icon size={17} aria-hidden /></span>{tr(label as unknown as T3, locale)}</button>)}</div>
          {list.isLoading ? <div className="mt-6 h-64 animate-pulse rounded-2xl bg-black/5" /> : !shown.length ? <p className="mt-8 text-[#64748b]">{tr(["Aucun résultat.", "لا توجد نتائج.", "No results."], locale)}</p> : (
            <ul className="mt-6 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">{shown.map(r => (
              <li key={r.key}><Link href={r.href} className="block">
                <div className="grid h-[170px] place-items-center overflow-hidden rounded-2xl bg-[#e5e8ec]">{r.cover ? <img src={r.cover} alt="" loading="lazy" className="size-full object-cover" /> : <Utensils size={34} aria-hidden className="text-[#9aa3ad]" />}</div>
                <h2 className="mt-2.5 text-[17px] font-extrabold"><bdi>{r.name}</bdi></h2>
                {r.address && <p className="line-clamp-1 text-[13.5px] text-[#64748b]"><bdi>{r.address}</bdi></p>}
                <p className="mt-1.5 flex flex-wrap gap-1.5">{FILTERS.slice(1).filter(f => r[f[0] as "delivery"]).map(([key, Icon, label]) => <span key={key} className="flex items-center gap-1 rounded-full bg-[#e8f0ff] px-2.5 py-1 text-[11.5px] font-bold text-[#0e5e6f]"><Icon size={12} aria-hidden />{tr(label as unknown as T3, locale)}</span>)}</p>
              </Link></li>
            ))}</ul>
          )}
        </div>
      )}
    </NdShell>
  );
}
