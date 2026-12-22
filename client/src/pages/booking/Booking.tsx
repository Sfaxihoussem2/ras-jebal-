import { FormEvent, useEffect, useState } from "react";
import { Link } from "wouter";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, btnGhost, btnPrimary, card, formatDate, inputCls, whatsappUrl } from "../directory/shared";

const STATUS: Record<string, [string, string, string]> = {
  pending: ["En attente", "في الانتظار", "Pending"], confirmed: ["Confirmé", "مؤكد", "Confirmed"], declined: ["Refusé", "مرفوض", "Declined"],
  cancelled: ["Annulé", "ملغى", "Cancelled"], completed: ["Terminé", "منتهٍ", "Completed"], no_show: ["Absent", "غائب", "No-show"],
};
const DAYS: [string, string, string][] = [["Lundi", "الاثنين", "Monday"], ["Mardi", "الثلاثاء", "Tuesday"], ["Mercredi", "الأربعاء", "Wednesday"], ["Jeudi", "الخميس", "Thursday"], ["Vendredi", "الجمعة", "Friday"], ["Samedi", "السبت", "Saturday"], ["Dimanche", "الأحد", "Sunday"]];
const badge = (s: string) => ({ pending: "bg-amber-100 text-amber-800", confirmed: "bg-emerald-100 text-emerald-800" }[s] ?? "bg-slate-100 text-slate-600");

/* --------------------------- Espace pro : rendez-vous --------------------------- */
type Service = { id?: number; name: string; durationMin: number; priceLabel: string; active: boolean };
type Hour = { weekday: number; open: string; close: string };

export function SetupForm({ entryId, locale }: { entryId: number; locale: "ar" | "fr" | "en" }) {
  const setup = trpc.booking.setup.useQuery({ entryId });
  const utils = trpc.useUtils();
  const save = trpc.booking.saveSetup.useMutation({ onSuccess: () => { toast.success(tr(["Configuration enregistrée", "تم الحفظ", "Saved"], locale)); utils.booking.setup.invalidate(); utils.booking.config.invalidate(); }, onError: e => toast.error(e.message) });
  const addOff = trpc.booking.addDayOff.useMutation({ onSuccess: () => utils.booking.setup.invalidate(), onError: e => toast.error(e.message) });
  const removeOff = trpc.booking.removeDayOff.useMutation({ onSuccess: () => utils.booking.setup.invalidate() });
  const [services, setServices] = useState<Service[]>([]);
  const [hours, setHours] = useState<Hour[]>([]);
  const [settings, setSettings] = useState({ slotStepMin: 15, minNoticeMin: 60, maxDaysAhead: 30, capacity: 1, autoConfirm: false });
  useEffect(() => {
    if (!setup.data) return;
    setServices(setup.data.services.filter((s: any) => s.active).map((s: any) => ({ id: s.id, name: s.name, durationMin: s.durationMin, priceLabel: s.priceLabel ?? "", active: true })));
    setHours(setup.data.hours); setSettings(setup.data.settings);
  }, [setup.data]);
  const num = (value: string, fallback: number) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback; };
  const submit = (ev: FormEvent) => { ev.preventDefault(); save.mutate({ entryId, settings, services: services.filter(s => s.name.trim()).map(s => ({ ...s, name: s.name.trim(), priceLabel: s.priceLabel || undefined })), hours }); };
  return (
    <div className="grid gap-6">
    <form onSubmit={submit} className="grid gap-6">
      <section className={card}>
        <div className="flex items-center justify-between"><h2 className="text-lg font-extrabold">{tr(["Services", "الخدمات", "Services"], locale)}</h2><button type="button" className={btnGhost} onClick={() => setServices(s => [...s, { name: "", durationMin: 30, priceLabel: "", active: true }])}><Plus size={14} />{tr(["Ajouter", "إضافة", "Add"], locale)}</button></div>
        <div className="mt-3 grid gap-2">
          {services.map((s, i) => (
            <div key={s.id ?? `n${i}`} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]">
              <input aria-label="Nom" placeholder={tr(["Coupe homme", "قص شعر", "Haircut"], locale)} value={s.name} onChange={e => setServices(l => l.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} className={inputCls} required />
              <input aria-label="Durée (min)" type="number" min={5} max={480} step={5} value={s.durationMin} onChange={e => setServices(l => l.map((x, j) => j === i ? { ...x, durationMin: num(e.target.value, 30) } : x))} className={inputCls} />
              <input aria-label="Prix" placeholder="25 TND" value={s.priceLabel} onChange={e => setServices(l => l.map((x, j) => j === i ? { ...x, priceLabel: e.target.value } : x))} className={inputCls} />
              <button type="button" aria-label="Supprimer" className={btnGhost} onClick={() => setServices(l => l.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
            </div>
          ))}
          {!services.length && <p className="text-sm text-slate-500">{tr(["Ajoutez au moins un service pour ouvrir les réservations.", "أضف خدمة واحدة على الأقل لفتح الحجز.", "Add at least one service to open bookings."], locale)}</p>}
        </div>
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold">{tr(["Horaires d'ouverture", "أوقات العمل", "Opening hours"], locale)}</h2>
          <button type="button" className={btnGhost} onClick={() => setHours([0, 1, 2, 3, 4, 5].map(weekday => ({ weekday, open: "09:00", close: "19:00" })))}>{tr(["Lun–Sam 09:00–19:00", "الاثنين–السبت 09:00–19:00", "Mon–Sat 09:00–19:00"], locale)}</button></div>
        <div className="mt-3 grid gap-3">
          {DAYS.map((label, weekday) => (
            <div key={weekday} className="grid items-start gap-2 sm:grid-cols-[120px_1fr]">
              <strong className="pt-2 text-sm">{tr(label, locale)}</strong>
              <div className="flex flex-wrap items-center gap-2">
                {hours.map((h, i) => h.weekday !== weekday ? null : (
                  <span key={i} className="inline-flex items-center gap-1 rounded-lg border border-[var(--nd-line)] bg-[#f5f6f7] p-1">
                    <input type="time" aria-label="Ouverture" value={h.open} onChange={e => setHours(l => l.map((x, j) => j === i ? { ...x, open: e.target.value } : x))} className="h-9 rounded border px-2" />–
                    <input type="time" aria-label="Fermeture" value={h.close} onChange={e => setHours(l => l.map((x, j) => j === i ? { ...x, close: e.target.value } : x))} className="h-9 rounded border px-2" />
                    <button type="button" aria-label="Retirer" className="px-1 text-rose-700" onClick={() => setHours(l => l.filter((_, j) => j !== i))}>✕</button>
                  </span>
                ))}
                {!hours.some(h => h.weekday === weekday) && <span className="text-sm text-slate-400">{tr(["Fermé", "مغلق", "Closed"], locale)}</span>}
                <button type="button" className="text-sm font-bold text-[#0e5e6f]" onClick={() => setHours(l => [...l, { weekday, open: "09:00", close: "13:00" }])}>+ {tr(["plage", "فترة", "slot"], locale)}</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-extrabold">{tr(["Réglages", "الإعدادات", "Settings"], locale)}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Label text={tr(["Pas des créneaux (min)", "الفاصل بين المواعيد (د)", "Slot step (min)"], locale)}><select value={settings.slotStepMin} onChange={e => setSettings(s => ({ ...s, slotStepMin: Number(e.target.value) }))} className={inputCls}>{[10, 15, 20, 30, 45, 60].map(n => <option key={n}>{n}</option>)}</select></Label>
          <Label text={tr(["Préavis minimum (min)", "المهلة الدنيا (د)", "Minimum notice (min)"], locale)}><input type="number" min={0} value={settings.minNoticeMin} onChange={e => setSettings(s => ({ ...s, minNoticeMin: Math.max(0, Number(e.target.value) || 0) }))} className={inputCls} /></Label>
          <Label text={tr(["Réservable jusqu'à (jours)", "الحجز حتى (أيام)", "Bookable up to (days)"], locale)}><input type="number" min={1} max={180} value={settings.maxDaysAhead} onChange={e => setSettings(s => ({ ...s, maxDaysAhead: num(e.target.value, 30) }))} className={inputCls} /></Label>
          <Label text={tr(["Fauteuils / places en parallèle", "عدد الكراسي", "Chairs in parallel"], locale)}><input type="number" min={1} max={20} value={settings.capacity} onChange={e => setSettings(s => ({ ...s, capacity: num(e.target.value, 1) }))} className={inputCls} /></Label>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={settings.autoConfirm} onChange={e => setSettings(s => ({ ...s, autoConfirm: e.target.checked }))} />{tr(["Confirmer automatiquement les rendez-vous", "تأكيد المواعيد تلقائياً", "Auto-confirm appointments"], locale)}</label>
      </section>
      <button disabled={save.isPending} className={btnPrimary}>{tr(["Enregistrer la configuration", "حفظ الإعدادات", "Save configuration"], locale)}</button>
    </form>

      <section className={card}>
        <h2 className="text-lg font-extrabold">{tr(["Jours de congé", "أيام العطلة", "Days off"], locale)}</h2>
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={ev => { ev.preventDefault(); const f = new FormData(ev.currentTarget); addOff.mutate({ entryId, date: String(f.get("date")), reason: String(f.get("reason") ?? "") || undefined }); ev.currentTarget.reset(); }}>
          <input name="date" type="date" required className={`${inputCls} !w-auto`} /><input name="reason" placeholder={tr(["Motif (facultatif)", "السبب (اختياري)", "Reason (optional)"], locale)} className={`${inputCls} !w-auto`} /><button className={btnGhost}>{tr(["Ajouter", "إضافة", "Add"], locale)}</button>
        </form>
        <ul className="mt-3 flex flex-wrap gap-2">{setup.data?.daysOff.map((d: any) => <li key={d.id} className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-sm">{d.date}{d.reason ? ` · ${d.reason}` : ""}<button type="button" aria-label="Retirer" className="text-rose-700" onClick={() => removeOff.mutate({ entryId, id: d.id })}>✕</button></li>)}</ul>
      </section>
    </div>
  );
}

export function ProAppointments() {
  const auth = useAuth();
  const entries = trpc.booking.ownerEntries.useQuery(undefined, { enabled: auth.isAuthenticated });
  const [selected, setSelected] = useState<number | null>(null);
  const [tab, setTab] = useState<"agenda" | "setup">("agenda");
  const entryId = selected ?? entries.data?.[0]?.id ?? null;
  const agenda = trpc.booking.agenda.useQuery({ entryId: entryId ?? 0 }, { enabled: Boolean(entryId) && tab === "agenda", refetchInterval: 30_000 });
  const utils = trpc.useUtils();
  const setStatus = trpc.booking.setStatus.useMutation({ onSuccess: () => utils.booking.agenda.invalidate(), onError: e => toast.error(e.message) });
  return (
    <Shell tone="green">
      {({ locale }) => {
        const byDay = (agenda.data ?? []).reduce<Record<string, any[]>>((acc, a: any) => { (acc[a.date] ||= []).push(a); return acc; }, {});
        return (
          <>
            <Hero title={tr(["Rendez-vous", "المواعيد", "Appointments"], locale)} intro={tr(["Agenda de vos clients, confirmation et configuration des créneaux.", "جدول زبائنك وتأكيد المواعيد وإعداد الخانات.", "Your clients' agenda, confirmations and slot configuration."], locale)} back={{ href: "/pro", label: tr(["Espace pro", "فضاء المحترفين", "Pro space"], locale) }} />
            {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : entries.data && !entries.data.length ? (
              <div className="mt-8"><Empty text={tr(["Aucune fiche salon, barbier ou médecin rattachée à votre compte. Publiez-en une, elle sera validée par l'administration.", "لا توجد بطاقة صالون أو حلاق أو طبيب. انشر واحدة وستُراجَع.", "No salon, barber or doctor listing is linked to your account. Publish one for review."], locale)} /><div className="mt-4 text-center"><Link href="/pro/publier?vertical=barbers" className={btnPrimary}>{tr(["Publier une fiche", "نشر بطاقة", "Publish a listing"], locale)}</Link></div></div>
            ) : (
              <>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {(entries.data?.length ?? 0) > 1 && <select value={entryId ?? ""} onChange={e => setSelected(Number(e.target.value))} className={`${inputCls} !w-auto`} aria-label="Fiche">{entries.data?.map((e: any) => <option key={e.id} value={e.id}>{e.title}</option>)}</select>}
                  {(["agenda", "setup"] as const).map(k => <button key={k} onClick={() => setTab(k)} className={`${btnGhost} ${tab === k ? "!bg-[#0e5e6f] !text-white" : ""}`}>{k === "agenda" ? tr(["Agenda", "الجدول", "Agenda"], locale) : tr(["Configuration", "الإعداد", "Setup"], locale)}</button>)}
                </div>
                {entryId && tab === "setup" && <div className="mt-6"><SetupForm entryId={entryId} locale={locale} /></div>}
                {tab === "agenda" && (
                  <section className="mt-6 grid gap-5">
                    {Object.entries(byDay).map(([day, list]) => (
                      <div key={day}>
                        <h2 className="font-extrabold capitalize">{formatDate(day, locale)}</h2>
                        <div className="mt-2 grid gap-2">
                          {list.map((a: any) => (
                            <article key={a.id} className={`${card} !p-4`}>
                              <div className="flex flex-wrap items-center justify-between gap-2"><strong>{a.time}–{a.endTime} · {a.serviceName}</strong><span className={`rounded-full px-3 py-1 text-xs font-bold ${badge(a.status)}`}>{tr(STATUS[a.status], locale)}</span></div>
                              <p className="mt-1 text-sm">{a.customerName} · <a href={`tel:${a.customerPhone}`} className="font-bold text-[#0e5e6f]">{a.customerPhone}</a>{a.note ? ` — ${a.note}` : ""}</p>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {a.status === "pending" && <><button className={btnPrimary} onClick={() => setStatus.mutate({ id: a.id, status: "confirmed" })}>{tr(["Confirmer", "تأكيد", "Confirm"], locale)}</button><button className={btnGhost} onClick={() => setStatus.mutate({ id: a.id, status: "declined" })}>{tr(["Refuser", "رفض", "Decline"], locale)}</button></>}
                                {a.status === "confirmed" && <><button className={btnGhost} onClick={() => setStatus.mutate({ id: a.id, status: "completed" })}>{tr(["Terminé", "منتهٍ", "Done"], locale)}</button><button className={btnGhost} onClick={() => setStatus.mutate({ id: a.id, status: "no_show" })}>{tr(["Absent", "غائب", "No-show"], locale)}</button><button className={btnGhost} onClick={() => { if (confirm(tr(["Annuler ce rendez-vous ?", "إلغاء الموعد؟", "Cancel this appointment?"], locale))) setStatus.mutate({ id: a.id, status: "cancelled" }); }}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button></>}
                                {whatsappUrl(a.customerPhone, `Bonjour ${a.customerName}, concernant votre rendez-vous ${a.reference} le ${a.date} à ${a.time}…`) && <a className={btnGhost} target="_blank" rel="noreferrer" href={whatsappUrl(a.customerPhone, `Bonjour ${a.customerName}, concernant votre rendez-vous ${a.reference} le ${a.date} à ${a.time}…`)!}>WhatsApp</a>}
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>
                    ))}
                    {agenda.data && !agenda.data.length && <Empty text={tr(["Aucun rendez-vous à venir.", "لا توجد مواعيد قادمة.", "No upcoming appointments."], locale)} />}
                  </section>
                )}
              </>
            )}
          </>
        );
      }}
    </Shell>
  );
}

/* --------------------------- Compte : mes rendez-vous --------------------------- */
export function MyAppointments() {
  const auth = useAuth();
  const list = trpc.booking.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const cancel = trpc.booking.cancel.useMutation({ onSuccess: () => { utils.booking.mine.invalidate(); toast.success("✓"); }, onError: e => toast.error(e.message) });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Mes rendez-vous", "مواعيدي", "My appointments"], locale)} back={{ href: "/compte", label: tr(["Mon compte", "حسابي", "My account"], locale) }} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : (
            <>
              <section className="mt-8 grid gap-3">
                {list.data?.items.map((a: any) => (
                  <article key={a.id} className={card}>
                    <div className="flex flex-wrap items-center justify-between gap-2"><strong>{a.entry?.title}</strong><span className={`rounded-full px-3 py-1 text-xs font-bold ${badge(a.status)}`}>{tr(STATUS[a.status], locale)}</span></div>
                    <p className="text-sm text-slate-600">{a.serviceName} · {formatDate(a.date, locale)} · {a.time}</p>
                    <p className="text-xs text-slate-400">{a.reference}</p>
                    {["pending", "confirmed"].includes(a.status) && a.date >= new Date().toISOString().slice(0, 10) && <button className={`${btnGhost} mt-3`} onClick={() => { if (confirm(tr(["Annuler ce rendez-vous ?", "إلغاء الموعد؟", "Cancel this appointment?"], locale))) cancel.mutate({ reference: a.reference }); }}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button>}
                  </article>
                ))}
              </section>
              {list.data?.available && !list.data.items.length && <Empty text={tr(["Aucun rendez-vous.", "لا توجد مواعيد.", "No appointments."], locale)} />}
            </>
          )}
        </>
      )}
    </Shell>
  );
}

/* --------------------------- Invité : suivre / annuler --------------------------- */
export function TrackAppointment() {
  const [query, setQuery] = useState<{ reference: string; phone: string } | null>(null);
  const found = trpc.booking.lookup.useQuery(query ?? { reference: "xxxxx", phone: "00000000" }, { enabled: Boolean(query) });
  const utils = trpc.useUtils();
  const cancel = trpc.booking.cancel.useMutation({ onSuccess: () => { utils.booking.lookup.invalidate(); toast.success("✓"); }, onError: e => toast.error(e.message) });
  const a: any = found.data;
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Suivre mon rendez-vous", "متابعة موعدي", "Track my appointment"], locale)} intro={tr(["Saisissez la référence reçue et le téléphone utilisé pour réserver.", "أدخل المرجع ورقم الهاتف المستعمل في الحجز.", "Enter the reference and the phone number used to book."], locale)} />
          <form className={`${card} mx-auto mt-8 grid max-w-md gap-3`} onSubmit={ev => { ev.preventDefault(); const f = new FormData(ev.currentTarget); setQuery({ reference: String(f.get("reference")), phone: String(f.get("phone")) }); }}>
            <Label text={tr(["Référence", "المرجع", "Reference"], locale)}><input name="reference" required placeholder="RV-XXXXXXXX" className={inputCls} /></Label>
            <Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" required inputMode="tel" className={inputCls} /></Label>
            <button className={btnPrimary}>{tr(["Rechercher", "بحث", "Search"], locale)}</button>
          </form>
          {query && found.data === null && <p role="alert" className="mt-6 text-center font-bold text-rose-700">{tr(["Aucun rendez-vous trouvé avec ces informations.", "لم يُعثر على موعد بهذه المعلومات.", "No appointment found with these details."], locale)}</p>}
          {a && (
            <article className={`${card} mx-auto mt-6 max-w-md`}>
              <div className="flex items-center justify-between"><strong>{a.entry?.title}</strong><span className={`rounded-full px-3 py-1 text-xs font-bold ${badge(a.status)}`}>{tr(STATUS[a.status], locale)}</span></div>
              <p className="mt-1 text-sm">{a.serviceName} · {formatDate(a.date, locale)} · {a.time}</p>
              {["pending", "confirmed"].includes(a.status) && <button className={`${btnGhost} mt-3`} onClick={() => query && confirm(tr(["Annuler ce rendez-vous ?", "إلغاء الموعد؟", "Cancel this appointment?"], locale)) && cancel.mutate({ reference: query.reference, phone: query.phone })}>{tr(["Annuler le rendez-vous", "إلغاء الموعد", "Cancel appointment"], locale)}</button>}
            </article>
          )}
        </>
      )}
    </Shell>
  );
}
