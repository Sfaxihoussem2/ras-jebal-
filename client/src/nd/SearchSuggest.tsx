import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Clock, Search as SearchIcon, Store } from "lucide-react";
import { useBusinessName } from "@/lib/businessName";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { known } from "./listing";
import { Icon } from "./Layout";

/* Recherche du haut de page avec suggestions et recherches récentes (04.01). */
const KEY = "rj-recent-searches";
const recent = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.filter(x => typeof x === "string").slice(0, 5) : []; } catch { return []; } };
const remember = (q: string) => { try { localStorage.setItem(KEY, JSON.stringify([q, ...recent().filter(x => x !== q)].slice(0, 5))); } catch { /* navigation privée */ } };
type Option = { group: T3; icon: typeof Clock; title: string; sub?: string; run: () => void };

export function SearchSuggest({ locale, className = "" }: { locale: Locale; className?: string }) {
  const [, navigate] = useLocation(); const id = useId(); const form = useRef<HTMLFormElement>(null); const nameOf = useBusinessName(locale);
  const [text, setText] = useState(""); const [q, setQ] = useState(""); const [open, setOpen] = useState(false); const [at, setAt] = useState(-1); const [past, setPast] = useState<string[]>([]);
  useEffect(() => { const t = setTimeout(() => setQ(text.trim().slice(0, 60)), 250); return () => clearTimeout(t); }, [text]);
  const live = trpc.catalog.suggest.useQuery({ q }, { enabled: open && q.length >= 2, staleTime: 60_000, placeholderData: p => p, retry: false });
  const go = (href: string, label?: string) => { if (label) remember(label); setOpen(false); setAt(-1); navigate(href); };
  const search = (v: string) => { const s = v.trim(); if (s) setText(s); go(s ? `/recherche?q=${encodeURIComponent(s)}` : "/commerces", s || undefined); };
  const typing = text.trim().length >= 2;
  const options: Option[] = [
    ...(typing ? (live.data?.terms ?? []).map(t => ({ group: ["Suggestions", "اقتراحات", "Suggestions"] as T3, icon: SearchIcon, title: t, run: () => search(t) })) : []),
    ...(typing ? (live.data?.businesses ?? []).map(b => ({ group: ["Commerces et professionnels", "محلات ومهنيون", "Businesses"] as T3, icon: Store, title: nameOf(b.name), sub: [known(b.subcategory), known(b.address)].filter(Boolean).join(" · "), run: () => go(`/commerces/${b.slug}`) })) : []),
    ...past.filter(p => !text.trim() || p.toLowerCase().includes(text.trim().toLowerCase())).map(p => ({ group: ["Recherches récentes", "عمليات البحث الأخيرة", "Recent searches"] as T3, icon: Clock, title: p, run: () => search(p) })),
  ];
  const shown = open && options.length > 0; const label = tr(["Rechercher", "بحث", "Search"], locale);
  return (
    <form ref={form} role="search" className={`relative flex h-12 items-center gap-3 rounded-xl border-[1.5px] border-[var(--nd-field)] bg-white pe-1.5 ps-4 focus-within:border-[var(--nd-brand)] ${className}`} onSubmit={e => { e.preventDefault(); if (shown && options[at]) options[at].run(); else search(text); }} onBlur={e => { if (!form.current?.contains(e.relatedTarget)) { setOpen(false); setAt(-1); } }}>
      <Icon name="search" />
      <input type="search" value={text} role="combobox" aria-label={label} aria-expanded={shown} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={shown && at >= 0 ? `${id}-${at}` : undefined} autoComplete="off" maxLength={100} placeholder={tr(["Que cherchez-vous ?", "عن ماذا تبحث؟", "What are you looking for?"], locale)} className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[var(--nd-placeholder)]"
        onFocus={() => { setPast(recent()); setOpen(true); }} onChange={e => { setText(e.target.value); setAt(-1); setOpen(true); }}
        onKeyDown={e => { if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); setAt(-1); } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && options.length) { e.preventDefault(); setOpen(true); setAt(i => e.key === "ArrowDown" ? (i + 1) % options.length : (i <= 0 ? options.length : i) - 1); } }} />
      <button className="nd-btn nd-btn--m !h-11 !px-5">{tr(["Rechercher", "ابحث", "Search"], locale)}</button>
      {shown && <ul id={`${id}-list`} role="listbox" aria-label={label} className="absolute inset-x-0 top-full z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-[var(--nd-line)] bg-white py-2 shadow-lg">
        {options.map((o, i) => <li key={`${o.group[0]}${i}`} role="presentation">{o.group[0] !== options[i - 1]?.group[0] && <p aria-hidden className="px-4 pb-1 pt-3 text-[13px] font-bold text-[var(--nd-placeholder)]">{tr(o.group, locale)}</p>}
          <div id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerDown={e => e.preventDefault()} onClick={o.run} onPointerEnter={() => setAt(i)} className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${i === at ? "bg-[var(--nd-brand-soft)]" : ""}`}><o.icon size={18} className="shrink-0 text-[var(--nd-muted)]" aria-hidden /><span className="min-w-0"><span className="block truncate font-semibold"><bdi>{o.title}</bdi></span>{o.sub && <span className="block truncate text-[12.5px] text-[var(--nd-muted)]"><bdi>{o.sub}</bdi></span>}</span></div></li>)}
      </ul>}
    </form>
  );
}
