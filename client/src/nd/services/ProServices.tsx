import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { NdShell } from "@/nd/Layout";

/* Gestion des services et des tables (propriétaire, éditeur ou administrateur). */
type Table = { id?: number; label: string; zone: string; seats: number };
const KEYS = ["reservation", "delivery", "dineIn", "takeaway"] as const;
const LABELS = { reservation: ["Réservation", "الحجز", "Reservation"], delivery: ["Livraison", "التوصيل", "Delivery"], dineIn: ["Sur place", "في المكان", "Dine-in"], takeaway: ["À emporter", "للأخذ", "Takeaway"] } as const;
const input = "h-10 min-w-0 rounded-lg border border-[var(--nd-line)] px-3 text-[14px]";

export default function ProServices() {
  const { user } = useAuth(); const utils = trpc.useUtils();
  const mine = trpc.pro.mine.useQuery(undefined, { enabled: Boolean(user) });
  const [businessId, setBusinessId] = useState(() => Number(new URLSearchParams(window.location.search).get("business")) || 0);
  const list = (mine.data?.items ?? []).map(i => i.business);
  useEffect(() => { if (!businessId && list.length) setBusinessId(list[0].id); }, [businessId, list]);
  const data = trpc.tables.manage.useQuery({ businessId }, { enabled: businessId > 0, retry: false, refetchOnWindowFocus: false });
  const [on, setOn] = useState({ reservation: false, delivery: false, dineIn: false, takeaway: false });
  const [tables, setTables] = useState<Table[]>([]); const [slots, setSlots] = useState(""); const [pickup, setPickup] = useState("");
  useEffect(() => { if (!data.data) return; const c = data.data.config; setOn({ reservation: !!c.reservation, delivery: !!c.delivery, dineIn: !!c.dineIn, takeaway: !!c.takeaway }); setSlots(c.slots); setPickup(c.pickupSlots); setTables(data.data.tables.map(t => ({ id: t.id, label: t.label, zone: t.zone, seats: t.seats }))); }, [data.data]);
  const save = trpc.tables.save.useMutation({ onSuccess: () => { toast.success("✓"); void data.refetch(); void utils.tables.page.invalidate(); void utils.tables.restaurants.invalidate(); }, onError: e => toast.error(e.message) });
  const cancel = trpc.tables.cancel.useMutation({ onSuccess: () => data.refetch() });
  const change = (i: number, patch: Partial<Table>) => setTables(tables.map((t, n) => (n === i ? { ...t, ...patch } : t)));

  return (
    <NdShell>
      {({ locale }) => (
        <div className="nd-container grid max-w-3xl gap-5 py-10">
          <h1 className="text-[28px] font-extrabold">{tr(["Mes services", "خدماتي", "My services"], locale)}</h1>
          {list.length > 1 && <select className={input} value={businessId} onChange={e => setBusinessId(Number(e.target.value))}>{list.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>}
          {!data.data ? <p>{data.error?.message ?? (user ? tr(["Aucun établissement rattaché à ce compte.", "لا يوجد محل مرتبط بهذا الحساب.", "No business linked to this account."], locale) : tr(["Connectez-vous pour gérer vos services.", "سجّل الدخول لإدارة خدماتك.", "Sign in to manage services."], locale))}</p> : <>
            <section className="nd-card grid gap-3 p-5 sm:grid-cols-2">{KEYS.map(k => <label key={k} className="flex items-center justify-between rounded-xl border border-[var(--nd-line)] p-4 font-bold">{tr(LABELS[k] as unknown as T3, locale)}<input type="checkbox" className="size-5 accent-[#0e5e6f]" checked={on[k]} onChange={e => setOn({ ...on, [k]: e.target.checked })} /></label>)}</section>
            <section className="nd-card grid gap-3 p-5">
              <h2 className="text-[18px] font-bold">{tr(["Tables et espaces", "الطاولات والفضاءات", "Tables and spaces"], locale)}</h2>
              {tables.map((t, i) => <div key={t.id ?? `n${i}`} className="grid grid-cols-[1fr_1fr_80px_auto] gap-2"><input aria-label="Nom" className={input} value={t.label} onChange={e => change(i, { label: e.target.value })} /><input aria-label="Zone" className={input} value={t.zone} onChange={e => change(i, { zone: e.target.value })} /><input aria-label="Places" type="number" min={1} max={30} className={input} value={t.seats} onChange={e => change(i, { seats: Number(e.target.value) })} /><button type="button" aria-label={tr(["Retirer", "حذف", "Remove"], locale)} onClick={() => setTables(tables.filter((_, n) => n !== i))}>✕</button></div>)}
              <button type="button" className="nd-link w-fit" onClick={() => setTables([...tables, { label: `T${tables.length + 1}`, zone: tables.at(-1)?.zone ?? tr(["Salle", "القاعة", "Room"], locale), seats: 4 }])}>+ {tr(["Ajouter une table", "أضف طاولة", "Add a table"], locale)}</button>
              <label className="text-[13px] font-bold">{tr(["Heures réservables (séparées par des virgules)", "أوقات الحجز (مفصولة بفواصل)", "Bookable times (comma separated)"], locale)}<input className={`${input} mt-1 w-full`} dir="ltr" value={slots} onChange={e => setSlots(e.target.value)} /></label>
              <label className="text-[13px] font-bold">{tr(["Heures de retrait à emporter (ASAP = dès que possible)", "أوقات استلام الطلبات (ASAP = في أقرب وقت)", "Takeaway pickup times (ASAP = as soon as possible)"], locale)}<input className={`${input} mt-1 w-full`} dir="ltr" value={pickup} onChange={e => setPickup(e.target.value)} /></label>
            </section>
            <button type="button" disabled={save.isPending} className="nd-btn nd-btn--neon nd-btn--m w-fit" onClick={() => save.mutate({ businessId, ...on, slots: slots.split(",").map(s => s.trim()).filter(Boolean), pickupSlots: pickup.split(",").map(s => s.trim()).filter(Boolean), tables })}>{tr(["Enregistrer", "حفظ", "Save"], locale)}</button>
            <section className="nd-card p-5"><h2 className="mb-3 text-[18px] font-bold">{tr(["Réservations à venir", "الحجوزات القادمة", "Upcoming bookings"], locale)}</h2>
              {!data.data.bookings.length ? <p className="text-[14px] text-[#64748b]">{tr(["Aucune réservation.", "لا توجد حجوزات.", "No bookings."], locale)}</p> : data.data.bookings.map(r => <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nd-line)] py-3 text-[14px]"><span><bdi dir="ltr" className="font-bold">{r.date} {r.time}</bdi> · <bdi>{r.name}</bdi> · <bdi dir="ltr">{r.phone}</bdi> · {r.people} · {data.data.tables.find(t => t.id === r.tableId)?.label}</span>{r.status === "confirmed" ? <button type="button" className="text-red-600" onClick={() => { if (confirm(tr(["Annuler cette réservation ?", "إلغاء هذا الحجز؟", "Cancel this booking?"], locale))) cancel.mutate({ businessId, bookingId: r.id }); }}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button> : <span className="text-[#64748b]">{tr(["Annulée", "ملغى", "Cancelled"], locale)}</span>}</div>)}
            </section>
          </>}
        </div>
      )}
    </NdShell>
  );
}
