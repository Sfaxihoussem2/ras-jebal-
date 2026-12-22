import { ReactNode, useEffect, useRef, useState } from "react";
import { Download, Search, X } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { Pagination } from "../listing";

/* Éléments communs aux écrans de gestion (08.02 à 08.19). */
export const TONE = { ok: "bg-[#e7f6ec] text-[#067647]", wait: "bg-[#fef6e4] text-[#a15c07]", info: "bg-[#e8f0fe] text-[#1d4ed8]", off: "bg-[var(--nd-line)] text-[var(--nd-ink-2)]", bad: "bg-[#fef3f2] text-[#b42318]" };
export const Pill = ({ tone, children }: { tone: keyof typeof TONE; children: ReactNode }) => <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ${TONE[tone]}`}><span aria-hidden className="size-1.5 rounded-full bg-current" />{children}</span>;

export function AdminOnly({ locale, children }: { locale: Locale; children: ReactNode }) {
  const role = useAuth().user?.role;
  return role === "admin" ? <>{children}</> : <p className="nd-card p-8 text-center">{tr(["Réservé au super administrateur.", "مخصّص للمدير العام.", "Super admin only."], locale)}</p>;
}

/** Onglets soulignés avec leur nombre d'éléments. */
export function CountTabs<K extends string>({ value, options, onChange, locale }: { value: K; options: [K, T3, number][]; onChange: (k: K) => void; locale: Locale }) {
  return <div role="group" aria-label={tr(["État", "الحالة", "Status"], locale)} className="mb-4 flex gap-6 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">{options.map(([k, l, n]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 pb-2.5 text-[15px] ${value === k ? "border-[var(--nd-brand)] font-bold text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)] hover:text-[var(--nd-brand)]"}`}>{tr(l, locale)}<span className={`rounded-full px-2 text-[12px] font-bold ${value === k ? "bg-[var(--nd-brand)] text-white" : "bg-[var(--nd-line)]"}`}>{n}</span></button>)}</div>;
}
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <label className="flex h-11 min-w-60 flex-1 items-center gap-2 rounded-[10px] border-[1.5px] border-[var(--nd-field)] bg-white px-3 focus-within:border-[var(--nd-brand)]"><Search size={16} aria-hidden /><input type="search" value={value} onChange={e => onChange(e.target.value)} aria-label={placeholder} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent outline-none" /></label>;
}
export const Pick = ({ value, onChange, label, options }: { value: string; onChange: (v: string) => void; label: string; options: [string, string][] }) => <select value={value} onChange={e => onChange(e.target.value)} aria-label={label} className="nd-input !h-11 !w-auto max-w-60"><option value="">{label}</option>{options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>;

export type Column<T> = { head: T3; cell: (row: T) => ReactNode; className?: string };
/** Tableau paginé, avec sélection facultative. */
export function DataTable<T extends { id: number }>({ rows, columns, locale, size = 15, resetKey, selected, onSelect, name }: { rows: T[]; columns: Column<T>[]; locale: Locale; size?: number; resetKey?: string; selected?: number[]; onSelect?: (ids: number[]) => void; name?: (row: T) => string }) {
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [resetKey]);
  const pages = Math.max(1, Math.ceil(rows.length / size)); const at = Math.min(page, pages); const shown = rows.slice((at - 1) * size, at * size);
  const pick = selected && onSelect ? { has: new Set(selected), set: onSelect } : null; const all = !!pick && shown.length > 0 && shown.every(r => pick.has.has(r.id));
  if (!rows.length) return <p className="nd-card p-8 text-center text-[var(--nd-muted)]">{tr(["Aucun résultat.", "لا توجد نتائج.", "No results."], locale)}</p>;
  return (
    <>
      <div className="nd-card overflow-x-auto"><table className="w-full text-[14px]">
        <thead className="bg-[var(--nd-bg)] text-[13px] text-[var(--nd-muted)]"><tr>{pick && <th scope="col" className="w-10 p-3"><input type="checkbox" className="nd-check" checked={all} aria-label={tr(["Tout sélectionner sur cette page", "تحديد كل الصفحة", "Select the whole page"], locale)} onChange={() => { const ids = shown.map(r => r.id); pick.set(all ? selected!.filter(i => !ids.includes(i)) : Array.from(new Set([...selected!, ...ids]))); }} /></th>}{columns.map(c => <th key={c.head[0]} scope="col" className="whitespace-nowrap p-3 text-start font-semibold">{tr(c.head, locale)}</th>)}</tr></thead>
        <tbody>{shown.map(r => <tr key={r.id} className={`border-t border-[var(--nd-line-soft)] ${pick?.has.has(r.id) ? "bg-[var(--nd-brand-soft)]" : ""}`}>{pick && <td className="p-3"><input type="checkbox" className="nd-check" checked={pick.has.has(r.id)} aria-label={name?.(r) ?? String(r.id)} onChange={() => pick.set(pick.has.has(r.id) ? selected!.filter(i => i !== r.id) : [...selected!, r.id])} /></td>}{columns.map(c => <td key={c.head[0]} className={`p-3 align-middle ${c.className ?? ""}`}>{c.cell(r)}</td>)}</tr>)}</tbody>
      </table></div>
      <div className="flex flex-wrap items-end justify-between gap-3"><p className="pt-4 text-[13px] text-[var(--nd-muted)]" role="status">{tr([`${(at - 1) * size + 1}–${Math.min(at * size, rows.length)} sur ${rows.length}`, `عرض ${(at - 1) * size + 1}–${Math.min(at * size, rows.length)} من ${rows.length}`, `${(at - 1) * size + 1}–${Math.min(at * size, rows.length)} of ${rows.length}`], locale)}</p><Pagination page={at} pages={pages} onPage={setPage} locale={locale} /></div>
    </>
  );
}
export const Act = ({ danger, ...p }: { danger?: boolean; children: ReactNode; onClick: () => void; disabled?: boolean }) => <button type="button" className={`whitespace-nowrap text-[13.5px] font-semibold hover:underline disabled:opacity-50 ${danger ? "text-[var(--nd-danger)]" : "text-[var(--nd-brand)]"}`} {...p} />;

/** Fenêtre de saisie : `dialog` natif (Échap, focus et arrière-plan gérés par le navigateur). */
export function Modal({ title, onClose, children, locale }: { title: string; onClose: () => void; children: ReactNode; locale: Locale }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} className="m-auto max-h-[92dvh] w-[min(680px,calc(100vw-24px))] overflow-y-auto rounded-2xl bg-white p-5 text-[var(--nd-ink)] backdrop:bg-black/50 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-[20px] font-extrabold" dir="auto">{title}</h2><button type="button" onClick={() => ref.current?.close()} aria-label={tr(["Fermer", "إغلاق", "Close"], locale)} className="grid size-9 place-items-center rounded-lg hover:bg-[var(--nd-bg)]"><X size={20} /></button></div>
      {children}
    </dialog>
  );
}
export const FormField = ({ label, area, ...p }: { label: string; area?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) => <label className="flex min-w-0 flex-col gap-1.5"><span className="nd-label">{label}</span>{area ? <textarea rows={3} className="nd-input !h-auto py-3" dir="auto" {...(p as object)} /> : <input className="nd-input" dir="auto" {...p} />}</label>;
export const formText = (form: HTMLFormElement) => { const f = new FormData(form); return (name: string) => String(f.get(name) ?? "").trim(); };

/** Export CSV lisible par Excel. Une cellule ne peut pas devenir une formule. */
export function downloadCsv(name: string, head: string[], rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => { const s = String(v ?? "").replace(/\r?\n/g, " "); return `"${(/^[=@\t]|^[+-](?![\d\s]+$)/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
  const url = URL.createObjectURL(new Blob([`\uFEFF${[head, ...rows].map(r => r.map(cell).join(";")).join("\r\n")}`], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const CsvButton = ({ onClick, locale }: { onClick: () => void; locale: Locale }) => <button type="button" onClick={onClick} className="nd-btn nd-btn--m nd-btn--outline"><Download size={16} aria-hidden />{tr(["Exporter CSV", "تصدير CSV", "Export CSV"], locale)}</button>;
