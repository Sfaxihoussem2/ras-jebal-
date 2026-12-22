import { useMemo, useState } from "react";
import { Link } from "wouter";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { EVENT_SUBPAGES, T3, tr, verticalByKey } from "@/lib/verticals";
import { Icon, NdShell } from "../Layout";
import { Breadcrumb, CheckOption, EmptyState, FavoriteButton, FilterGroup, FilterPanel, Skeleton } from "../listing";

/* Agenda des événements (maquette 05.07). */

type Ev = { id: number; slug: string; title: string; images: string[]; attrs: Record<string, string>; city: string | null; address: string | null };
type Period = "today" | "week" | "weekend" | "month";
const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
/** « 2026-12-22 » lu comme une date locale (sans décalage de fuseau). */
const parseDay = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v ?? ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(v); };
const lang = (l: Locale) => (l === "ar" ? "ar-TN" : l === "en" ? "en-GB" : "fr-FR");

function inPeriod(d: Date, p: Period, today: Date) {
  const diff = (day0(d).getTime() - today.getTime()) / 86_400_000;
  if (diff < 0) return false;
  if (p === "today") return diff === 0;
  if (p === "week") return diff < 7;
  if (p === "month") return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  const toSat = (6 - today.getDay() + 7) % 7; // samedi et dimanche qui viennent
  return diff >= toSat && diff <= toSat + 1 || (today.getDay() === 0 && diff === 0);
}

function EventCard({ e, locale }: { e: Ev; locale: Locale }) {
  const d = parseDay(e.attrs.date);
  return (
    <article className="nd-card flex flex-col overflow-hidden !rounded-xl">
      <div className="relative grid h-[160px] place-items-center bg-[var(--nd-field)]">{e.images[0] ? <img src={e.images[0]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /> : <Icon name="image" />}{e.attrs.category && <span className="absolute start-2.5 top-2.5 rounded-md bg-white/95 px-2.5 py-0.5 text-[13px] font-bold">{e.attrs.category}</span>}<span className="absolute end-2.5 top-2.5"><FavoriteButton type="events" slug={e.slug} label={e.title} locale={locale} /></span></div>
      <div className="flex gap-3 p-3.5">
        <span className="flex size-14 shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><span className="text-[20px] font-extrabold leading-none">{d.getDate()}</span><span className="text-[11px]">{d.toLocaleDateString(lang(locale), { month: "short" })}</span></span>
        <div className="min-w-0"><h3 className="font-bold leading-snug"><Link href={`/evenements/${e.slug}`} className="hover:text-[var(--nd-brand)]"><bdi>{e.title}</bdi></Link></h3>{(e.attrs.place || e.city) && <p className="flex items-center gap-1.5 text-[13px] text-[var(--nd-muted)]"><Icon name="pin" /><bdi className="truncate">{e.attrs.place || e.city}</bdi></p>}{e.attrs.time && <p className="flex items-center gap-1.5 text-[13px] text-[var(--nd-muted)]"><Icon name="clock" /><span dir="ltr">{[e.attrs.time, e.attrs.endTime].filter(Boolean).join(" – ")}</span></p>}{(e.attrs.subtype || e.attrs.entry) && <p className="text-[13px] text-[var(--nd-muted)]">{[e.attrs.subtype, e.attrs.entry].filter(Boolean).join(" · ")}</p>}</div>
      </div>
    </article>
  );
}

export function NdEvents({ category }: { category?: string }) {
  const v = verticalByKey("events")!;
  const sub = EVENT_SUBPAGES.find(s => s.category === category);
  const [period, setPeriod] = useState<Period>("week");
  const [day, setDay] = useState<string | null>(null);
  const [cats, setCats] = useState<string[]>(category ? [category] : []);
  const [types, setTypes] = useState<string[]>([]);
  const query = trpc.directory.list.useQuery({ vertical: "events", filters: category ? { category } : {}, page: 1, pageSize: 50 });
  const today = useMemo(() => day0(new Date()), []);
  const week = Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + i * 86_400_000));
  const all = ((query.data?.items ?? []) as Ev[]).filter(e => !Number.isNaN(parseDay(e.attrs.date).getTime()));
  const counts = new Map<string, number>(); for (const e of all) { const k = key(parseDay(e.attrs.date)); counts.set(k, (counts.get(k) ?? 0) + 1); }
  const shown = all.filter(e => { const d = parseDay(e.attrs.date); return (day ? key(d) === day : inPeriod(d, period, today)) && (!cats.length || cats.includes(e.attrs.category)) && (!types.length || types.includes(e.attrs.subtype)); }).sort((a, b) => +parseDay(a.attrs.date) - +parseDay(b.attrs.date));
  const groups = new Map<string, Ev[]>(); for (const e of shown) { const k = key(parseDay(e.attrs.date)); groups.set(k, [...(groups.get(k) ?? []), e]); }
  const toggle = (list: string[], set: (x: string[]) => void, x: string) => set(list.includes(x) ? list.filter(y => y !== x) : [...list, x]);
  const PERIODS: [Period, T3][] = [["today", ["Aujourd'hui", "اليوم", "Today"]], ["week", ["Cette semaine", "هذا الأسبوع", "This week"]], ["weekend", ["Ce week-end", "نهاية الأسبوع", "This weekend"]], ["month", ["Ce mois", "هذا الشهر", "This month"]]];
  return (
    <NdShell>
      {({ locale }) => (
        <div className="nd-container flex flex-col gap-5 pb-14 pt-5">
          <Breadcrumb items={[["/", tr(["Accueil", "الرئيسية", "Home"], locale)], [sub ? "/evenements" : null, tr(["Agenda", "الأجندة", "Events"], locale)], ...(sub ? [[null, tr(sub.title, locale)] as [null, string]] : [])]} locale={locale} />
          <div className="flex flex-wrap items-end justify-between gap-3"><h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]">{sub ? tr(sub.title, locale) : tr(["Agenda de Ras Jebel", "أجندة رأس الجبل", "Ras Jebel events"], locale)}</h1><Link href="/evenements/proposer" className="nd-btn nd-btn--m"><Icon name="plus" />{tr(["Proposer un événement", "اقترح حدثًا", "Suggest an event"], locale)}</Link></div>
          <div role="tablist" className="flex gap-6 overflow-x-auto border-b border-[var(--nd-line)]">{PERIODS.map(([p, l]) => <button key={p} type="button" role="tab" aria-selected={!day && period === p} onClick={() => { setPeriod(p); setDay(null); }} className={`-mb-px shrink-0 border-b-[3px] pb-2.5 text-[15px] font-semibold ${!day && period === p ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)]"}`}>{tr(l, locale)}</button>)}</div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">{week.map(d => { const k = key(d); const on = day === k; const n = counts.get(k) ?? 0; return <button key={k} type="button" aria-pressed={on} onClick={() => setDay(on ? null : k)} className={`flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white"}`}><span className="text-[12.5px]">{d.toLocaleDateString(lang(locale), { weekday: "long" })}</span><span className="text-[20px] font-extrabold">{d.getDate()}</span><span aria-label={tr([`${n} événement(s)`, `${n} حدث`, `${n} event(s)`], locale)} className={`size-1.5 rounded-full ${n ? (on ? "bg-white" : "bg-[var(--nd-brand)]") : "bg-transparent"}`} /></button>; })}</div>
          <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr]">
            <section className="flex min-w-0 flex-col gap-6 lg:order-1">
              {query.isLoading ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map(i => <Skeleton key={i} />)}</div>
                : groups.size ? [...groups.entries()].map(([k, list]) => { const d = parseDay(list[0].attrs.date); return <div key={k}><h2 className="mb-3 text-[19px] font-bold text-[var(--nd-brand)]">{key(d) === key(today) ? `${tr(["Aujourd'hui", "اليوم", "Today"], locale)} · ` : ""}{d.toLocaleDateString(lang(locale), { weekday: "long", day: "numeric", month: "long" })}</h2><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map(e => <EventCard key={e.id} e={e} locale={locale} />)}</div></div>; })
                : <EmptyState text={all.length ? tr(["Aucun événement sur cette période.", "لا توجد أحداث في هذه الفترة.", "No events in this period."], locale) : tr(v.empty, locale)} action={{ href: "/evenements/proposer", label: ["Proposer un événement", "اقترح حدثًا", "Suggest an event"] }} locale={locale} />}
            </section>
            <FilterPanel locale={locale} onReset={cats.length > (category ? 1 : 0) || types.length ? () => { setCats(category ? [category] : []); setTypes([]); } : undefined}>
              {!category && <FilterGroup title={tr(["Catégorie", "الصنف", "Category"], locale)}>{EVENT_SUBPAGES.map(s => <CheckOption key={s.category} label={tr(s.title, locale)} count={all.filter(e => e.attrs.category === s.category).length} checked={cats.includes(s.category)} onChange={() => toggle(cats, setCats, s.category)} />)}</FilterGroup>}
              <FilterGroup title={tr(["Type", "النوع", "Type"], locale)}>{(v.fields.find(f => f.key === "subtype")?.options ?? []).map(o => <CheckOption key={o} label={o} count={all.filter(e => e.attrs.subtype === o).length} checked={types.includes(o)} onChange={() => toggle(types, setTypes, o)} />)}</FilterGroup>
            </FilterPanel>
          </div>
        </div>
      )}
    </NdShell>
  );
}
