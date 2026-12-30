import { useEffect, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { DELIVERY_STATUSES, type DeliveryStatus } from "@shared/delivery";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Empty, formatDate } from "@/pages/directory/shared";
import { Tabs } from "../admin/AdminContent";
import { AdminShell } from "../admin/AdminShell";
import { Skeleton } from "../listing";
import { TileMap } from "../TileMap";
import { Badge, KINDS, ORDER_STATUS, PART_STATUS, VEHICLE, clock, dt, orderTone, partTone } from "./lib";

/* Administration de la livraison : commandes en direct, livreurs et établissements. */

type View = "orders" | "couriers" | "stores" | "services";
const STATE: Record<string, [T3, "ok" | "wait" | "bad"]> = { approved: [["Validé", "مقبول", "Approved"], "ok"], pending: [["À valider", "للمراجعة", "To review"], "wait"], suspended: [["Suspendu", "موقوف", "Suspended"], "bad"] };

export function AdminDelivery() {
  const isAdmin = useAuth().user?.role === "admin"; const utils = trpc.useUtils(); const [view, setView] = useState<View>("orders"); const [status, setStatus] = useState<DeliveryStatus | "all">("all");
  const board = trpc.delivery.admin.board.useQuery({ status: status === "all" ? undefined : status }, { enabled: isAdmin, refetchInterval: 15_000 });
  const serviceBusinesses = trpc.tables.restaurants.useQuery(undefined, { enabled: isAdmin });
  const act = { onSettled: () => void utils.delivery.admin.board.invalidate(), onError: (e: { message: string }) => { toast.error(e.message); } };
  const setCourier = trpc.delivery.admin.setCourier.useMutation(act); const setStore = trpc.delivery.admin.setStore.useMutation(act); const assign = trpc.delivery.admin.assign.useMutation(act); const cancel = trpc.delivery.admin.cancel.useMutation(act);
  const review = (s: string, change: (v: "approved" | "suspended") => void, busy: boolean, locale: Locale) => <span className="flex gap-2">{s !== "approved" && <button type="button" disabled={busy} onClick={() => change("approved")} className="nd-btn nd-btn--m !h-9">{tr(["Valider", "قبول", "Approve"], locale)}</button>}{s !== "suspended" && <button type="button" disabled={busy} onClick={() => change("suspended")} className="nd-btn nd-btn--m nd-btn--outline !h-9 !border-[var(--nd-danger)] !text-[var(--nd-danger)]">{tr(["Suspendre", "إيقاف", "Suspend"], locale)}</button>}</span>;
  return (
    <AdminShell title={["Restaurants & Cafés", "المطاعم والمقاهي", "Restaurants & Cafés"]} intro={["Gérez les services de chaque restaurant, les commandes, les livreurs et les établissements.", "إدارة خدمات كل مطعم والطلبات والموصّلين والمحلات.", "Manage each restaurant's services, orders, couriers and businesses."]}>
      {locale => { if (!isAdmin) return <p className="nd-card p-8 text-center">{tr(["Réservé au super administrateur.", "مخصّص للمدير العام.", "Super admin only."], locale)}</p>; if (board.isLoading) return <Skeleton />; const d = board.data; if (!d) return <Empty text={tr(["Données indisponibles.", "البيانات غير متاحة.", "Data unavailable."], locale)} />;
        const on = d.couriers.filter(c => c.point); const waiting = (l: { status: string }[]) => l.filter(x => x.status === "pending").length; const count = (n: number) => (n ? ` (${n})` : "");
        return <>
          <dl className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">{([[["Commandes du jour", "طلبات اليوم", "Orders today"], d.today.orders], [["En cours", "جارية", "In progress"], d.today.active], [["Livrées", "مسلّمة", "Delivered"], d.today.delivered], [["Encaissé", "المقبوض", "Collected"], dt(d.today.sales, locale)], [["dont livraison", "منها التوصيل", "of which delivery"], dt(d.today.fees, locale)]] as [T3, string | number][]).map(([l, v]) => <div key={l[0]} className="nd-card p-4"><dt className="text-[13.5px] text-[var(--nd-muted)]">{tr(l, locale)}</dt><dd className="text-[22px] font-extrabold"><bdi>{v}</bdi></dd></div>)}</dl>
          <Tabs value={view} onChange={setView} locale={locale} options={[["orders", ["Commandes", "الطلبات", "Orders"]], ["couriers", [`Livreurs${count(waiting(d.couriers))}`, `الموصّلون${count(waiting(d.couriers))}`, `Couriers${count(waiting(d.couriers))}`]], ["stores", [`Établissements${count(waiting(d.stores))}`, `المحلات${count(waiting(d.stores))}`, `Businesses${count(waiting(d.stores))}`]], ["services", ["Services des restaurants", "خدمات المطاعم", "Restaurant services"]]]} />
          {view === "orders" && <><label className="mb-4 flex max-w-xs flex-col gap-1.5"><span className="nd-label">{tr(["État", "الحالة", "Status"], locale)}</span><select value={status} onChange={e => setStatus(e.target.value as DeliveryStatus | "all")} className="nd-input !h-10"><option value="all">{tr(["Toutes", "الكل", "All"], locale)}</option>{DELIVERY_STATUSES.map(s => <option key={s} value={s}>{tr(ORDER_STATUS[s], locale)}</option>)}</select></label>
            {!d.orders.length ? <Empty text={tr(["Aucune commande.", "لا توجد طلبات.", "No orders."], locale)} /> : <ul className="flex flex-col gap-4">{d.orders.map(o => { const live = o.status !== "delivered" && o.status !== "cancelled"; return <li key={o.id} className="nd-card flex flex-col gap-3 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-[17px] font-bold"><bdi>{o.customerName}</bdi> · <a href={`tel:${o.phone.replace(/\s/g, "")}`} dir="ltr" className="nd-link">{o.phone}</a></h2><p className="text-[13px] text-[var(--nd-muted)]"><span dir="ltr">{o.reference}</span> · {formatDate(o.createdAt, locale)}, {clock(o.createdAt, locale)} · <bdi>{o.address}</bdi></p></div><Badge tone={orderTone(o.status)}>{tr(ORDER_STATUS[o.status], locale)}</Badge></div>
              <ul className="divide-y divide-[var(--nd-line-soft)] rounded-[10px] bg-[var(--nd-bg)] px-3 text-[14.5px]">{o.parts.map(p => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><bdi className="font-bold">{p.storeName}</bdi> : <bdi>{p.lines.map(l => `${l.quantity} × ${l.name}`).join(", ")}</bdi></span><Badge tone={partTone(p.status)}>{tr(PART_STATUS[p.status], locale)}</Badge></li>)}</ul>
              {o.cancelReason && <p className="text-[14px] text-[var(--nd-danger)]"><bdi>{o.cancelReason}</bdi></p>}
              <div className="flex flex-wrap items-center justify-between gap-3"><bdi className="text-[18px] font-extrabold">{dt(o.total, locale)}</bdi>{live ? <span className="flex flex-wrap items-center gap-2"><select aria-label={tr(["Livreur", "الموصّل", "Courier"], locale)} value={o.courier?.id ?? ""} disabled={assign.isPending} onChange={e => assign.mutate({ reference: o.reference, courierId: Number(e.target.value) })} className="nd-input !h-9 !w-auto"><option value="" disabled>{tr(["Choisir un livreur", "اختر موصّلًا", "Choose a courier"], locale)}</option>{d.couriers.filter(c => c.status === "approved").map(c => <option key={c.id} value={c.id}>{c.name}{c.online ? " ●" : ""}</option>)}</select><button type="button" disabled={cancel.isPending} onClick={() => { const reason = prompt(tr(["Motif de l'annulation (envoyé au client) :", "سبب الإلغاء (يُرسل إلى الحريف):", "Reason (sent to the customer):"], locale))?.trim(); if (reason && reason.length > 2) cancel.mutate({ reference: o.reference, reason: reason.slice(0, 200) }); }} className="nd-btn nd-btn--m nd-btn--outline !h-9 !border-[var(--nd-danger)] !text-[var(--nd-danger)]">{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button></span> : <span className="text-[14px] text-[var(--nd-muted)]">{o.courier && <bdi>{o.courier.name}</bdi>}{o.rating && ` · ${o.rating}/5`}</span>}</div></li>; })}</ul>}</>}
          {view === "couriers" && <>{on.length > 0 && <TileMap locale={locale} className="mb-5 h-72" pins={on.map(c => ({ id: c.id, ...c.point!, label: c.name }))} />}{!d.couriers.length ? <Empty text={tr(["Aucun livreur inscrit.", "لا يوجد موصّلون.", "No couriers yet."], locale)} /> : <ul className="nd-card divide-y divide-[var(--nd-line-soft)]">{d.couriers.map(c => <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><span><bdi className="font-bold">{c.name}</bdi> · <a href={`tel:${c.phone.replace(/\s/g, "")}`} dir="ltr" className="nd-link">{c.phone}</a><span className="block text-[13.5px] text-[var(--nd-muted)]">{tr(VEHICLE[c.vehicle], locale)}{c.plate && <> · <bdi>{c.plate}</bdi></>} · {c.online ? tr(["En ligne", "متصل", "Online"], locale) : tr(["Hors ligne", "غير متصل", "Offline"], locale)}</span></span><span className="flex flex-wrap items-center gap-3"><Badge tone={STATE[c.status][1]}>{tr(STATE[c.status][0], locale)}</Badge>{review(c.status, s => setCourier.mutate({ id: c.id, status: s }), setCourier.isPending, locale)}</span></li>)}</ul>}</>}
          {view === "stores" && <><Link href="/restaurants-et-cafes/etablissement" className="nd-link mb-4 inline-block">{tr(["Gérer les cartes, horaires et commandes", "إدارة القوائم والأوقات والطلبات", "Manage menus, hours and orders"], locale)}</Link>{!d.stores.length ? <Empty text={tr(["Aucun établissement.", "لا توجد محلات.", "No businesses."], locale)} /> : <ul className="nd-card divide-y divide-[var(--nd-line-soft)]">{d.stores.map(s => <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><span><bdi className="font-bold">{s.name}</bdi> <span className="text-[14px] text-[var(--nd-muted)]">· {tr(KINDS[s.kind], locale)}</span><span className="block text-[13.5px] text-[var(--nd-muted)]"><bdi>{s.address}</bdi>{s.phone && <> · <bdi dir="ltr">{s.phone}</bdi></>}</span></span><span className="flex flex-wrap items-center gap-3"><Badge tone={STATE[s.status][1]}>{tr(STATE[s.status][0], locale)}</Badge>{review(s.status, v => setStore.mutate({ id: s.id, status: v }), setStore.isPending, locale)}</span></li>)}</ul>}</>}

          {view === "services" && <section className="mt-5">
            <p className="mb-4 text-[14px] text-[var(--nd-muted)]">{tr(["Activez ou désactivez séparément les services de chaque fiche existante. Les réglages sont enregistrés par établissement.", "فعّل أو عطّل كل خدمة بشكل مستقل لكل محل موجود. يتم حفظ الإعدادات حسب المحل.", "Enable or disable each service independently for every existing business. Settings are saved per business."], locale)}</p>
            {serviceBusinesses.isLoading ? <Skeleton /> : serviceBusinesses.isError ? <Empty text={serviceBusinesses.error.message} /> : (() => {
              const items = serviceBusinesses.data ?? [];
              const linked = items.filter(b => b.id !== null);
              const unlinked = items.filter(b => b.id === null && b.storeId !== null);
              const businesses = linked.map(b => ({ id: b.id!, name: b.name }));
              return <>
                {linked.length ? <ul className="nd-card divide-y divide-[var(--nd-line-soft)]">{linked.map(b => <AdminBusinessServiceRow key={b.id} business={{ id: b.id!, name: b.name, category: b.category, storeSlug: b.storeSlug, reservation: b.reservation, delivery: b.delivery, dineIn: b.dineIn, takeaway: b.takeaway }} locale={locale} />)}</ul> : <Empty text={tr(["Aucune fiche de restaurant ou café dans l'annuaire.", "لا توجد صفحة مطعم أو مقهى في الدليل.", "No restaurant or café profile in the directory."], locale)} />}
                {unlinked.length > 0 && <div className="mt-6"><h2 className="mb-3 text-[17px] font-bold">{tr(["Établissements de livraison à relier à une fiche existante", "محلات التوصيل التي يلزم ربطها بصفحة موجودة", "Delivery stores to link to an existing business profile"], locale)}</h2><ul className="nd-card divide-y divide-[var(--nd-line-soft)]">{unlinked.map(s => <AdminUnlinkedStoreRow key={s.storeId} store={{ storeId: s.storeId!, name: s.name }} businesses={businesses} locale={locale} />)}</ul></div>}
              </>;
            })()}
          </section>}
        </>; }}
    </AdminShell>
  );
}

 
type AdminBusinessService = { id: number; name: string; category: string; storeSlug: string | null; reservation: boolean; delivery: boolean; dineIn: boolean; takeaway: boolean };

function AdminBusinessServiceRow({ business, locale }: { business: AdminBusinessService; locale: Locale }) {
  const utils = trpc.useUtils();
  const [enabled, setEnabled] = useState({ reservation: business.reservation, delivery: business.delivery, dineIn: business.dineIn, takeaway: business.takeaway });
  useEffect(() => setEnabled({ reservation: business.reservation, delivery: business.delivery, dineIn: business.dineIn, takeaway: business.takeaway }), [business]);
  const save = trpc.tables.setServices.useMutation({
    onSuccess: () => { toast.success(tr(["Services enregistrés.", "تم حفظ الخدمات.", "Services saved."], locale)); void utils.tables.restaurants.invalidate(); void utils.tables.page.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const labels: [keyof typeof enabled, T3][] = [
    ["delivery", ["Livraison", "التوصيل", "Delivery"]],
    ["takeaway", ["À emporter", "للأخذ", "Takeaway"]],
    ["reservation", ["Réservation de table", "حجز طاولة", "Table reservation"]],
    ["dineIn", ["Sur place", "الأكل في المكان", "Dine-in"]],
  ];
  return <li className="flex flex-col gap-3 p-4">
    <div><bdi className="font-bold">{business.name}</bdi><span className="ms-2 text-[13px] text-[var(--nd-muted)]">· {business.category}</span></div>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {labels.map(([key, label]) => <label key={key} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--nd-line)] px-3 py-2.5 text-[13.5px] font-semibold">
        {tr(label, locale)}
        <input type="checkbox" className="size-5 accent-[var(--nd-brand)]" checked={enabled[key]} disabled={save.isPending || (key === "delivery" && !business.storeSlug)} onChange={e => setEnabled(v => ({ ...v, [key]: e.target.checked }))} />
      </label>)}
    </div>
    {!business.storeSlug && <p className="text-[12.5px] text-[var(--nd-muted)]">{tr(["Livraison indisponible : aucune carte de livraison n'est liée à cette fiche.", "التوصيل غير متاح: لا توجد قائمة توصيل مرتبطة بهذه الصفحة.", "Delivery cannot be enabled because no delivery menu is linked to this business."], locale)}</p>}
    <button type="button" disabled={save.isPending} onClick={() => save.mutate({ businessId: business.id, ...enabled })} className="nd-btn nd-btn--m w-fit">{save.isPending ? "…" : tr(["Enregistrer les services", "حفظ الخدمات", "Save services"], locale)}</button>
    <Link href={`/pro/services?business=${business.id}`} className="nd-link text-[13px]">{tr(["Gérer les tables et les créneaux →", "إدارة الطاولات والأوقات ←", "Manage tables and time slots →"], locale)}</Link>
  </li>;
}

 
type ExistingBusinessOption = { id: number; name: string };
function AdminUnlinkedStoreRow({ store, businesses, locale }: { store: { storeId: number; name: string }; businesses: ExistingBusinessOption[]; locale: Locale }) {
  const utils = trpc.useUtils();
  const [businessId, setBusinessId] = useState("");
  const link = trpc.tables.linkDeliveryStore.useMutation({
    onSuccess: () => { toast.success(tr(["Fiche liée à l'établissement.", "تم ربط صفحة المحل.", "Business profile linked."], locale)); setBusinessId(""); void utils.tables.restaurants.invalidate(); void utils.tables.page.invalidate(); void utils.delivery.admin.board.invalidate(); void utils.delivery.stores.invalidate(); },
    onError: e => toast.error(e.message),
  });
  return <li className="flex flex-wrap items-center gap-3 p-4">
    <bdi className="min-w-40 flex-1 font-semibold">{store.name}</bdi>
    <select className="nd-input !h-10 min-w-56" value={businessId} onChange={e => setBusinessId(e.target.value)} disabled={!businesses.length || link.isPending}>
      <option value="">{tr(["Choisir une fiche existante", "اختر صفحة موجودة", "Select an existing profile"], locale)}</option>
      {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
    </select>
    <button type="button" className="nd-btn nd-btn--m" disabled={!businessId || link.isPending} onClick={() => link.mutate({ storeId: store.storeId, businessId: Number(businessId) })}>{link.isPending ? "…" : tr(["Lier", "ربط", "Link"], locale)}</button>
  </li>;
}
