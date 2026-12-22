import { ReactNode, useState } from "react";
import { Check, ExternalLink, Search, X } from "lucide-react";
import { toast } from "sonner";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { Skeleton } from "../listing";
import { RESERVATION, ReservationPill } from "../pages/Shop";
import { PROJECT_CATEGORIES } from "../pages/Projects";
import { AdminShell } from "./AdminShell";

/* Administration : actualités proposées, projets et réservations. */

const onError = (e: { message: string }) => { toast.error(e.message); };
const askReason = (locale: Locale, text: T3 = ["Motif (envoyé à l'auteur) :", "السبب (يُرسل إلى صاحبه):", "Reason (sent to the author):"]) => prompt(tr(text, locale))?.trim();
const ALL: T3 = ["Tous", "الكل", "All"]; const PENDING: T3 = ["En attente", "في الانتظار", "Pending"]; const REJECTED: T3 = ["Refusés", "مرفوضة", "Rejected"];

export function Tabs<K extends string>({ value, options, onChange, locale }: { value: K; options: [K, T3][]; onChange: (k: K) => void; locale: Locale }) {
  return <div role="group" aria-label={tr(["État", "الحالة", "Status"], locale)} className="mb-5 flex flex-wrap gap-2">{options.map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`h-9 rounded-full border px-4 text-[14px] font-semibold ${value === k ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white hover:border-[var(--nd-brand)]"}`}>{tr(l, locale)}</button>)}</div>;
}
const Ok = ({ children, ...p }: { children: ReactNode; onClick: () => void; disabled: boolean }) => <button type="button" className="nd-btn nd-btn--m !h-9" {...p}><Check size={16} aria-hidden />{children}</button>;
const No = ({ children, ...p }: { children: ReactNode; onClick: () => void; disabled: boolean }) => <button type="button" className="nd-btn nd-btn--m nd-btn--outline !h-9 !border-[var(--nd-danger)] !text-[var(--nd-danger)]" {...p}><X size={16} aria-hidden />{children}</button>;
export function Results({ loading, error, empty, locale, children }: { loading: boolean; error: boolean; empty: boolean; locale: Locale; children: ReactNode }) {
  if (loading) return <Skeleton h="h-40" />;
  if (error || empty) return <p role={error ? "alert" : undefined} className="nd-card p-8 text-center text-[var(--nd-muted)]">{error ? tr(["La liste n'a pas pu être chargée.", "تعذّر تحميل القائمة.", "The list could not be loaded."], locale) : tr(["Rien ici pour le moment.", "لا شيء هنا حاليًا.", "Nothing here right now."], locale)}</p>;
  return <>{children}</>;
}

/* -------------------------------- Actualités -------------------------------- */
export function NdAdminNews() {
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "all">("pending"); const utils = trpc.useUtils();
  const q = trpc.catalog.newsSubmissions.useQuery({ status: status === "all" ? undefined : status });
  const act = trpc.catalog.moderateNews.useMutation({ onSettled: () => { void utils.catalog.newsSubmissions.invalidate(); void utils.catalog.news.invalidate(); }, onError });
  return (
    <AdminShell title={["Actualités", "الأخبار", "News"]} intro={["Les actus proposées par les visiteurs, à vérifier avant publication.", "الأخبار المقترحة من الزوّار، للتحقق قبل النشر.", "Stories suggested by visitors, to check before publishing."]}>
      {locale => <>
        <Tabs value={status} onChange={setStatus} locale={locale} options={[["pending", PENDING], ["approved", ["Publiées", "منشورة", "Published"]], ["rejected", REJECTED], ["all", ALL]]} />
        <Results loading={q.isLoading} error={q.isError} empty={!q.data?.length} locale={locale}><div className="flex flex-col gap-4">{q.data?.map(n => <article key={n.id} className="nd-card flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><p className="text-[12.5px] font-bold text-[var(--nd-promo)]">{n.network} · <bdi>{n.sourceName}</bdi></p><h2 className="text-[17px] font-bold" dir="auto">{n.title}</h2><p className="text-[12.5px] text-[var(--nd-muted)]">{formatDate(n.createdAt, locale)} · {tr(["Proposée par", "اقترحها", "Suggested by"], locale)} <bdi>{[n.submitterName, n.submitterContact].filter(Boolean).join(" · ") || tr(["anonyme", "مجهول", "anonymous"], locale)}</bdi></p></div>
            {n.status === "pending" && <div className="flex gap-2"><Ok disabled={act.isPending} onClick={() => act.mutate({ id: n.id, action: "approved" })}>{tr(["Publier", "نشر", "Publish"], locale)}</Ok><No disabled={act.isPending} onClick={() => { const reason = askReason(locale, ["Motif du refus :", "سبب الرفض:", "Reason for refusal:"]); if (reason) act.mutate({ id: n.id, action: "rejected", rejectionReason: reason }); }}>{tr(["Refuser", "رفض", "Reject"], locale)}</No></div>}</div>
          <p className="whitespace-pre-line rounded-[10px] bg-[var(--nd-bg)] p-3 text-[14px]" dir="auto">{n.summary}</p>
          <a href={n.sourceUrl} target="_blank" rel="noreferrer" className="nd-link inline-flex items-center gap-1 self-start text-[14px]">{tr(["Vérifier la source", "تحقّق من المصدر", "Check the source"], locale)}<ExternalLink size={14} aria-hidden /></a>
          {n.rejectionReason && <p className="text-[13.5px] text-[var(--nd-danger)]">{tr(["Motif :", "السبب:", "Reason:"], locale)} <bdi>{n.rejectionReason}</bdi></p>}
        </article>)}</div></Results>
      </>}
    </AdminShell>
  );
}

/* --------------------------------- Projets --------------------------------- */
export function NdAdminProjects() {
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "removed" | "all">("pending"); const utils = trpc.useUtils();
  const q = trpc.projects.adminList.useQuery({ status: status === "all" ? undefined : status });
  const act = trpc.projects.moderate.useMutation({ onSettled: () => { void utils.projects.invalidate(); }, onError });
  return (
    <AdminShell title={["Projets", "المشاريع", "Projects"]} intro={["Les projets locaux, à vérifier avant publication.", "المشاريع المحلية، للمراجعة قبل النشر.", "Local projects, to review before publishing."]}>
      {locale => { const refuse = (id: number, action: "rejected" | "removed") => { const reason = askReason(locale); if (reason) act.mutate({ id, action, reason }); }; return <>
        <Tabs value={status} onChange={setStatus} locale={locale} options={[["pending", PENDING], ["approved", ["Publiés", "منشورة", "Published"]], ["rejected", REJECTED], ["removed", ["Retirés", "مسحوبة", "Removed"]], ["all", ALL]]} />
        <Results loading={q.isLoading} error={q.isError} empty={!q.data?.length} locale={locale}><div className="flex flex-col gap-4">{q.data?.map(({ project: p, ownerName }) => <article key={p.id} className="nd-card flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><p className="text-[12.5px] font-bold text-[var(--nd-promo)]">{PROJECT_CATEGORIES[p.category] ? tr(PROJECT_CATEGORIES[p.category], locale) : p.category}</p><h2 className="text-[17px] font-bold" dir="auto">{p.title}</h2><p className="text-[12.5px] text-[var(--nd-muted)]"><bdi>{ownerName || "—"}</bdi> · <bdi>{p.location}</bdi> · {formatDate(p.createdAt, locale)}</p></div>
            <div className="flex gap-2">{p.moderationStatus !== "approved" && <Ok disabled={act.isPending} onClick={() => act.mutate({ id: p.id, action: "approved" })}>{tr(["Publier", "نشر", "Publish"], locale)}</Ok>}{p.moderationStatus === "pending" && <No disabled={act.isPending} onClick={() => refuse(p.id, "rejected")}>{tr(["Refuser", "رفض", "Reject"], locale)}</No>}{p.moderationStatus === "approved" && <No disabled={act.isPending} onClick={() => refuse(p.id, "removed")}>{tr(["Retirer du site", "سحب من الموقع", "Take down"], locale)}</No>}</div></div>
          <p className="text-[14px] font-semibold" dir="auto">{p.shortDescription}</p><details className="text-[14px]"><summary className="nd-link cursor-pointer">{tr(["Lire la description complète", "قراءة الوصف الكامل", "Read full description"], locale)}</summary><p className="mt-2 whitespace-pre-line rounded-[10px] bg-[var(--nd-bg)] p-3" dir="auto">{p.description}</p></details>
          {p.rejectionReason && <p className="text-[13.5px] text-[var(--nd-danger)]">{tr(["Motif :", "السبب:", "Reason:"], locale)} <bdi>{p.rejectionReason}</bdi></p>}
        </article>)}</div></Results>
      </>; }}
    </AdminShell>
  );
}

/* ------------------------------- Réservations ------------------------------- */
type RStatus = "pending" | "confirmed" | "rejected" | "cancelled";
export function NdAdminReservations() {
  const [status, setStatus] = useState<RStatus | "all">("pending"); const [q, setQ] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [businessId, setBusinessId] = useState<number>(); const [page, setPage] = useState(1); const [selected, setSelected] = useState<number>(); const utils = trpc.useUtils();
  const list = trpc.reservations.adminList.useQuery({ status: status === "all" ? undefined : status, q: q || undefined, from: from || undefined, to: to || undefined, businessId, page, pageSize: 20 });
  // Le serveur limite à 50 commerces par page : on charge toutes les pages pour le filtre.
  const first = trpc.catalog.businesses.useQuery({ page: 1, pageSize: 50 }, { staleTime: 600_000 });
  const rest = trpc.useQueries(t => Array.from({ length: Math.max(0, Math.ceil((first.data?.total ?? 0) / 50) - 1) }, (_, i) => t.catalog.businesses({ page: i + 2, pageSize: 50 }, { staleTime: 600_000 })));
  const businesses = [first.data, ...rest.map(r => r.data)].flatMap(d => (d?.items ?? []) as { id: number; name: string }[]).sort((a, b) => a.name.localeCompare(b.name));
  const detail = trpc.reservations.adminDetail.useQuery({ id: selected ?? 0 }, { enabled: Boolean(selected) });
  const act = trpc.reservations.moderate.useMutation({ onSettled: () => { void utils.reservations.invalidate(); }, onError });
  const items = list.data?.items ?? []; const filter = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  return (
    <AdminShell title={["Réservations", "الحجوزات", "Reservations"]} intro={["Les demandes de table envoyées par les visiteurs.", "طلبات حجز الطاولات من الزوّار.", "Table requests sent by visitors."]}>
      {locale => { const refuse = (id: number, action: "rejected" | "cancelled") => { const reason = askReason(locale); if (reason) act.mutate({ id, action, reason }); }; const d = detail.data; return <>
        <Tabs value={status} onChange={filter(setStatus)} locale={locale} options={[...(Object.keys(RESERVATION) as RStatus[]).map(k => [k, RESERVATION[k][0]] as [RStatus, T3]), ["all", ALL]]} />
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Nom ou référence", "الاسم أو المرجع", "Name or reference"], locale)}</span><span className="flex items-center gap-2 rounded-[10px] border-[1.5px] border-[var(--nd-field)] bg-white px-3"><Search size={16} aria-hidden /><input value={q} onChange={e => filter(setQ)(e.target.value)} className="h-10 min-w-0 flex-1 bg-transparent outline-none" /></span></label>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Commerce", "المحل", "Business"], locale)}</span><select value={businessId ?? ""} onChange={e => filter(setBusinessId)(Number(e.target.value) || undefined)} className="nd-input !h-[43px]"><option value="">{tr(ALL, locale)}</option>{businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Du", "من", "From"], locale)}</span><input type="date" value={from} onChange={e => filter(setFrom)(e.target.value)} className="nd-input !h-[43px]" /></label>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Au", "إلى", "To"], locale)}</span><input type="date" value={to} onChange={e => filter(setTo)(e.target.value)} className="nd-input !h-[43px]" /></label>
        </div>
        <Results loading={list.isLoading} error={list.isError} empty={!items.length && page === 1} locale={locale}><div className="flex flex-col gap-3">{items.map(r => <article key={r.id} className="nd-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="font-bold"><bdi>{r.customerName}</bdi> · <a href={`tel:${r.customerPhone}`} dir="ltr" className="nd-link">{r.customerPhone}</a></h2><p className="text-[14px]"><bdi>{r.businessName}</bdi> · {formatDate(r.reservationDate, locale)} · <span dir="ltr">{r.reservationTime}</span> · {tr([`${r.numberOfPeople} pers.`, `${r.numberOfPeople} أشخاص`, `${r.numberOfPeople} guests`], locale)}</p><p dir="ltr" className="text-[12.5px] text-[var(--nd-muted)] rtl:text-end">{r.reservationReference}</p></div><ReservationPill status={r.status} locale={locale} /></div>
          <div className="mt-3 flex flex-wrap items-center gap-2">{r.status === "pending" && <><Ok disabled={act.isPending} onClick={() => act.mutate({ id: r.id, action: "approved" })}>{tr(["Confirmer", "تأكيد", "Confirm"], locale)}</Ok><No disabled={act.isPending} onClick={() => refuse(r.id, "rejected")}>{tr(["Refuser", "رفض", "Reject"], locale)}</No></>}{r.status === "confirmed" && <No disabled={act.isPending} onClick={() => refuse(r.id, "cancelled")}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</No>}<button type="button" aria-expanded={selected === r.id} onClick={() => setSelected(selected === r.id ? undefined : r.id)} className="nd-link text-[14px]">{tr(["Détails", "التفاصيل", "Details"], locale)}</button></div>
          {selected === r.id && (d && d.id === r.id ? <div className="mt-3 rounded-[10px] bg-[var(--nd-bg)] p-3 text-[14px]"><p dir="auto">{d.customerNotes || tr(["Aucune note du client.", "لا توجد ملاحظات من الحريف.", "No customer note."], locale)}</p>{d.actions.length > 0 && <ul className="mt-2 text-[13px] text-[var(--nd-muted)]">{d.actions.map((a, i) => <li key={i}>{a.action} · {formatDate(a.createdAt, locale)}</li>)}</ul>}</div> : <Skeleton h="h-16" />)}
        </article>)}</div></Results>
        {(page > 1 || items.length === 20) && <div className="mt-5 flex items-center justify-center gap-3"><button type="button" className="nd-btn nd-btn--m nd-btn--outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>{tr(["Précédent", "السابق", "Previous"], locale)}</button><span className="font-bold">{page}</span><button type="button" className="nd-btn nd-btn--m nd-btn--outline" disabled={items.length < 20} onClick={() => setPage(p => p + 1)}>{tr(["Suivant", "التالي", "Next"], locale)}</button></div>}
      </>; }}
    </AdminShell>
  );
}
