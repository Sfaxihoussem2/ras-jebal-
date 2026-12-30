import { useEffect, useRef } from "react";
import { Banknote, Bike, MapPin, Navigation, Phone, Power } from "lucide-react";
import { toast } from "sonner";
import { VEHICLES, type Vehicle } from "@shared/delivery";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, card, inputCls } from "@/pages/directory/shared";
import { Skeleton } from "../listing";
import { Order, PART_STATUS, Route, VEHICLE, askLocation, clock, directions, dt } from "./lib";

/* Espace livreur : inscription, disponibilité, courses à prendre, collecte puis remise au client. */

export function CourierSpace() {
  const auth = useAuth(); const me = trpc.delivery.courier.me.useQuery(undefined, { enabled: auth.isAuthenticated, refetchInterval: q => (q.state.data?.status === "pending" ? 20_000 : false) });
  return <Shell>{({ locale }) => <><Hero title={tr(["Espace livreur", "فضاء الموصّل", "Courier space"], locale)} back={{ href: "/restaurants-et-cafes", label: tr(["Livraison", "التوصيل", "Delivery"], locale) }} />
    {!auth.loading && !auth.isAuthenticated ? <><LoginPrompt locale={locale} why={tr(["Connectez-vous ou créez un compte pour livrer.", "سجّل الدخول أو أنشئ حسابًا للتوصيل.", "Sign in or create an account to deliver."], locale)} /><p className="mt-3 text-center"><a href="/inscription?next=/restaurants-et-cafes/livreur" className="nd-link">{tr(["Créer un compte", "إنشاء حساب", "Create an account"], locale)}</a></p></> : auth.loading || me.isLoading ? <Skeleton h="h-64" /> : !me.data ? <Apply locale={locale} name={auth.user?.name ?? ""} /> : me.data.status !== "approved" ? <div className={`${card} max-w-xl`} role="status"><p className="text-[18px] font-bold">{me.data.status === "pending" ? tr(["Dossier en cours de validation", "ملفك قيد المراجعة", "Application under review"], locale) : tr(["Compte livreur suspendu", "حساب الموصّل موقوف", "Courier account suspended"], locale)}</p><p className="mt-1 text-[var(--nd-muted)]">{me.data.status === "pending" ? tr(["L'administration vérifie vos informations. Vous recevrez une notification.", "تتحقق الإدارة من معلوماتك. ستصلك إشعارات.", "The admin team is checking your details. You will be notified."], locale) : tr(["Contactez l'administration.", "اتصل بالإدارة.", "Contact the admin team."], locale)}</p></div> : <Board locale={locale} />}</>}</Shell>;
}

function Apply({ locale, name }: { locale: Locale; name: string }) {
  const utils = trpc.useUtils(); const apply = trpc.delivery.courier.join.useMutation({ onSuccess: () => void utils.delivery.courier.me.invalidate(), onError: e => { toast.error(e.message); } });
  return (
    <form className={`${card} flex max-w-xl flex-col gap-4`} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) ?? "").trim(); apply.mutate({ name: s("name"), phone: s("phone"), vehicle: s("vehicle") as Vehicle, plate: s("plate") || undefined }); }}>
      <h2 className="text-[20px] font-bold">{tr(["S'inscrire comme livreur", "التسجيل كموصّل", "Sign up as a courier"], locale)}</h2>
      <Label text={tr(["Nom complet", "الاسم الكامل", "Full name"], locale)}><input name="name" required minLength={2} maxLength={160} defaultValue={name} autoComplete="name" className={inputCls} /></Label>
      <Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" type="tel" required pattern="\+?[0-9 \(\)\-]{8,20}" autoComplete="tel" dir="ltr" className={inputCls} /></Label>
      <fieldset><legend className="nd-label mb-2">{tr(["Véhicule", "وسيلة النقل", "Vehicle"], locale)}</legend><div className="grid grid-cols-3 gap-2">{VEHICLES.map((v, i) => <label key={v} className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-[var(--nd-line)] font-semibold has-[:checked]:border-[var(--nd-brand)] has-[:checked]:bg-[var(--nd-brand-soft)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2"><input type="radio" name="vehicle" value={v} defaultChecked={!i} className="sr-only" />{tr(VEHICLE[v], locale)}</label>)}</div></fieldset>
      <Label text={tr(["Immatriculation (facultatif)", "رقم اللوحة (اختياري)", "Plate (optional)"], locale)}><input name="plate" maxLength={40} dir="ltr" className={inputCls} /></Label>
      <button disabled={apply.isPending} className="nd-btn self-start">{tr(["Envoyer mon dossier", "إرسال ملفي", "Send application"], locale)}</button>
    </form>
  );
}

function Board({ locale }: { locale: Locale }) {
  const utils = trpc.useUtils(); const board = trpc.delivery.courier.board.useQuery(undefined, { refetchInterval: 8_000 }); const refresh = () => void utils.delivery.courier.board.invalidate();
  const act = { onSettled: refresh, onError: (e: { message: string }) => { toast.error(e.message); } };
  const state = trpc.delivery.courier.state.useMutation(act); const accept = trpc.delivery.courier.accept.useMutation(act); const release = trpc.delivery.courier.release.useMutation(act); const collect = trpc.delivery.courier.collect.useMutation(act); const complete = trpc.delivery.courier.complete.useMutation({ ...act, onSuccess: () => { toast.success(tr(["Livraison confirmée", "تم تأكيد التسليم", "Delivery confirmed"], locale)); } });
  const online = board.data?.online ?? false; const busy = accept.isPending || release.isPending || collect.isPending || complete.isPending;
  // Position partagée en ligne ou pendant une course, une fois toutes les 20 s.
  const share = useRef(state.mutate); share.current = state.mutate; const sharing = online || Boolean(board.data?.mine.length);
  useEffect(() => { if (!sharing) return; const send = () => void askLocation().then(p => share.current({ online, ...p })).catch(() => undefined); send(); const id = setInterval(send, 20_000); return () => clearInterval(id); }, [sharing, online]);
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => { const list = board.data?.open; if (!list) return; const fresh = list.filter(o => seen.current && !seen.current.has(o.reference)); if (fresh.length) { toast(tr(["Nouvelle livraison disponible", "توصيلة جديدة متاحة", "New delivery available"], locale)); navigator.vibrate?.([200, 100, 200]); } seen.current = new Set(list.map(o => o.reference)); }, [board.data?.open, locale]);

  if (board.isLoading) return <Skeleton h="h-64" />; if (!board.data) return <Empty text={tr(["Courses indisponibles pour le moment.", "التوصيلات غير متاحة حاليًا.", "Deliveries unavailable right now."], locale)} />;
  const { mine, open, today, history } = board.data;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex min-w-0 flex-col gap-6">
        <button type="button" aria-pressed={online} disabled={state.isPending && !sharing} onClick={() => state.mutate({ online: !online })} className={`flex items-center gap-4 rounded-2xl p-5 text-start ${online ? "bg-[var(--nd-brand)] text-white" : "border border-[var(--nd-line)] bg-white"}`}><span className={`grid size-14 shrink-0 place-items-center rounded-full ${online ? "bg-white text-[var(--nd-brand)]" : "bg-[var(--nd-line)]"}`}><Power size={26} aria-hidden /></span><span><strong className="block text-[20px]">{online ? tr(["Vous êtes en ligne", "أنت متصل", "You are online"], locale) : tr(["Vous êtes hors ligne", "أنت غير متصل", "You are offline"], locale)}</strong><span className={online ? "text-white/85" : "text-[var(--nd-muted)]"}>{online ? tr(["Touchez pour ne plus recevoir de courses.", "المس للتوقف عن استقبال التوصيلات.", "Tap to stop receiving deliveries."], locale) : tr(["Touchez pour recevoir des courses.", "المس لاستقبال التوصيلات.", "Tap to receive deliveries."], locale)}</span></span></button>
        {mine.map(o => <Current key={o.id} o={o} locale={locale} busy={busy} onCollect={partId => collect.mutate({ partId })} onRelease={() => { if (confirm(tr(["Rendre cette course ?", "التخلي عن هذه التوصيلة؟", "Give this delivery back?"], locale))) release.mutate({ reference: o.reference }); }} onComplete={() => { if (confirm(tr([`Commande remise et ${dt(o.total, "fr")} reçus en espèces ?`, `هل سلّمت الطلب واستلمت ${dt(o.total, "ar")} نقدًا؟`, `Order handed over and ${dt(o.total, "en")} received in cash?`], locale))) complete.mutate({ reference: o.reference }); }} />)}
        <section><h2 className="mb-3 text-[20px] font-extrabold">{tr(["Courses disponibles", "التوصيلات المتاحة", "Available deliveries"], locale)}</h2>
          {!online ? <Empty text={tr(["Passez en ligne pour voir les courses.", "كن متصلًا لرؤية التوصيلات.", "Go online to see deliveries."], locale)} /> : !open.length ? <Empty text={tr(["Aucune course pour l'instant. Cette page se met à jour seule.", "لا توجد توصيلات الآن. تتحدّث الصفحة تلقائيًا.", "No deliveries yet. This page updates itself."], locale)} /> : <ul className="flex flex-col gap-4">{open.map(o => <li key={o.reference} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[13.5px] text-[var(--nd-muted)]">{clock(o.createdAt, locale)} · <bdi>{o.distanceKm} km</bdi></p><ul className="mt-1 flex flex-col gap-1">{o.stores.map(s => <li key={s.name}><bdi className="text-[17px] font-bold">{s.name}</bdi> <span className="text-[14px] text-[var(--nd-muted)]">· {tr([`${s.items} article(s)`, `${s.items} عناصر`, `${s.items} item(s)`], locale)} · {tr(PART_STATUS[s.status], locale)}</span></li>)}</ul></div><p className="text-end"><span className="block text-[13px] text-[var(--nd-muted)]">{tr(["Vous gagnez", "تربح", "You earn"], locale)}</span><bdi className="text-[22px] font-extrabold text-[var(--nd-brand)]">{dt(o.deliveryFee, locale)}</bdi></p></div>
            <button type="button" disabled={busy} onClick={() => accept.mutate({ reference: o.reference })} className="nd-btn mt-4 w-full">{tr(["Accepter la livraison", "قبول التوصيلة", "Accept delivery"], locale)}</button></li>)}</ul>}
        </section>
      </div>
      <aside className="flex flex-col gap-5"><div className={card}><h2 className="font-bold">{tr(["Aujourd'hui", "اليوم", "Today"], locale)}</h2><dl className="mt-3 flex flex-col gap-2 text-[15px]">{([[tr(["Livraisons", "التوصيلات", "Deliveries"], locale), String(today.count)], [tr(["Frais de livraison", "رسوم التوصيل", "Delivery fees"], locale), dt(today.fees, locale)], [tr(["Espèces encaissées", "النقد المستلم", "Cash collected"], locale), dt(today.cash, locale)]]).map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd className="font-bold"><bdi>{v}</bdi></dd></div>)}</dl></div>
        {history.length > 0 && <div className={card}><h2 className="font-bold">{tr(["Dernières livraisons", "آخر التوصيلات", "Recent deliveries"], locale)}</h2><ul className="mt-2 divide-y divide-[var(--nd-line-soft)] text-[14px]">{history.map(h => <li key={h.reference} className="flex justify-between py-2"><span dir="ltr">{h.reference}</span><bdi className="font-semibold">{dt(h.deliveryFee, locale)}</bdi></li>)}</ul></div>}</aside>
    </div>
  );
}

function Current({ o, locale, busy, onCollect, onRelease, onComplete }: { o: Order; locale: Locale; busy: boolean; onCollect: (partId: number) => void; onRelease: () => void; onComplete: () => void }) {
  const link = "nd-btn nd-btn--m nd-btn--soft"; const going = o.status === "delivering"; const none = o.parts.every(p => p.status !== "collected");
  return (
    <section className="rounded-2xl border-2 border-[var(--nd-brand)] bg-white p-5"><div className="mb-5 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-[20px] font-extrabold"><Bike size={22} aria-hidden />{going ? tr(["Livrez le client", "سلّم الحريف", "Deliver to the customer"], locale) : tr(["Récupérez les commandes", "استلم الطلبات", "Collect the orders"], locale)}</h2><span dir="ltr" className="text-[13.5px] text-[var(--nd-muted)]">{o.reference}</span></div>
      <Route stops={[
        ...o.parts.map(p => ({ key: p.id, icon: p.kind, title: <bdi>{p.storeName}</bdi>, note: tr(PART_STATUS[p.status], locale), state: p.status === "rejected" ? "bad" as const : p.status === "collected" ? "done" as const : p.status === "ready" ? "now" as const : "todo" as const, children: <><ul className="mt-1 text-[14px]">{p.lines.map(l => <li key={l.id}><span dir="ltr">{l.quantity} ×</span> <bdi>{l.name}</bdi></li>)}</ul>{p.status !== "collected" && p.status !== "rejected" && <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy || p.status !== "ready"} onClick={() => onCollect(p.id)} className="nd-btn nd-btn--m">{p.status === "ready" ? tr(["J'ai récupéré", "استلمت الطلب", "Picked up"], locale) : tr(["Pas encore prête", "ليست جاهزة بعد", "Not ready yet"], locale)}</button>{p.point && <a href={directions(p.point)} target="_blank" rel="noreferrer" className={link}><Navigation size={16} aria-hidden />{tr(["Itinéraire", "المسار", "Directions"], locale)}</a>}{p.storePhone && <a href={`tel:${p.storePhone.replace(/\s/g, "")}`} className={link}><Phone size={16} aria-hidden />{tr(["Appeler", "اتصال", "Call"], locale)}</a>}</div>}</> })),
        { key: "home", icon: "home" as const, state: going ? "now" as const : "todo" as const, title: <bdi>{o.customerName}</bdi>, note: <span className="flex items-start gap-1.5"><MapPin size={15} aria-hidden className="mt-0.5 shrink-0" /><bdi>{o.address}{o.addressDetails && `, ${o.addressDetails}`}</bdi></span>, children: <div className="mt-3 flex flex-wrap gap-2"><a href={directions(o)} target="_blank" rel="noreferrer" className={link}><Navigation size={16} aria-hidden />{tr(["Itinéraire", "المسار", "Directions"], locale)}</a><a href={`tel:${o.phone.replace(/\s/g, "")}`} className={link}><Phone size={16} aria-hidden />{tr(["Appeler", "اتصال", "Call"], locale)}</a></div> },
      ]} />
      <p className="mt-5 flex items-center justify-between rounded-[10px] bg-[var(--nd-brand-soft)] p-4 text-[18px] font-extrabold"><span className="flex items-center gap-2"><Banknote size={20} aria-hidden />{tr(["À encaisser", "المبلغ المطلوب", "To collect"], locale)}</span><bdi>{dt(o.total, locale)}</bdi></p>
      {going ? <button type="button" disabled={busy} onClick={onComplete} className="nd-btn mt-4 !h-14 w-full !text-[18px]">{tr(["Commande livrée", "تم تسليم الطلب", "Order delivered"], locale)}</button> : none && <button type="button" disabled={busy} onClick={onRelease} className="mt-3 min-h-10 text-[14px] font-semibold text-[var(--nd-danger)] hover:underline">{tr(["Rendre la course", "التخلي عن التوصيلة", "Give delivery back"], locale)}</button>}
    </section>
  );
}
