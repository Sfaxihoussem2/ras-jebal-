import { FormEvent, useState } from "react";
import { Link, useRoute } from "wouter";
import { Baby, Pause, Phone, Play, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { ticketLabel, type TicketAction } from "@shared/salon";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, btnGhost, btnPrimary, card, inputCls } from "../directory/shared";
import { SetupForm } from "../booking/Booking";
import { Avatar, STATE_LABEL, minutes } from "./common";
import { BarbersPanel, DisplayPanel, SettingsPanel, SlidesPanel, StatsPanel } from "./SalonProPanels";
import type { PanelProps, QueueData } from "./SalonProPanels";

const TABS: [string, T3][] = [
  ["", ["File d'attente", "الطابور", "Queue"]], ["affichage", ["Affichage & QR", "العرض وQR", "Display & QR"]], ["contenus", ["Contenus TV", "محتوى الشاشة", "TV content"]],
  ["barbiers", ["Barbiers", "الحلاقون", "Barbers"]], ["statistiques", ["Statistiques", "الإحصائيات", "Statistics"]], ["horaires", ["Prestations & horaires", "الخدمات والأوقات", "Services & hours"]], ["parametres", ["Paramètres", "الإعدادات", "Settings"]],
];
type Ticket = QueueData["tickets"][number];

export default function SalonPro() {
  const [, params] = useRoute<{ tab?: string }>("/pro/salon/:tab?");
  const tab = params?.tab ?? "";
  const auth = useAuth();
  const entries = trpc.salon.entries.useQuery(undefined, { enabled: auth.isAuthenticated });
  const [chosen, setChosen] = useState(() => Number(localStorage.getItem("rj-salon-entry")) || 0);
  const entryId = (entries.data?.find(e => e.id === chosen) ?? entries.data?.[0])?.id ?? 0;
  const queue = trpc.salon.queue.useQuery({ entryId }, { enabled: Boolean(entryId), refetchInterval: 4_000 });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={queue.data?.title ?? tr(["Espace salon", "فضاء الصالون", "Salon space"], locale)} eyebrow={tr(["Espace salon", "فضاء الصالون", "Salon space"], locale)} back={{ href: "/pro", label: tr(["Espace pro", "فضاء المحترفين", "Pro space"], locale) }} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : entries.data && !entries.data.length ? (
            <><Empty text={tr(["Aucun salon n'est rattaché à votre compte. Publiez une fiche « Salon de coiffure » ou « Barber shop ».", "لا يوجد صالون مرتبط بحسابك. انشر بطاقة صالون.", "No salon is linked to your account. Publish a salon or barber shop listing."], locale)} /><div className="mt-4 text-center"><Link href="/pro/publier" className={btnPrimary}>{tr(["Publier une fiche", "نشر بطاقة", "Publish a listing"], locale)}</Link></div></>
          ) : (
            <>
              <nav aria-label={tr(["Espace salon", "فضاء الصالون", "Salon space"], locale)} className="flex items-center gap-5 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">
                {(entries.data?.length ?? 0) > 1 && <select aria-label={tr(["Salon", "الصالون", "Salon"], locale)} value={entryId} onChange={e => { setChosen(Number(e.target.value)); localStorage.setItem("rj-salon-entry", e.target.value); }} className={`${inputCls} mb-2 !w-auto max-w-60 shrink-0 font-bold`}>{entries.data!.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select>}
                {TABS.map(([key, label]) => <Link key={key} href={key ? `/pro/salon/${key}` : "/pro/salon"} aria-current={tab === key ? "page" : undefined} className={`shrink-0 border-b-[3px] px-1 pb-2.5 pt-2 text-[15px] font-semibold ${tab === key ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)] hover:text-[var(--nd-brand)]"}`}>{tr(label, locale)}</Link>)}
              </nav>
              {queue.error && <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 font-bold text-rose-800">{queue.data ? tr(["Connexion perdue : la file affichée peut être ancienne.", "انقطع الاتصال: قد يكون الطابور المعروض قديماً.", "Connection lost: the queue shown may be out of date."], locale) : queue.error.message}</p>}
              {!queue.data ? !queue.error && <div role="status" aria-label={tr(["Chargement", "تحميل", "Loading"], locale)} className="mt-6 h-64 animate-pulse rounded-2xl bg-slate-200" /> : <div key={entryId} className="mt-6"><Panel tab={tab} entryId={entryId} locale={locale} data={queue.data} refresh={() => void queue.refetch()} /></div>}
            </>
          )}
        </>
      )}
    </Shell>
  );
}

function Panel({ tab, ...props }: PanelProps & { tab: string }) {
  if (tab === "affichage") return <DisplayPanel {...props} />;
  if (tab === "contenus") return <SlidesPanel {...props} />;
  if (tab === "barbiers") return <BarbersPanel {...props} />;
  if (tab === "statistiques") return <StatsPanel {...props} />;
  if (tab === "horaires") return <SetupForm entryId={props.entryId} locale={props.locale} />;
  if (tab === "parametres") return <SettingsPanel {...props} />;
  return <QueuePanel {...props} />;
}

/* -------------------------------- Mise en route -------------------------------- */
function Onboarding({ data, locale }: PanelProps) {
  const steps: { done: boolean; href: string; label: T3 }[] = [
    { done: data.published, href: "/pro", label: ["Fiche du salon approuvée par l'administration", "موافقة الإدارة على بطاقة الصالون", "Listing approved by the admin"] },
    { done: data.barbers.length > 0, href: "/pro/salon/barbiers", label: ["Ajouter vos barbiers", "أضف الحلاقين", "Add your barbers"] },
    { done: data.services.length > 0, href: "/pro/salon/horaires", label: ["Saisir les prestations, durées et horaires", "أدخل الخدمات والمدد والأوقات", "Enter services, durations and hours"] },
    { done: Boolean(data.settings.enabled), href: "/pro/salon/parametres", label: ["Activer la file d'attente", "تفعيل الطابور", "Turn on the queue"] },
  ];
  if (steps.every(s => s.done)) return null;
  return (
    <section className={`${card} mb-6`}>
      <h2 className="text-lg font-extrabold">{tr(["Mise en route", "الانطلاق", "Getting started"], locale)} — {steps.filter(s => s.done).length}/{steps.length}</h2>
      <ol className="mt-3 grid gap-2">{steps.map((s, i) => <li key={s.href}>{s.done ? <span className="text-slate-500 line-through">✓ {tr(s.label, locale)}</span> : <Link href={s.href} className="font-bold text-[#0e5e6f] underline">{i + 1}. {tr(s.label, locale)}</Link>}</li>)}</ol>
    </section>
  );
}

/* ------------------------------------- File ------------------------------------- */
const CHAIR_KEY = "rj-salon-chair";

function QueuePanel(props: PanelProps) {
  const { data, locale, entryId, refresh } = props;
  const [chair, setChairState] = useState(() => localStorage.getItem(CHAIR_KEY) ?? "");
  const setChair = (value: string) => { setChairState(value); localStorage.setItem(CHAIR_KEY, value); };
  const [adding, setAdding] = useState(false);
  const pause = trpc.salon.pause.useMutation({ onSettled: refresh, onError: e => toast.error(e.message) });
  const barber = data.barbers.find(b => String(b.id) === chair);
  const count = (status: Ticket["status"]) => data.tickets.filter(t => t.status === status).length;
  const visible = data.barbers.filter(b => b.active || data.tickets.some(t => t.barberId === b.id && ["waiting", "called", "serving"].includes(t.status)));
  const absent = data.tickets.filter(t => t.status === "no_show" && (!barber || t.barberId === barber.id));
  return (
    <>
      <Onboarding {...props} />
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-[#1c2228] px-4 py-2 text-sm font-bold text-white">{tr(STATE_LABEL[data.state], locale)}</span>
        <span className="text-sm font-bold">{count("serving")} {tr(["en cours", "جارٍ", "serving"], locale)} · {count("called")} {tr(["appelés", "تم نداؤهم", "called"], locale)} · {count("waiting")} {tr(["en attente", "في الانتظار", "waiting"], locale)} · {count("done")} {tr(["terminés", "انتهوا", "done"], locale)}</span>
        <span className="flex-1" />
        <button type="button" className={btnGhost} disabled={!visible.length} onClick={() => setAdding(v => !v)} aria-expanded={adding}><UserPlus size={16} />{tr(["Ajouter un client", "إضافة حريف", "Add a client"], locale)}</button>
        {Boolean(data.settings.enabled) && <button type="button" className={btnGhost} disabled={pause.isPending} onClick={() => pause.mutate({ entryId, paused: !data.settings.paused })}>{data.settings.paused ? <><Play size={16} />{tr(["Reprendre les tickets", "استئناف التذاكر", "Resume tickets"], locale)}</> : <><Pause size={16} />{tr(["Suspendre les tickets", "إيقاف التذاكر مؤقتاً", "Pause tickets"], locale)}</>}</button>}
      </div>
      {adding && <WalkIn {...props} preset={barber?.id ?? null} close={() => setAdding(false)} />}

      {!chair ? (
        <section className="mt-6">
          <h2 className="text-xl font-extrabold">{tr(["Quel est votre fauteuil ?", "ما هو كرسيك؟", "Which chair is yours?"], locale)}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {visible.map(b => <button key={b.id} type="button" className={`${card} grid justify-items-center gap-2 text-center hover:border-[#0e5e6f]`} onClick={() => setChair(String(b.id))}><Avatar name={b.name} photo={b.photo} className="h-16 w-16 text-2xl" /><strong><bdi>{b.name}</bdi></strong><span className="text-sm text-slate-600">{data.tickets.filter(t => t.barberId === b.id && t.status === "waiting").length} {tr(["en attente", "في الانتظار", "waiting"], locale)}</span></button>)}
          </div>
          {visible.length > 0 && <button type="button" className={`${btnPrimary} mt-5`} onClick={() => setChair("all")}>{tr(["Vue globale de tous les fauteuils", "عرض كل الكراسي", "View all chairs"], locale)}</button>}
        </section>
      ) : (
        <section className="mt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold">{barber ? <bdi>{barber.name}</bdi> : tr(["Tous les fauteuils", "كل الكراسي", "All chairs"], locale)}</h2><button type="button" className={btnGhost} onClick={() => setChair("")}>{tr(["Changer de fauteuil", "تغيير الكرسي", "Change chair"], locale)}</button></div>
          <div className={barber ? "max-w-2xl" : "grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3"}>{(barber ? [barber] : visible).map(b => <Chair key={b.id} {...props} barber={b} />)}</div>
        </section>
      )}
      {absent.length > 0 && chair && <section className="mt-6"><h2 className="font-extrabold">{tr(["Absents aujourd'hui", "الغائبون اليوم", "No-shows today"], locale)}</h2><div className="mt-2 grid max-w-2xl gap-2">{absent.map(t => <Row key={t.id} {...props} ticket={t} />)}</div></section>}
      <Appointments {...props} />
    </>
  );
}

function useTicketActions({ entryId, refresh }: PanelProps) {
  const options = { onSettled: refresh, onError: (e: { message: string }) => { toast.error(e.message); } };
  const act = trpc.salon.act.useMutation(options); const next = trpc.salon.callNext.useMutation(options); const transfer = trpc.salon.transfer.useMutation(options);
  return { busy: act.isPending || next.isPending || transfer.isPending, act: (ticketId: number, action: TicketAction) => act.mutate({ entryId, ticketId, action }), callNext: (barberId: number) => next.mutate({ entryId, barberId }), transfer: (ticketId: number, barberId: number) => transfer.mutate({ entryId, ticketId, barberId }) };
}

function Chair({ barber, ...props }: PanelProps & { barber: QueueData["barbers"][number] }) {
  const { data, locale } = props;
  const { busy, act, callNext } = useTicketActions(props);
  const own = data.tickets.filter(t => t.barberId === barber.id);
  const current = own.find(t => t.status === "serving") ?? own.find(t => t.status === "called");
  const waiting = own.filter(t => t.status === "waiting");
  const borrow = !waiting.length && data.tickets.some(t => t.status === "waiting" && t.anyBarber);
  return (
    <article className={card}>
      <header className="flex items-center gap-3"><Avatar name={barber.name} photo={barber.photo} /><div><h3 className="font-extrabold"><bdi>{barber.name}</bdi></h3><p className="text-sm text-slate-600">{waiting.length} {tr(["en attente", "في الانتظار", "waiting"], locale)} · ≈ {minutes(barber.waitMin, locale)}{!barber.active && ` · ${tr(["inactif", "غير نشط", "inactive"], locale)}`}</p></div></header>
      {current ? (
        <div className={`mt-4 rounded-xl p-4 ${current.status === "called" ? "bg-[#ffe8dc]" : "bg-[#e6eef8]"}`}>
          <p className="text-sm font-bold">{current.status === "called" ? tr(["Appelé, en attente du client", "تم النداء، في انتظار الحريف", "Called, waiting for the client"], locale) : `${tr(["En coupe depuis", "يحلق منذ", "In the chair for"], locale)} ${minutes(Math.max(0, Math.floor((data.now - (current.startedAt ?? data.now)) / 60_000)), locale)}`}</p>
          <p className="mt-1 text-2xl font-black"><span dir="ltr">N°{ticketLabel(current.number)}</span> <bdi>{current.name}</bdi></p><Details ticket={current} locale={locale} />
          <div className="mt-3 flex flex-wrap gap-2">
            {current.status === "called" ? <>
              <button type="button" className={btnPrimary} disabled={busy} onClick={() => act(current.id, "start")}>{tr(["Démarrer", "ابدأ", "Start"], locale)}</button>
              <button type="button" className={btnGhost} disabled={busy} onClick={() => act(current.id, "call")}>{tr(["Rappeler", "نداء جديد", "Call again"], locale)}</button>
              <button type="button" className={btnGhost} disabled={busy} onClick={() => act(current.id, "no_show")}>{tr(["Absent", "غائب", "No-show"], locale)}</button>
            </> : <button type="button" className={btnPrimary} disabled={busy} onClick={() => act(current.id, "done")}>{tr(["Terminer", "إنهاء", "Finish"], locale)}</button>}
            <button type="button" className={btnGhost} disabled={busy} onClick={() => act(current.id, "requeue")}>{tr(["Remettre en file", "إرجاع إلى الطابور", "Back to queue"], locale)}</button>
          </div>
        </div>
      ) : <button type="button" className={`${btnPrimary} mt-4 w-full`} disabled={busy || (!waiting.length && !borrow)} onClick={() => callNext(barber.id)}>{waiting.length ? tr(["Appeler le suivant", "نداء التالي", "Call next"], locale) : borrow ? tr(["Prendre un client sans préférence", "أخذ حريف بدون تفضيل", "Take a no-preference client"], locale) : tr(["Personne n'attend", "لا أحد ينتظر", "Nobody waiting"], locale)}</button>}
      <div className="mt-4 grid gap-2">{waiting.map(t => <Row key={t.id} {...props} ticket={t} blocked={Boolean(current)} />)}</div>
    </article>
  );
}

function Details({ ticket, locale }: { ticket: Ticket; locale: Locale }) {
  return <p className="flex flex-wrap items-center gap-x-3 text-sm text-slate-600">{Boolean(ticket.child) && <span className="inline-flex items-center gap-1"><Baby size={14} />{tr(["Enfant", "طفل", "Child"], locale)}</span>}{ticket.serviceName && <bdi>{ticket.serviceName}</bdi>}{Boolean(ticket.anyBarber) && <span>{tr(["Sans préférence", "بدون تفضيل", "No preference"], locale)}</span>}{ticket.phone && <a href={`tel:${ticket.phone}`} dir="ltr" className="inline-flex items-center gap-1 font-bold text-[#0e5e6f]"><Phone size={13} />{ticket.phone}</a>}</p>;
}

function Row({ ticket: t, blocked, ...props }: PanelProps & { ticket: Ticket; blocked?: boolean }) {
  const { data, locale } = props;
  const { busy, act, transfer } = useTicketActions(props);
  const others = data.barbers.filter(b => b.active && b.id !== t.barberId);
  return (
    <div className="rounded-xl border border-[#e1e4e8] p-3">
      <p className="font-bold"><span dir="ltr">N°{ticketLabel(t.number)}</span> <bdi>{t.name}</bdi></p><Details ticket={t} locale={locale} />
      <div className="mt-2 flex flex-wrap gap-2">
        {t.status === "no_show" ? <button type="button" className={btnGhost} disabled={busy} onClick={() => act(t.id, "requeue")}>{tr(["Remettre en file", "إرجاع إلى الطابور", "Back to queue"], locale)}</button> : <>
          <button type="button" className={btnGhost} disabled={busy || blocked} onClick={() => act(t.id, "call")}>{tr(["Appeler", "نداء", "Call"], locale)}</button>
          {others.length > 0 && <select aria-label={`${tr(["Transférer", "نقل", "Transfer"], locale)} ${t.name}`} className={`${btnGhost} max-w-40`} disabled={busy} value="" onChange={e => transfer(t.id, Number(e.target.value))}><option value="">{tr(["Transférer à…", "نقل إلى…", "Transfer to…"], locale)}</option>{others.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>}
          <button type="button" className={btnGhost} disabled={busy} onClick={() => act(t.id, "no_show")}>{tr(["Absent", "غائب", "No-show"], locale)}</button>
          <button type="button" className={btnGhost} disabled={busy} onClick={() => { if (confirm(tr([`Annuler le ticket de ${t.name} ?`, `إلغاء تذكرة ${t.name}؟`, `Cancel ${t.name}'s ticket?`], locale))) act(t.id, "cancel"); }}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button>
        </>}
      </div>
    </div>
  );
}

function WalkIn({ data, entryId, locale, refresh, preset, close }: PanelProps & { preset: number | null; close: () => void }) {
  const add = trpc.salon.addWalkIn.useMutation({ onSuccess: r => { toast.success(`N°${r.numbers.map(ticketLabel).join(", ")}`); refresh(); close(); }, onError: e => toast.error(e.message) });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const f = new FormData(event.currentTarget);
    add.mutate({ entryId, barberId: Number(f.get("barber")) || null, phone: String(f.get("phone")) || undefined, people: [{ name: String(f.get("name")), serviceId: Number(f.get("service")) || null, child: f.get("child") === "on" }] });
  };
  return (
    <form onSubmit={submit} className={`${card} mt-4 grid gap-3 sm:grid-cols-2`}>
      <Label text={tr(["Prénom", "الاسم", "First name"], locale)}><input name="name" required minLength={2} maxLength={80} autoFocus className={inputCls} /></Label>
      <Label text={tr(["Téléphone (facultatif)", "الهاتف (اختياري)", "Phone (optional)"], locale)}><input name="phone" type="tel" minLength={8} maxLength={30} dir="ltr" className={inputCls} /></Label>
      <Label text={tr(["Barbier", "الحلاق", "Barber"], locale)}><select name="barber" defaultValue={preset ?? ""} className={inputCls}><option value="">{tr(["Sans préférence", "بدون تفضيل", "No preference"], locale)}</option>{data.barbers.filter(b => b.active).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Label>
      {data.services.length > 0 && <Label text={tr(["Prestation", "الخدمة", "Service"], locale)}><select name="service" className={inputCls}>{data.services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Label>}
      <label className="flex min-h-11 items-center gap-3 text-sm font-bold"><input type="checkbox" name="child" className="h-5 w-5" />{tr(["Enfant", "طفل", "Child"], locale)}</label>
      <div className="flex gap-2 sm:col-span-2"><button className={btnPrimary} disabled={add.isPending}>{tr(["Créer le ticket", "إنشاء التذكرة", "Create ticket"], locale)}</button><button type="button" className={btnGhost} onClick={close}>{tr(["Fermer", "إغلاق", "Close"], locale)}</button></div>
    </form>
  );
}

/** Les rendez-vous du jour, pour ne pas appeler un ticket juste avant un client réservé. */
function Appointments({ data, entryId, locale }: PanelProps) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(data.now);
  const agenda = trpc.booking.agenda.useQuery({ entryId, from: today }, { refetchInterval: 60_000 });
  const list = agenda.data?.filter(a => a.date === today && ["pending", "confirmed"].includes(a.status)) ?? [];
  if (!list.length) return null;
  return <section className="mt-8"><h2 className="font-extrabold">{tr(["Rendez-vous du jour", "مواعيد اليوم", "Today's appointments"], locale)}</h2><ul className="mt-2 grid max-w-2xl gap-2">{list.map(a => <li key={a.id} className="rounded-xl border bg-white p-3 text-sm"><strong>{a.time}</strong> · <bdi>{a.customerName}</bdi> · <bdi>{a.serviceName}</bdi></li>)}</ul><Link href="/pro/rendez-vous" className={`${btnGhost} mt-3`}>{tr(["Gérer les rendez-vous", "إدارة المواعيد", "Manage appointments"], locale)}</Link></section>;
}
