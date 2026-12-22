import { useState } from "react";
import { Check, MapPin, MessageSquare, Search, X } from "lucide-react";
import { toast } from "sonner";
import { ORDER_STATUSES, nextStatuses, type OrderStatus } from "@shared/orders";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { Pagination, whatsappLink } from "../listing";
import { ORDER, OrderPill, money } from "../pages/Shop";
import { Results, Tabs } from "./AdminContent";
import { AdminShell } from "./AdminShell";

/* Administration : commandes payées à la livraison. */

const STEP: Record<OrderStatus, T3> = { pending: ["", "", ""], confirmed: ["Confirmer", "تأكيد", "Confirm"], processing: ["Préparer", "بدء التحضير", "Start preparing"], shipped: ["Partie en livraison", "خرجت للتوصيل", "Out for delivery"], delivered: ["Livrée", "تم التسليم", "Delivered"], cancelled: ["Annuler", "إلغاء", "Cancel"] };

export function NdAdminOrders() {
  const auth = useAuth(); const isAdmin = auth.user?.role === "admin"; const utils = trpc.useUtils();
  const [status, setStatus] = useState<OrderStatus | "all">("pending"); const [q, setQ] = useState(""); const [page, setPage] = useState(1);
  const list = trpc.commerce.adminOrders.useQuery({ status: status === "all" ? undefined : status, q: q.trim() || undefined, page, pageSize: 20 }, { enabled: isAdmin, refetchInterval: 60_000 });
  const act = trpc.commerce.updateOrderStatus.useMutation({ onSettled: () => { void utils.commerce.adminOrders.invalidate(); void utils.admin.overview.invalidate(); }, onError: e => { toast.error(e.message); } });
  const items = list.data?.items ?? [];
  return (
    <AdminShell title={["Commandes", "طلبات الشراء", "Orders"]} intro={["Commandes payées à la livraison. Le client est prévenu à chaque étape ; une annulation remet les articles en stock.", "طلبات تُدفع عند التسليم. يُعلم الحريف في كل مرحلة، والإلغاء يعيد المنتجات إلى المخزون.", "Orders paid on delivery. The customer is told at each step; cancelling puts items back in stock."]}>
      {locale => !isAdmin ? <p className="nd-card p-8 text-center">{tr(["Réservé au super administrateur.", "مخصّص للمدير العام.", "Super admin only."], locale)}</p> : <>
        <Tabs value={status} onChange={s => { setStatus(s); setPage(1); }} locale={locale} options={[...ORDER_STATUSES.map(s => [s, ORDER[s][0]] as [OrderStatus, T3]), ["all", ["Toutes", "الكل", "All"]]]} />
        <label className="mb-5 flex h-11 max-w-md items-center gap-2 rounded-[10px] border-[1.5px] border-[var(--nd-field)] bg-white px-3 focus-within:border-[var(--nd-brand)]"><Search size={16} aria-hidden /><input type="search" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} aria-label={tr(["Rechercher une commande", "ابحث عن طلب", "Search an order"], locale)} placeholder={tr(["Nom, téléphone ou référence", "الاسم أو الهاتف أو المرجع", "Name, phone or reference"], locale)} className="min-w-0 flex-1 bg-transparent outline-none" /></label>
        <Results loading={list.isLoading} error={list.isError} empty={!items.length} locale={locale}><div className="flex flex-col gap-4">{items.map(o => { const wa = whatsappLink(o.phone); return (
          <article key={o.id} className="nd-card flex flex-col gap-3 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-[17px] font-bold"><bdi>{o.customerName}</bdi> · <a href={`tel:${o.phone.replace(/\s+/g, "")}`} dir="ltr" className="nd-link">{o.phone}</a></h2><p className="text-[12.5px] text-[var(--nd-muted)]"><span dir="ltr">{o.reference}</span> · {formatDate(o.createdAt, locale)}</p></div><OrderPill status={o.status} locale={locale} /></div>
            <p className="flex items-start gap-2 text-[14px]"><MapPin size={16} className="mt-0.5 shrink-0 text-[var(--nd-brand)]" aria-hidden /><bdi className="whitespace-pre-line">{o.deliveryAddress}</bdi></p>
            {o.deliveryInstructions && <p className="flex items-start gap-2 text-[14px] text-[var(--nd-ink-2)]"><MessageSquare size={16} className="mt-0.5 shrink-0" aria-hidden /><bdi>{o.deliveryInstructions}</bdi></p>}
            <ul className="divide-y divide-[var(--nd-line-soft)] rounded-[10px] bg-[var(--nd-bg)] px-3 text-[14px]">{o.lines.map(l => <li key={l.id} className="flex justify-between gap-3 py-2"><span><bdi className="font-semibold">{l.productName}</bdi> <span dir="ltr">× {l.quantity}</span>{l.store && <span className="block text-[12.5px] text-[var(--nd-muted)]"><bdi>{l.store}</bdi></span>}</span><bdi>{money(l.lineTotal, locale)}</bdi></li>)}<li className="flex justify-between gap-3 py-2 font-bold"><span>{tr(["À encaisser", "المبلغ المطلوب", "To collect"], locale)}</span><bdi className="text-[var(--nd-brand)]">{money(o.total, locale)}</bdi></li></ul>
            <div className="flex flex-wrap gap-2">
              {nextStatuses(o.status).map(s => s === "cancelled"
                ? <button key={s} type="button" disabled={act.isPending} onClick={() => { const reason = prompt(tr(["Motif de l'annulation (envoyé au client) :", "سبب الإلغاء (يُرسل إلى الحريف):", "Reason for cancelling (sent to the customer):"], locale))?.trim(); if (reason) act.mutate({ reference: o.reference, status: s, reason }); }} className="nd-btn nd-btn--m nd-btn--outline !h-9 !border-[var(--nd-danger)] !text-[var(--nd-danger)]"><X size={16} aria-hidden />{tr(STEP[s], locale)}</button>
                : <button key={s} type="button" disabled={act.isPending} onClick={() => act.mutate({ reference: o.reference, status: s })} className="nd-btn nd-btn--m !h-9"><Check size={16} aria-hidden />{tr(STEP[s], locale)}</button>)}
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--soft !h-9">{tr(["WhatsApp", "واتساب", "WhatsApp"], locale)}</a>}
            </div>
          </article>); })}</div></Results>
        <Pagination page={page} pages={Math.max(1, Math.ceil((list.data?.total ?? 0) / 20))} onPage={setPage} locale={locale} />
      </>}
    </AdminShell>
  );
}
