import { useMemo, useState } from "react";
import { Link } from "wouter";
import { MapPin, Phone, Plus, Search } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { VERTICALS, Vertical, tr, verticalByKey } from "@/lib/verticals";
import { Empty, Hero, Shell, btnGhost, btnPrimary, card, inputCls } from "./shared";

export function EntryCard({ entry, v, locale }: { entry: any; v: Vertical; locale: "ar" | "fr" | "en" }) {
  const key = v.fields.find(f => f.filter)?.key;
  return (
    <Link href={`${v.detailBase}/${entry.slug}`} className={`${card} block transition hover:border-[#004e89]`}>
      {entry.images?.[0] && <img src={entry.images[0]} alt="" loading="lazy" className="mb-3 h-40 w-full rounded-xl object-cover" />}
      {key && entry.attrs[key] && <span className="text-xs font-bold uppercase text-[#ff6b35]">{entry.attrs[key]}</span>}
      <h2 dir="auto" className="mt-1 text-lg font-extrabold">{entry.title}</h2>
      {entry.summary && <p dir="auto" className="mt-2 line-clamp-2 text-sm text-slate-600">{entry.summary}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
        {entry.priceLabel && <strong className="text-[#0c1514]"><bdi>{entry.priceLabel}</bdi></strong>}
        {(entry.city || entry.address) && <span className="inline-flex items-center gap-1"><MapPin size={14} />{entry.city || entry.address}</span>}
        {entry.contactPhone && <span className="inline-flex items-center gap-1"><Phone size={14} />{entry.contactPhone}</span>}
      </div>
      {entry.featured ? <span className="mt-3 inline-block rounded-full bg-[#fee7d4] px-3 py-1 text-xs font-bold text-[#b24a14]">{tr(["Mis en avant", "مميّز", "Featured"], locale)}</span> : null}
    </Link>
  );
}

export function VerticalList({ vkey, presetFilter }: { vkey: string; presetFilter?: Record<string, string> }) {
  const v = verticalByKey(vkey)!;
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const merged = useMemo(() => ({ ...filters, ...(presetFilter ?? {}) }), [filters, presetFilter]);
  const query = trpc.directory.list.useQuery({ vertical: v.key, q: q.trim() || undefined, filters: merged, page, pageSize: 12 });
  const total = query.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / 12));
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(v.title, locale)} intro={tr(v.intro, locale)} />
          {v.key === "jobs" && <div className="mt-6 flex flex-wrap gap-3"><Link href="/emploi/cv" className={btnGhost}>{tr(["Espace candidat : déposer son CV", "فضاء المترشح", "Candidate space: submit your CV"], locale)}</Link><Link href="/emploi/publier" className={btnGhost}>{tr(["Espace employeur : publier une offre", "فضاء المشغّل: نشر عرض", "Employer space: post a job"], locale)}</Link></div>}
          <div className="mt-6 grid gap-3 md:grid-cols-[1fr_auto]">
            <div className="flex items-center gap-3 rounded-2xl border bg-white px-4 py-3"><Search size={18} className="text-slate-400" /><input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder={tr(["Rechercher", "بحث", "Search"], locale)} className="w-full outline-none" /></div>
            <Link href={`/pro/publier?vertical=${v.key}`} className={btnPrimary}><Plus size={16} />{tr(["Publier une fiche", "انشر إعلاناً", "Add a listing"], locale)}</Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            {v.fields.filter(f => f.filter && !(presetFilter && f.key in presetFilter)).map(f => (
              <select key={f.key} aria-label={tr(f.label, locale)} value={filters[f.key] ?? ""} onChange={e => { setFilters(c => ({ ...c, [f.key]: e.target.value })); setPage(1); }} className={`${inputCls} !w-auto`}>
                <option value="">{tr(f.label, locale)}</option>
                {f.options?.map(o => <option key={o}>{o}</option>)}
              </select>
            ))}
          </div>
          {query.data && !query.data.available && <p role="status" className="mt-6 rounded-xl border border-[#fcb07e] bg-[#fee7d4]/50 px-4 py-3 text-sm font-semibold">{tr(["Base de données indisponible : aucune donnée affichée.", "قاعدة البيانات غير متاحة.", "Database unavailable: no data shown."], locale)}</p>}
          <section className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {query.data?.items.map((e: any) => <EntryCard key={e.id} entry={e} v={v} locale={locale} />)}
          </section>
          {query.isLoading && <p className="mt-8 text-slate-500">…</p>}
          {query.data?.available && !query.data.items.length && <Empty text={tr(v.empty, locale)} />}
          {pages > 1 && <div className="mt-8 flex items-center justify-center gap-3"><button className={btnGhost} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>←</button><span className="text-sm font-bold">{page} / {pages}</span><button className={btnGhost} disabled={page >= pages} onClick={() => setPage(p => p + 1)}>→</button></div>}
        </>
      )}
    </Shell>
  );
}

export { VERTICALS };
