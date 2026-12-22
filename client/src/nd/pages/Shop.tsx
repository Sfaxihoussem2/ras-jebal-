import { FormEvent, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { CalendarDays, Info, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { useCart } from "@/lib/cart";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, btnGhost, btnPrimary, card, formatDate, inputCls } from "@/pages/directory/shared";
import { Icon } from "../Layout";
import { Skeleton } from "../listing";

/* Panier, commandes et réservations. */

export const money = (n: number | string, locale: Locale) => `${Number(n).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 3 })} ${locale === "ar" ? "د.ت" : "DT"}`;
type Tone = "wait" | "ok" | "bad" | "off";
const Pill = ({ label, tone }: { label: string; tone: Tone }) => <span className={`shrink-0 rounded-full px-3 py-0.5 text-[13px] font-bold ${{ wait: "bg-[#fef6e4] text-[#a15c07]", ok: "bg-[#e7f6ec] text-[#067647]", bad: "bg-[#fef3f2] text-[#b42318]", off: "bg-[#eef0f2] text-[#3a4249]" }[tone]}`}>{label}</span>;
const MARKET = { href: "/marketplace", label: ["Produits", "المنتجات", "Products"] as T3 };

/* --------------------------------- Panier --------------------------------- */
export function NdCart() {
  const cart = useCart(); const auth = useAuth(); const [, navigate] = useLocation(); const [checkout, setCheckout] = useState(false);
  const sync = trpc.commerce.syncCart.useMutation(); const create = trpc.commerce.createOrder.useMutation(); const busy = sync.isPending || create.isPending;
  const submit = async (e: FormEvent<HTMLFormElement>, locale: Locale) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) ?? "").trim();
    try {
      await sync.mutateAsync({ items: cart.items.map(i => ({ productId: i.productId, quantity: i.quantity })) });
      const r = await create.mutateAsync({ customerName: s("customerName"), phone: s("phone"), deliveryAddress: s("deliveryAddress"), deliveryInstructions: s("deliveryInstructions") || undefined, paymentMethod: "cash_on_delivery" });
      cart.clear(); navigate(`/commandes/${r.reference}`);
    } catch (error) { toast.error(error instanceof Error ? error.message : tr(["Commande impossible.", "تعذّر إرسال الطلب.", "Could not place the order."], locale)); }
  };
  const unpriced = cart.items.some(i => !i.price);
  return (
    <Shell>
      {({ locale }) => (
        <>
          <Hero title={tr(["Mon panier", "سلّتي", "My cart"], locale)} back={{ href: MARKET.href, label: tr(MARKET.label, locale) }} />
          {!cart.items.length ? <div className={`${card} flex flex-col items-center gap-3 !p-10 text-center`}><ShoppingBag size={30} className="text-[var(--nd-brand)]" aria-hidden /><p className="font-bold">{tr(["Votre panier est vide.", "سلّتك فارغة.", "Your cart is empty."], locale)}</p><Link href="/marketplace" className={btnPrimary}>{tr(["Voir les produits", "تصفّح المنتجات", "Browse products"], locale)}</Link></div> : (
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
              <div className="flex min-w-0 flex-col gap-5">
                <ul className="nd-card divide-y divide-[var(--nd-line-soft)]">{cart.items.map(i => <li key={i.productId} className="flex items-start gap-4 p-4">
                  <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-[var(--nd-field)]">{i.image ? <img src={i.image} alt="" className="size-full object-cover" /> : <Icon name="image" />}</span>
                  <div className="min-w-0 flex-1"><Link href={`/produits/${i.slug}`} className="font-bold hover:text-[var(--nd-brand)]"><bdi>{i.name}</bdi></Link><p className="text-[13px] text-[var(--nd-muted)]"><bdi>{i.storeName}</bdi></p><p className="font-bold text-[var(--nd-brand)]"><bdi>{i.price ?? tr(["Prix à confirmer", "السعر للتأكيد", "Price to confirm"], locale)}</bdi></p>
                    <div className="mt-2 flex items-center gap-2" dir="ltr"><button type="button" onClick={() => cart.update(i.productId, i.quantity - 1)} aria-label={tr([`Diminuer ${i.name}`, `إنقاص ${i.name}`, `Fewer ${i.name}`], locale)} className="grid size-9 place-items-center rounded-lg border border-[var(--nd-line)]"><Minus size={15} /></button><span aria-live="polite" className="w-8 text-center font-bold">{i.quantity}</span><button type="button" disabled={i.stock !== null && i.quantity >= i.stock} onClick={() => cart.update(i.productId, i.quantity + 1)} aria-label={tr([`Augmenter ${i.name}`, `زيادة ${i.name}`, `More ${i.name}`], locale)} className="grid size-9 place-items-center rounded-lg border border-[var(--nd-line)] disabled:opacity-40"><Plus size={15} /></button></div></div>
                  <button type="button" onClick={() => cart.remove(i.productId)} aria-label={tr([`Retirer ${i.name}`, `حذف ${i.name}`, `Remove ${i.name}`], locale)} className="grid size-9 place-items-center text-[var(--nd-danger)]"><Trash2 size={18} /></button>
                </li>)}</ul>
                {checkout && (auth.loading ? <Skeleton h="h-40" /> : !auth.isAuthenticated ? <LoginPrompt locale={locale} why={tr(["Connectez-vous pour commander. Votre panier est conservé.", "سجّل الدخول لإتمام الطلب. سلّتك محفوظة.", "Sign in to order. Your cart is kept."], locale)} /> : (
                  <form onSubmit={e => void submit(e, locale)} className={`${card} flex flex-col gap-4`}>
                    <h2 className="text-[20px] font-bold">{tr(["Livraison", "التوصيل", "Delivery"], locale)}</h2>
                    <div className="grid gap-4 sm:grid-cols-2"><Label text={tr(["Nom complet", "الاسم الكامل", "Full name"], locale)}><input name="customerName" required minLength={2} maxLength={160} autoComplete="name" defaultValue={auth.user?.name ?? ""} className={inputCls} /></Label><Label text={tr(["Téléphone", "رقم الهاتف", "Phone"], locale)}><input name="phone" required minLength={6} maxLength={80} inputMode="tel" autoComplete="tel" dir="ltr" className={inputCls} /></Label></div>
                    <Label text={tr(["Adresse de livraison", "عنوان التوصيل", "Delivery address"], locale)}><textarea name="deliveryAddress" required minLength={5} maxLength={2000} rows={2} autoComplete="street-address" className={`${inputCls} h-auto py-2`} /></Label>
                    <Label text={tr(["Instructions (facultatif)", "ملاحظات (اختياري)", "Instructions (optional)"], locale)}><textarea name="deliveryInstructions" maxLength={1000} rows={2} className={`${inputCls} h-auto py-2`} /></Label>
                    <p className="flex items-start gap-2 rounded-lg bg-[var(--nd-brand-soft)] p-3 text-[13.5px]"><Info size={16} className="mt-0.5 shrink-0 text-[var(--nd-brand)]" aria-hidden />{tr(["Vous payez à la livraison. Le prix et le stock sont revérifiés avant l'enregistrement.", "الدفع عند التسليم. يتم التحقق من السعر والمخزون قبل التسجيل.", "You pay on delivery. Price and stock are checked again before saving."], locale)}</p>
                    <button disabled={busy} className={`${btnPrimary} self-start`}>{busy ? "…" : tr(["Confirmer la commande", "تأكيد الطلب", "Confirm order"], locale)}</button>
                  </form>))}
              </div>
              <aside className={`${card} flex flex-col gap-3 lg:sticky lg:top-4`}><h2 className="text-[18px] font-bold">{tr(["Récapitulatif", "ملخّص الطلب", "Summary"], locale)}</h2><p className="flex justify-between text-[14px] text-[var(--nd-muted)]"><span>{tr(["Articles", "المنتجات", "Items"], locale)}</span><span>{cart.count}</span></p><p className="flex justify-between border-t border-[var(--nd-line)] pt-3 text-[18px] font-extrabold"><span>{tr(["Total", "المجموع", "Total"], locale)}</span><bdi className="text-[var(--nd-brand)]">{money(cart.subtotal, locale)}</bdi></p>{unpriced && <p className="text-[12.5px] text-[var(--nd-promo)]">{tr(["Certains articles n'ont pas de prix affiché.", "بعض المنتجات بدون سعر معلن.", "Some items have no listed price."], locale)}</p>}{!checkout && <button type="button" onClick={() => setCheckout(true)} className={btnPrimary}>{tr(["Passer la commande", "إتمام الطلب", "Checkout"], locale)}</button>}<button type="button" onClick={() => { if (confirm(tr(["Vider le panier ?", "إفراغ السلّة؟", "Empty the cart?"], locale))) { cart.clear(); setCheckout(false); } }} className="nd-link text-[14px]">{tr(["Vider le panier", "إفراغ السلّة", "Empty cart"], locale)}</button></aside>
            </div>
          )}
        </>
      )}
    </Shell>
  );
}

/* -------------------------------- Commandes -------------------------------- */
export const ORDER: Record<string, [T3, Tone]> = { pending: [["En attente", "في الانتظار", "Pending"], "wait"], confirmed: [["Confirmée", "مؤكّد", "Confirmed"], "ok"], processing: [["En préparation", "قيد التحضير", "Being prepared"], "wait"], shipped: [["En livraison", "قيد التوصيل", "On its way"], "ok"], delivered: [["Livrée", "تم التسليم", "Delivered"], "ok"], cancelled: [["Annulée", "ملغى", "Cancelled"], "bad"] };
export const OrderPill = ({ status, locale }: { status: string; locale: Locale }) => { const s = ORDER[status]; return <Pill label={s ? tr(s[0], locale) : status} tone={s?.[1] ?? "off"} />; };

export function NdOrders() {
  const [, params] = useRoute("/commandes/:reference"); const reference = params?.reference; const auth = useAuth();
  const list = trpc.commerce.orders.useQuery(undefined, { enabled: auth.isAuthenticated && !reference });
  const detail = trpc.commerce.orderByReference.useQuery({ reference: reference ?? "" }, { enabled: auth.isAuthenticated && Boolean(reference), retry: false });
  const TITLE: T3 = ["Mes commandes", "طلباتي", "My orders"];
  return (
    <Shell>
      {({ locale }) => {
        const d = detail.data; const waiting = auth.loading || (reference ? detail.isLoading : list.isLoading);
        return (
          <>
            <Hero title={reference ? tr(["Ma commande", "طلبي", "My order"], locale) : tr(TITLE, locale)} back={reference ? { href: "/commandes", label: tr(TITLE, locale) } : { href: "/compte", label: tr(["Mon compte", "حسابي", "My account"], locale) }} />
            {!auth.loading && !auth.isAuthenticated ? <LoginPrompt locale={locale} /> : waiting ? <Skeleton h="h-48" /> : reference ? (d ? (
              <section className={`${card} max-w-3xl`}>
                <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold">{tr(["Référence", "المرجع", "Reference"], locale)} <span dir="ltr">{d.order.reference}</span></p><p className="text-[13.5px] text-[var(--nd-muted)]">{formatDate(d.order.createdAt, locale)}</p></div><OrderPill status={d.order.status} locale={locale} /></div>
                <ul className="mt-4 divide-y divide-[var(--nd-line-soft)] border-y border-[var(--nd-line)]">{d.items.map(i => <li key={i.id} className="flex justify-between gap-3 py-3"><span><bdi>{i.productName}</bdi> <span className="text-[var(--nd-muted)]" dir="ltr">× {i.quantity}</span></span><strong><bdi>{money(i.lineTotal, locale)}</bdi></strong></li>)}</ul>
                <p className="mt-4 flex justify-between text-[19px] font-extrabold"><span>{tr(["Total à la livraison", "المجموع عند التسليم", "Total on delivery"], locale)}</span><bdi className="text-[var(--nd-brand)]">{money(d.order.total, locale)}</bdi></p>
              </section>) : <Empty text={tr(["Commande introuvable.", "الطلب غير موجود.", "Order not found."], locale)} />)
              : list.data?.items.length ? <ul className="flex max-w-3xl flex-col gap-3">{list.data.items.map(o => <li key={o.id}><Link href={`/commandes/${o.reference}`} className={`${card} flex flex-wrap items-center justify-between gap-3 hover:border-[var(--nd-brand)]`}><span><strong dir="ltr">{o.reference}</strong><span className="block text-[13px] text-[var(--nd-muted)]">{formatDate(o.createdAt, locale)}</span></span><span className="flex items-center gap-3"><bdi className="font-bold">{money(o.total, locale)}</bdi><OrderPill status={o.status} locale={locale} /></span></Link></li>)}</ul>
              : <Empty text={list.isError ? tr(["Commandes indisponibles pour le moment.", "الطلبات غير متاحة حاليًا.", "Orders unavailable right now."], locale) : tr(["Aucune commande.", "لا توجد طلبات.", "No orders yet."], locale)} />}
          </>
        );
      }}
    </Shell>
  );
}

/* ------------------------------- Réservations ------------------------------- */
export const RESERVATION: Record<string, [T3, Tone]> = { pending: [["En attente", "في الانتظار", "Pending"], "wait"], confirmed: [["Confirmée", "مؤكّد", "Confirmed"], "ok"], rejected: [["Refusée", "مرفوض", "Rejected"], "bad"], cancelled: [["Annulée", "ملغى", "Cancelled"], "off"] };
export const ReservationPill = ({ status, locale }: { status: string; locale: Locale }) => { const s = RESERVATION[status]; return <Pill label={s ? tr(s[0], locale) : status} tone={s?.[1] ?? "off"} />; };

export function NdReservations() {
  const auth = useAuth(); const utils = trpc.useUtils();
  const query = trpc.reservations.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const cancel = trpc.reservations.cancel.useMutation({ onSuccess: () => { void utils.reservations.mine.invalidate(); }, onError: e => { toast.error(e.message); } });
  return (
    <Shell>
      {({ locale }) => (
        <>
          <Hero title={tr(["Mes réservations", "حجوزاتي", "My reservations"], locale)} intro={tr(["Vos demandes de table et leurs réponses.", "طلبات حجز الطاولات والردود عليها.", "Your table requests and their answers."], locale)} back={{ href: "/compte", label: tr(["Mon compte", "حسابي", "My account"], locale) }} />
          {!auth.loading && !auth.isAuthenticated ? <LoginPrompt locale={locale} /> : auth.loading || query.isLoading ? <Skeleton h="h-40" /> : query.data?.items.length ? <ul className="flex max-w-3xl flex-col gap-3">{query.data.items.map(r => <li key={r.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold"><bdi>{r.businessName}</bdi></h2><p className="flex flex-wrap items-center gap-x-2 text-[14px] text-[var(--nd-muted)]"><CalendarDays size={15} aria-hidden />{formatDate(r.reservationDate, locale)} · <span dir="ltr">{r.reservationTime}</span> · {tr([`${r.numberOfPeople} pers.`, `${r.numberOfPeople} أشخاص`, `${r.numberOfPeople} guests`], locale)}</p><p className="text-[12.5px] text-[var(--nd-placeholder)]" dir="ltr">{r.reservationReference}</p></div><ReservationPill status={r.status} locale={locale} /></div>
            {r.rejectionReason && <p className="mt-3 rounded-lg bg-[#fef3f2] p-3 text-[14px] text-[#b42318]">{tr(["Motif :", "السبب:", "Reason:"], locale)} <bdi>{r.rejectionReason}</bdi></p>}
            {r.moderatorNotes && <p className="mt-3 rounded-lg bg-[var(--nd-brand-soft)] p-3 text-[14px]"><bdi>{r.moderatorNotes}</bdi></p>}
            {r.status === "pending" && <button type="button" disabled={cancel.isPending} onClick={() => { if (confirm(tr(["Annuler cette demande ?", "إلغاء هذا الطلب؟", "Cancel this request?"], locale))) cancel.mutate({ id: r.id }); }} className={`${btnGhost} mt-3 !text-[var(--nd-danger)]`}>{tr(["Annuler la demande", "إلغاء الطلب", "Cancel request"], locale)}</button>}
          </li>)}</ul> : <Empty text={query.isError ? tr(["Réservations indisponibles pour le moment.", "الحجوزات غير متاحة حاليًا.", "Reservations unavailable right now."], locale) : tr(["Aucune réservation.", "لا توجد حجوزات.", "No reservations."], locale)} />}
        </>
      )}
    </Shell>
  );
}
