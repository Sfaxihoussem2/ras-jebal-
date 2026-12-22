import { ChangeEvent, useMemo, useState } from "react";
import { Check, Download, Upload, ExternalLink, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import type { inferRouterOutputs } from "@trpc/server";
import { parseNameSheet } from "@shared/businessNames";
import type { AppRouter } from "../../../../server/routers";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Empty, Hero, LoginPrompt, Shell, btnGhost, btnPrimary, card, inputCls } from "../directory/shared";

type Row = inferRouterOutputs<AppRouter>["names"]["list"][number];
type Names = { fr: string; ar: string; en: string };
type Filter = "todo" | "note" | "done" | "all";
const FIELDS: { key: keyof Names; label: string; dir: "ltr" | "rtl" }[] = [{ key: "fr", label: "Français", dir: "ltr" }, { key: "ar", label: "العربية", dir: "rtl" }, { key: "en", label: "English", dir: "ltr" }];
const FILTERS: [Filter, string][] = [["todo", "À valider"], ["note", "Avec remarque"], ["done", "Validés"], ["all", "Tous"]];
const PAGE = 25;
const complete = (n: Names) => FIELDS.every(f => n[f.key].trim());

/** CSV lisible par Excel (séparateur « ; », accents et arabe conservés). */
function exportCsv(rows: Row[]) {
  // Un texte commençant par = + - @ serait exécuté comme une formule par Excel.
  const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const lines = [["N°", "Nom actuel", "Français", "Arabe", "Anglais", "Validé", "Catégorie", "Remarque"], ...rows.map(r => [r.id, r.original, r.fr, r.ar, r.en, r.validated ? "oui" : "non", r.subcategory ?? r.category, r.note])];
  const url = URL.createObjectURL(new Blob([`\uFEFF${lines.map(l => l.map(cell).join(";")).join("\r\n")}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = "noms-commerces.csv"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminBusinessNames() {
  const auth = useAuth();
  const isAdmin = auth.user?.role === "admin";
  const utils = trpc.useUtils();
  const list = trpc.names.list.useQuery(undefined, { enabled: isAdmin, refetchOnWindowFocus: false, retry: false });
  const [edits, setEdits] = useState<Record<number, Names>>({});
  const [q, setQ] = useState(""); const [filter, setFilter] = useState<Filter>("todo"); const [page, setPage] = useState(1);
  const refresh = async () => { await utils.names.list.invalidate(); void utils.catalog.names.invalidate(); };
  const save = trpc.names.save.useMutation({
    onSuccess: async (r, input) => { await refresh(); setEdits(e => Object.fromEntries(Object.entries(e).filter(([id]) => !input.items.some(i => i.id === Number(id))))); toast.success(r.saved === 1 ? "Nom enregistré" : `${r.saved} noms enregistrés`); },
    onError: e => { toast.error(e.message); },
  });
  const [importing, setImporting] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const bulkSave = trpc.names.save.useMutation();
  const importExcel = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    setImporting(true); setImportErrors([]);
    try {
      const { default: readXlsx } = await import("read-excel-file/browser");
      const sheets = await readXlsx(file).catch(() => { throw new Error("Fichier illisible. Dans Excel, enregistrez-le au format « Classeur Excel (.xlsx) »."); });
      const { items, errors } = parseNameSheet(sheets[0]?.data ?? [], rows);
      setImportErrors(errors);
      if (!items.length) { if (!errors.length) toast.error("Aucune ligne marquée « oui » dans la colonne Validé."); return; }
      if (!confirm(`Importer ${items.length} commerce(s) ?${errors.length ? ` ${errors.length} ligne(s) avec erreur seront ignorées.` : ""} Ces noms s'afficheront sur le site.`)) return;
      for (let i = 0; i < items.length; i += 50) await bulkSave.mutateAsync({ items: items.slice(i, i + 50) });
      setEdits({}); await refresh(); toast.success(`${items.length} commerce(s) mis à jour`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Import impossible"); await refresh(); }
    finally { setImporting(false); }
  };
  const reset = trpc.names.reset.useMutation({ onSuccess: async (_r, input) => { setEdits(({ [input.id]: _removed, ...rest }) => rest); await refresh(); toast.success("Nom d'origine rétabli"); }, onError: e => { toast.error(e.message); } });

  const rows = list.data ?? [];
  const value = (r: Row): Names => edits[r.id] ?? { fr: r.fr, ar: r.ar, en: r.en };
  const matches: Record<Filter, (r: Row) => boolean> = { todo: r => !r.validated, note: r => Boolean(r.note), done: r => r.validated, all: () => true };
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(r => matches[filter](r) && (!term || [r.original, r.fr, r.ar, r.en, r.subcategory ?? "", r.category].some(v => v.toLowerCase().includes(term))));
  }, [rows, q, filter]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const current = Math.min(page, pages);
  const visible = shown.slice((current - 1) * PAGE, current * PAGE);
  const bulk = visible.filter(r => (!r.validated || edits[r.id]) && complete(value(r)));
  const toItem = (r: Row) => { const v = value(r); return { id: r.id, fr: v.fr.trim(), ar: v.ar.trim(), en: v.en.trim() }; };

  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title="Noms des commerces" intro="Corrigez chaque nom en français, arabe et anglais. Le site affiche un nom seulement après validation." back={{ href: "/admin", label: "Administration" }} />
          {!auth.user ? <LoginPrompt locale={locale} /> : !isAdmin ? <Empty text="Accès réservé au super administrateur." /> : list.error ? <p role="alert" className="mt-8 rounded-xl border border-rose-200 bg-rose-50 p-4 font-bold text-rose-800">{list.error.message}</p> : !list.data ? <div role="status" aria-label="Chargement" className="mt-8 h-64 animate-pulse rounded-2xl bg-slate-200" /> : (
            <div dir="ltr">
              <div className="mt-8 flex flex-wrap items-center gap-2">
                {FILTERS.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} className={filter === key ? `${btnPrimary} !h-10` : btnGhost} onClick={() => { setFilter(key); setPage(1); }}>{label} ({rows.filter(matches[key]).length})</button>)}
                <span className="flex-1" />
                <button type="button" className={btnGhost} onClick={() => exportCsv(rows)}><Download size={16} />Exporter pour Excel</button>
                <label className={`${btnGhost} cursor-pointer focus-within:outline focus-within:outline-2 ${importing ? "opacity-60" : ""}`}><Upload size={16} />{importing ? "Import en cours…" : "Importer Excel"}<input type="file" accept=".xlsx" className="sr-only" disabled={importing} onChange={e => void importExcel(e)} /></label>
              </div>
              {importErrors.length > 0 && <div role="alert" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"><strong>{importErrors.length} ligne(s) non importée(s) :</strong><ul className="mt-1 list-disc ps-5">{importErrors.slice(0, 20).map(e => <li key={e}>{e}</li>)}</ul></div>}
              <input type="search" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Rechercher un nom ou une catégorie" aria-label="Rechercher" className={`${inputCls} mt-3`} />
              <section className="mt-5 grid gap-3">
                {visible.map(r => {
                  const v = value(r); const changed = Boolean(edits[r.id]);
                  return (
                    <form key={r.id} className={card} onSubmit={e => { e.preventDefault(); save.mutate({ items: [toItem(r)] }); }}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"><span className="text-slate-500">N° {r.id}</span><strong>Nom actuel : <bdi>{r.original}</bdi></strong><span className="text-slate-600">{r.subcategory ?? r.category}</span><a href={`/commerces/${r.slug}`} target="_blank" rel="noreferrer" aria-label={`Voir la fiche ${r.original}`} className="text-[#0e5e6f]"><ExternalLink size={15} /></a><span className={`ms-auto rounded-full px-3 py-1 text-xs font-bold ${r.validated ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{changed ? "Modifié, non enregistré" : r.validated ? "Validé" : "À valider"}</span></div>
                      {r.note && <p className="mt-2 text-sm font-semibold text-amber-800">⚠ {r.note}</p>}
                      <div className="mt-3 grid gap-3 lg:grid-cols-3">{FIELDS.map(f => <label key={f.key} className="grid gap-1 text-sm font-bold">{f.label}<input required maxLength={255} dir={f.dir} lang={f.key} value={v[f.key]} onChange={e => setEdits(all => ({ ...all, [r.id]: { ...v, [f.key]: e.target.value } }))} className={inputCls} /></label>)}</div>
                      <div className="mt-3 flex flex-wrap gap-2"><button className={`${btnPrimary} !h-10`} disabled={save.isPending || !complete(v) || (r.validated && !changed)}><Check size={16} />{r.validated ? "Enregistrer" : "Valider"}</button>{r.validated && <button type="button" className={btnGhost} disabled={reset.isPending} onClick={() => { if (confirm(`Afficher de nouveau « ${r.original} » dans les trois langues ?`)) reset.mutate({ id: r.id }); }}><RotateCcw size={16} />Nom d'origine</button>}</div>
                    </form>
                  );
                })}
              </section>
              {!shown.length && <Empty text={filter === "todo" && !q ? "Tous les noms sont validés." : "Aucun commerce trouvé."} />}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {pages > 1 && <><button type="button" className={btnGhost} aria-label="Page précédente" disabled={current <= 1} onClick={() => setPage(current - 1)}>←</button><span className="text-sm font-bold">{current} / {pages}</span><button type="button" className={btnGhost} aria-label="Page suivante" disabled={current >= pages} onClick={() => setPage(current + 1)}>→</button></>}
                {bulk.length > 1 && <button type="button" className={btnPrimary} disabled={save.isPending} onClick={() => { if (confirm(`Valider les ${bulk.length} noms de cette page ? Ils s'afficheront sur le site.`)) save.mutate({ items: bulk.map(toItem) }); }}>Valider les {bulk.length} noms de cette page</button>}
              </div>
            </div>
          )}
        </>
      )}
    </Shell>
  );
}
