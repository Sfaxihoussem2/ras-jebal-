import { FormEvent, useEffect, useRef, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { STORE_KINDS, type OptionGroup, type StoreKind, type WeekHours } from "@shared/delivery";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, card, inputCls } from "@/pages/directory/shared";
import { Skeleton } from "../listing";
import { TileMap } from "../TileMap";
import { Badge, DAYS, Dish, DishPhoto, KINDS, Modal, PartnerStore, ORDER_STATUS, PART_STATUS, clock, dt, orderTone, partTone } from "./lib";

/* Espace établissement (restaurant ou pâtisserie) : commandes à préparer, carte, horaires et suppléments. */

type Tab = "orders" | "menu" | "settings";
const KEY = "rj-delivery-store";

export function PartnerSpace() {
  const auth = useAuth(); const stores = trpc.delivery.partner.stores.useQuery(undefined, { enabled: auth.isAuthenticated });
  const [chosen, setChosen] = useState(() => Number(localStorage.getItem(KEY)) || 0); const [tab, setTab] = useState<Tab>("orders"); const [adding, setAdding] = useState(false);
  const store = stores.data?.find(s => s.id === chosen) ?? stores.data?.[0];
  return (
    <Shell>
      {({ locale }) => (
        <>
          <Hero title={store && !adding ? store.name : tr(["Espace établissement", "فضاء المحل", "Business space"], locale)} back={{ href: "/restaurants-et-cafes", label: tr(["Livraison", "التوصيل", "Delivery"], locale) }} />
          {!auth.loading && !auth.isAuthenticated ? <><LoginPrompt locale={locale} why={tr(["Connectez-vous ou créez un compte pour gérer votre établissement.", "سجّل الدخول أو أنشئ حسابًا لإدارة محلك.", "Sign in or create an account to manage your business."], locale)} /><p className="mt-3 text-center"><a href="/inscription?next=/restaurants-et-cafes/etablissement" className="nd-link">{tr(["Créer un compte", "إنشاء حساب", "Create an account"], locale)}</a></p></> : auth.loading || stores.isLoading ? <Skeleton h="h-64" /> : !store || adding ? <Apply locale={locale} onDone={() => setAdding(false)} cancel={store && (() => setAdding(false))} /> : (
            <>
              <div className="mb-6 flex flex-wrap items-center gap-3">
                {(stores.data?.length ?? 0) > 1 && <select aria-label={tr(["Établissement", "المحل", "Business"], locale)} value={store.id} onChange={e => { setChosen(Number(e.target.value)); localStorage.setItem(KEY, e.target.value); }} className="nd-input !h-10 !w-auto">{stores.data!.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
                <div role="group" aria-label={tr(["Rubriques", "الأقسام", "Sections"], locale)} className="flex flex-wrap gap-2">{([["orders", ["Commandes", "الطلبات", "Orders"]], ["menu", ["Carte", "القائمة", "Menu"]], ["settings", ["Réglages", "الإعدادات", "Settings"]]] as [Tab, T3][]).map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className="nd-chip !bg-white aria-pressed:!bg-[var(--nd-brand)]">{tr(l, locale)}</button>)}</div>
                <button type="button" onClick={() => setAdding(true)} className="nd-link ms-auto text-[14px]">{tr(["Ajouter un établissement", "إضافة محل", "Add a business"], locale)}</button>
              </div>
              {store.status !== "approved" && <p role="status" className="mb-5 rounded-[10px] bg-[#fef6e4] p-3 text-[14.5px] font-semibold text-[#8a4b05]">{store.status === "pending" ? tr(["En attente de validation par l'administration. Préparez votre carte en attendant.", "في انتظار موافقة الإدارة. حضّر قائمتك في الأثناء.", "Awaiting admin approval. Prepare your menu in the meantime."], locale) : tr(["Établissement suspendu. Contactez l'administration.", "المحل موقوف. اتصل بالإدارة.", "Business suspended. Contact the admin team."], locale)}</p>}
              {tab === "orders" ? <Orders key={store.id} storeId={store.id} accepting={store.accepting} open={store.open} locale={locale} /> : tab === "menu" ? <MenuEditor key={store.id} storeId={store.id} locale={locale} /> : <Settings key={store.id} store={store} locale={locale} />}
            </>
          )}
        </>
      )}
    </Shell>
  );
}

const tel = { type: "tel", required: true, pattern: "\\+?[0-9 \\(\\)\\-]{8,20}", dir: "ltr" as const };

function Apply({ locale, onDone, cancel }: { locale: Locale; onDone: () => void; cancel?: () => void }) {
  const utils = trpc.useUtils(); const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null);
  const apply = trpc.delivery.partner.join.useMutation({ onSuccess: () => { void utils.delivery.partner.stores.invalidate(); toast.success(tr(["Demande envoyée", "تم إرسال الطلب", "Request sent"], locale)); onDone(); }, onError: e => { toast.error(e.message); } });
  return (
    <form className={`${card} flex max-w-2xl flex-col gap-4`} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) ?? "").trim(); apply.mutate({ name: s("name"), kind: s("kind") as StoreKind, tagline: s("tagline") || undefined, phone: s("phone"), address: s("address"), ...(point ?? {}) }); }}>
      <h2 className="text-[20px] font-bold">{tr(["Inscrire un établissement", "تسجيل محل", "Register a business"], locale)}</h2>
      <fieldset><legend className="nd-label mb-2">{tr(["Activité", "النشاط", "Activity"], locale)}</legend><div className="grid grid-cols-2 gap-2">{STORE_KINDS.map((k, i) => <label key={k} className="flex h-12 cursor-pointer items-center justify-center rounded-[10px] border-[1.5px] border-[var(--nd-line)] font-semibold has-[:checked]:border-[var(--nd-brand)] has-[:checked]:bg-[var(--nd-brand-soft)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2"><input type="radio" name="kind" value={k} defaultChecked={!i} className="sr-only" />{tr(KINDS[k], locale)}</label>)}</div></fieldset>
      <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} maxLength={160} className={inputCls} /></Label>
      <Label text={tr(["Spécialités (facultatif)", "الاختصاصات (اختياري)", "Specialities (optional)"], locale)}><input name="tagline" maxLength={200} className={inputCls} /></Label>
      <Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" {...tel} className={inputCls} /></Label>
      <Label text={tr(["Adresse", "العنوان", "Address"], locale)}><input name="address" required minLength={3} maxLength={300} className={inputCls} /></Label>
      <div><p className="nd-label mb-2">{tr(["Touchez la carte pour situer l'entrée", "المس الخريطة لتحديد المدخل", "Tap the map to mark the entrance"], locale)}</p><TileMap locale={locale} className="h-56" onPick={setPoint} pins={point ? [{ id: Math.round((point.lat + point.lng) * 1e5), ...point, label: tr(["Entrée", "المدخل", "Entrance"], locale) }] : []} /></div>
      <div className="flex gap-3"><button disabled={apply.isPending} className="nd-btn">{tr(["Envoyer la demande", "إرسال الطلب", "Send request"], locale)}</button>{cancel && <button type="button" onClick={cancel} className="nd-btn nd-btn--outline">{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button>}</div>
    </form>
  );
}

function Orders({ storeId, accepting, open, locale }: { storeId: number; accepting: boolean; open: boolean; locale: Locale }) {
  const utils = trpc.useUtils(); const board = trpc.delivery.partner.board.useQuery({ storeId }, { refetchInterval: 8_000 }); const onError = (e: { message: string }) => { toast.error(e.message); };
  const act = trpc.delivery.partner.setPart.useMutation({ onSettled: () => void utils.delivery.partner.board.invalidate(), onError });
  const pause = trpc.delivery.partner.saveStore.useMutation({ onSettled: () => void utils.delivery.partner.stores.invalidate(), onError });
  const seen = useRef<Set<number> | null>(null);
  useEffect(() => { const list = board.data?.active; if (!list) return; if (list.some(o => o.part.status === "new" && seen.current && !seen.current.has(o.part.id))) { toast(tr(["Nouvelle commande", "طلب جديد", "New order"], locale)); navigator.vibrate?.([200, 100, 200]); } seen.current = new Set(list.map(o => o.part.id)); }, [board.data?.active, locale]);
  if (board.isLoading) return <Skeleton h="h-64" />; if (!board.data) return <Empty text={tr(["Commandes indisponibles pour le moment.", "الطلبات غير متاحة حاليًا.", "Orders unavailable right now."], locale)} />;
  const { active, past, today } = board.data;
  return (
    <div className="flex flex-col gap-6">
      <div className={`${card} flex flex-wrap items-center justify-between gap-4`}><label className="flex cursor-pointer items-center gap-3 font-bold"><input type="checkbox" role="switch" className="nd-switch" checked={accepting} disabled={pause.isPending} onChange={e => pause.mutate({ storeId, data: { accepting: e.target.checked } })} />{accepting ? tr(["Nous prenons des commandes", "نستقبل الطلبات", "Taking orders"], locale) : tr(["En pause", "متوقف مؤقتًا", "Paused"], locale)}{accepting && !open && <span className="text-[14px] font-normal text-[var(--nd-muted)]">{tr(["(hors horaires)", "(خارج الأوقات)", "(outside hours)"], locale)}</span>}</label><p className="text-[15px]">{tr(["Aujourd'hui :", "اليوم:", "Today:"], locale)} <strong>{today.count}</strong> · <bdi className="font-bold text-[var(--nd-brand)]">{dt(today.sales, locale)}</bdi></p></div>
      {!active.length ? <Empty text={tr(["Aucune commande à préparer. Cette page se met à jour seule.", "لا توجد طلبات للتحضير. تتحدّث الصفحة تلقائيًا.", "Nothing to prepare. This page updates itself."], locale)} /> : <ul className="grid gap-4 lg:grid-cols-2">{active.map(o => <li key={o.part.id} className={`nd-card flex flex-col gap-3 p-5 ${o.part.status === "new" ? "!border-2 !border-[var(--nd-promo)]" : ""}`}>
        <div className="flex items-start justify-between gap-3"><div><h3 className="text-[18px] font-extrabold"><bdi>{o.customer}</bdi></h3><p className="text-[13px] text-[var(--nd-muted)]"><span dir="ltr">{o.reference}</span> · {clock(o.createdAt, locale)}</p></div><Badge tone={partTone(o.part.status)}>{tr(PART_STATUS[o.part.status], locale)}</Badge></div>
        <ul className="divide-y divide-[var(--nd-line-soft)]">{o.part.lines.map(l => <li key={l.id} className="py-2.5"><span className="flex justify-between gap-3 text-[16px] font-bold"><span><span dir="ltr">{l.quantity} ×</span> <bdi>{l.name}</bdi></span></span>{l.extras.length > 0 && <p className="text-[14.5px]">+ <bdi>{l.extras.join(", ")}</bdi></p>}{l.removed.length > 0 && <p className="text-[14.5px] font-bold text-[var(--nd-danger)]">{tr(["SANS", "بدون", "NO"], locale)} <bdi>{l.removed.join(", ")}</bdi></p>}{l.note && <p className="mt-1 rounded-lg bg-[#fef6e4] p-2 text-[14px]"><bdi>{l.note}</bdi></p>}</li>)}</ul>
        <p className="flex justify-between text-[15px]"><span>{o.courier ? <>{tr(["Livreur :", "الموصّل:", "Courier:"], locale)} <a href={`tel:${o.courier.phone.replace(/\s/g, "")}`} className="nd-link"><bdi>{o.courier.name}</bdi></a></> : tr(["Livreur en recherche", "البحث عن موصّل", "Finding a courier"], locale)}</span><bdi className="font-extrabold">{dt(o.part.subtotal, locale)}</bdi></p>
        {(o.part.status === "new" || o.part.status === "accepted") && <div className="mt-auto flex flex-wrap gap-2"><button type="button" disabled={act.isPending} onClick={() => act.mutate({ partId: o.part.id, status: o.part.status === "new" ? "accepted" : "ready" })} className="nd-btn flex-1">{o.part.status === "new" ? tr(["Accepter et préparer", "قبول وتحضير", "Accept and prepare"], locale) : tr(["C'est prêt", "جاهز", "Ready"], locale)}</button><button type="button" disabled={act.isPending} onClick={() => { const reason = prompt(tr(["Motif du refus (envoyé au client) :", "سبب الرفض (يُرسل إلى الحريف):", "Reason for declining (sent to the customer):"], locale))?.trim(); if (reason) act.mutate({ partId: o.part.id, status: "rejected", reason: reason.slice(0, 200) }); }} className="nd-btn nd-btn--outline !border-[var(--nd-danger)] !text-[var(--nd-danger)]">{tr(["Refuser", "رفض", "Decline"], locale)}</button></div>}
      </li>)}</ul>}
      {past.length > 0 && <section><h2 className="mb-3 text-[18px] font-bold">{tr(["Commandes passées", "الطلبات السابقة", "Past orders"], locale)}</h2><ul className="nd-card divide-y divide-[var(--nd-line-soft)] px-4">{past.map(o => <li key={o.part.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[14.5px]"><span><span dir="ltr">{o.reference}</span> · <bdi>{o.customer}</bdi></span><span className="flex items-center gap-3"><bdi>{dt(o.part.subtotal, locale)}</bdi>{o.part.status === "rejected" ? <Badge tone="bad">{tr(PART_STATUS.rejected, locale)}</Badge> : <Badge tone={orderTone(o.status)}>{tr(ORDER_STATUS[o.status], locale)}</Badge>}</span></li>)}</ul></section>}
    </div>
  );
}

/* ------------------------------------ Carte ------------------------------------ */
const toBase64 = (file: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => no(r.error); r.readAsDataURL(file); });
function MenuEditor({ storeId, locale }: { storeId: number; locale: Locale }) {
  const utils = trpc.useUtils(); const items = trpc.delivery.partner.items.useQuery({ storeId }); const [editing, setEditing] = useState<Dish | "new" | null>(null); const [busy, setBusy] = useState(false);
  const refresh = () => { void utils.delivery.partner.items.invalidate(); void utils.delivery.store.invalidate(); }; const onError = (e: { message: string }) => { toast.error(e.message); };
  const save = trpc.delivery.partner.saveItem.useMutation({ onSuccess: refresh, onError }); const remove = trpc.delivery.partner.deleteItem.useMutation({ onSuccess: refresh, onError }); const upload = trpc.immobilier.uploadImage.useMutation();
  const plain = (i: Dish) => ({ id: i.id, section: i.section, name: i.name, ingredients: i.ingredients, price: i.price, image: i.image ?? undefined, popular: Boolean(i.popular), available: Boolean(i.available) });
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) ?? "").trim(); const old = editing === "new" ? null : editing; const file = f.get("photo") as File | null; let image = old?.image ?? undefined;
    const price = Number(s("price").replace(",", ".")); if (!(price > 0)) { toast.error(tr(["Prix incorrect.", "سعر غير صحيح.", "Invalid price."], locale)); return; }
    setBusy(true);
    try {
      if (file?.size) { if (file.size > 5 * 1024 * 1024) { toast.error(tr(["Photo de 5 Mo maximum.", "صورة 5 ميغا كحد أقصى.", "Photo of 5 MB at most."], locale)); return; } try { image = (await upload.mutateAsync({ data: await toBase64(file), contentType: file.type as "image/jpeg" })).url; } catch { toast.error(tr(["L'envoi de la photo a échoué.", "فشل إرسال الصورة.", "Photo upload failed."], locale)); return; } }
      await save.mutateAsync({ storeId, item: { id: old?.id, section: s("section"), name: s("name"), ingredients: s("ingredients").split(",").map(x => x.trim()).filter(Boolean), price, image, popular: f.get("popular") === "on", available: f.get("available") === "on" } }); setEditing(null);
    } catch { /* message déjà affiché */ } finally { setBusy(false); }
  };
  if (items.isLoading) return <Skeleton />;
  const list = items.data ?? []; const sections = Array.from(new Set(list.map(i => i.section))); const e = editing === "new" ? null : editing;
  return (
    <>
      <button type="button" onClick={() => setEditing("new")} className="nd-btn nd-btn--m mb-5"><Plus size={17} aria-hidden />{tr(["Ajouter un article", "إضافة عنصر", "Add an item"], locale)}</button>
      {!list.length && <Empty text={tr(["Votre carte est vide.", "قائمتك فارغة.", "Your menu is empty."], locale)} />}
      <div className="flex flex-col gap-7">{sections.map(sec => <section key={sec}><h2 className="mb-2 text-[18px] font-bold"><bdi>{sec}</bdi></h2><ul className="nd-card divide-y divide-[var(--nd-line-soft)]">{list.filter(i => i.section === sec).map(i => <li key={i.id} className="flex flex-wrap items-center gap-3 p-3"><DishPhoto src={i.image} className="size-14 shrink-0 rounded-lg" /><span className="min-w-[140px] flex-1"><bdi className="block font-semibold">{i.name}</bdi><bdi className="text-[14px] font-bold text-[var(--nd-brand)]">{dt(i.price, locale)}</bdi></span><input type="checkbox" role="switch" className="nd-switch" checked={Boolean(i.available)} disabled={save.isPending} onChange={() => save.mutate({ storeId, item: { ...plain(i), available: !i.available } })} aria-label={tr([`${i.name} disponible`, `${i.name} متوفر`, `${i.name} available`], locale)} /><button type="button" onClick={() => setEditing(i)} aria-label={tr([`Modifier ${i.name}`, `تعديل ${i.name}`, `Edit ${i.name}`], locale)} className="grid size-10 place-items-center text-[var(--nd-brand)]"><Pencil size={17} /></button><button type="button" onClick={() => { if (confirm(tr([`Supprimer « ${i.name} » ?`, `حذف « ${i.name} »؟`, `Delete “${i.name}”?`], locale))) remove.mutate({ storeId, id: i.id }); }} aria-label={tr([`Supprimer ${i.name}`, `حذف ${i.name}`, `Delete ${i.name}`], locale)} className="grid size-10 place-items-center text-[var(--nd-danger)]"><Trash2 size={17} /></button></li>)}</ul></section>)}</div>
      {editing && <Modal title={e ? e.name : tr(["Nouvel article", "عنصر جديد", "New item"], locale)} onClose={() => setEditing(null)} locale={locale} footer={<button form="rj-dish" disabled={busy} className="nd-btn w-full">{busy ? "…" : tr(["Enregistrer", "حفظ", "Save"], locale)}</button>}>
        <form id="rj-dish" onSubmit={ev => void submit(ev)} className="flex flex-col gap-4">
          <div className="flex items-center gap-4"><DishPhoto src={e?.image ?? null} className="size-24 shrink-0 rounded-xl" /><Label text={tr(["Photo de votre plat (JPG, PNG, WebP)", "صورة طبقك (JPG, PNG, WebP)", "Photo of your dish (JPG, PNG, WebP)"], locale)}><span className="flex items-center gap-2"><ImagePlus size={18} aria-hidden /><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="w-full text-[13px]" /></span></Label></div>
          <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} maxLength={160} defaultValue={e?.name} className={inputCls} /></Label>
          <div className="grid gap-4 sm:grid-cols-2"><Label text={tr(["Rubrique", "القسم", "Section"], locale)}><input name="section" required minLength={2} maxLength={80} list="rj-sections" defaultValue={e?.section} className={inputCls} /></Label><datalist id="rj-sections">{sections.map(x => <option key={x} value={x} />)}</datalist><Label text={tr(["Prix (DT)", "السعر (د.ت)", "Price (DT)"], locale)}><input name="price" required inputMode="decimal" defaultValue={e ? e.price.toFixed(3).replace(".", ",") : ""} dir="ltr" className={inputCls} /></Label></div>
          <Label text={tr(["Ingrédients, séparés par des virgules", "المكوّنات، مفصولة بفواصل", "Ingredients, separated by commas"], locale)}><textarea name="ingredients" rows={3} maxLength={1500} defaultValue={e?.ingredients.join(", ")} className={`${inputCls} h-auto py-2`} /></Label>
          <label className="flex items-center justify-between font-semibold">{tr(["Disponible", "متوفر", "Available"], locale)}<input name="available" type="checkbox" role="switch" className="nd-switch" defaultChecked={e ? Boolean(e.available) : true} /></label><label className="flex items-center justify-between font-semibold">{tr(["Mettre en avant", "إبراز", "Feature"], locale)}<input name="popular" type="checkbox" role="switch" className="nd-switch" defaultChecked={Boolean(e?.popular)} /></label>
        </form></Modal>}
    </>
  );
}

/* ----------------------------------- Réglages ----------------------------------- */
const newId = () => Math.random().toString(36).slice(2, 9);
function Settings({ store, locale }: { store: PartnerStore; locale: Locale }) {
  const utils = trpc.useUtils(); const [hours, setHours] = useState<WeekHours>(store.hours); const [groups, setGroups] = useState<OptionGroup[]>(store.options); const [point, setPoint] = useState(store.point); const items = trpc.delivery.partner.items.useQuery({ storeId: store.id }); const sections = Array.from(new Set((items.data ?? []).map(i => i.section)));
  const save = trpc.delivery.partner.saveStore.useMutation({ onSuccess: () => { void utils.delivery.partner.stores.invalidate(); void utils.delivery.store.invalidate(); toast.success(tr(["Enregistré", "تم الحفظ", "Saved"], locale)); }, onError: e => { toast.error(e.message); } });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) ?? "").trim(); save.mutate({ storeId: store.id, data: { phone: s("phone"), address: s("address"), tagline: s("tagline"), prepMin: Number(s("prepMin")), prepMax: Number(s("prepMax")), hours, options: groups.filter(g => g.choices.length), ...(point ?? {}) } }); };
  const edit = (id: string, patch: Partial<OptionGroup>) => setGroups(groups.map(g => (g.id === id ? { ...g, ...patch } : g))); const small = "nd-input !h-10";
  return (
    <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-2">
      <section className={`${card} flex flex-col gap-4`}><h2 className="text-[18px] font-bold">{tr(["Informations", "المعلومات", "Details"], locale)}</h2>
        <Label text={tr(["Spécialités", "الاختصاصات", "Specialities"], locale)}><input name="tagline" maxLength={200} defaultValue={store.tagline ?? ""} className={inputCls} /></Label><Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" {...tel} defaultValue={store.phone ?? ""} className={inputCls} /></Label><Label text={tr(["Adresse", "العنوان", "Address"], locale)}><input name="address" required minLength={3} maxLength={300} defaultValue={store.address ?? ""} className={inputCls} /></Label>
        <div className="grid grid-cols-2 gap-4"><Label text={tr(["Délai minimum (min)", "أقل مدة (دق)", "Minimum time (min)"], locale)}><input name="prepMin" type="number" min={5} max={180} required defaultValue={store.prepMin} className={inputCls} /></Label><Label text={tr(["Délai maximum (min)", "أقصى مدة (دق)", "Maximum time (min)"], locale)}><input name="prepMax" type="number" min={5} max={240} required defaultValue={store.prepMax} className={inputCls} /></Label></div>
        <div><p className="nd-label mb-2">{tr(["Position sur la carte (pour le livreur)", "الموقع على الخريطة (للموصّل)", "Map position (for the courier)"], locale)}</p><TileMap locale={locale} className="h-52" onPick={setPoint} pins={point ? [{ id: Math.round((point.lat + point.lng) * 1e5), ...point, label: store.name }] : []} /></div></section>
      <section className={`${card} flex flex-col gap-2`}><h2 className="text-[18px] font-bold">{tr(["Horaires", "الأوقات", "Hours"], locale)}</h2>{DAYS.map((d, i) => { const h = hours[i]; const set = (v: WeekHours[number]) => setHours(hours.map((x, n) => (n === i ? v : x))); return <div key={d[0]} className="flex min-h-11 flex-wrap items-center gap-3"><label className="flex w-36 items-center gap-3 font-semibold"><input type="checkbox" role="switch" className="nd-switch" checked={Boolean(h)} onChange={e => set(e.target.checked ? ["11:00", "22:00"] : null)} />{tr(d, locale)}</label>{h ? <span dir="ltr" className="flex items-center gap-2"><input type="time" required aria-label={tr([`Ouverture ${d[0]}`, `فتح ${d[1]}`, `${d[2]} opening`], locale)} value={h[0]} onChange={e => set([e.target.value, h[1]])} className={`${small} !w-28`} />–<input type="time" required aria-label={tr([`Fermeture ${d[0]}`, `إغلاق ${d[1]}`, `${d[2]} closing`], locale)} value={h[1]} onChange={e => set([h[0], e.target.value])} className={`${small} !w-28`} /></span> : <span className="text-[var(--nd-muted)]">{tr(["Fermé", "مغلق", "Closed"], locale)}</span>}</div>; })}</section>
      <section className={`${card} flex flex-col gap-4 lg:col-span-2`}><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-[18px] font-bold">{tr(["Suppléments et choix", "الإضافات والاختيارات", "Extras and choices"], locale)}</h2><button type="button" onClick={() => setGroups([...groups, { id: newId(), name: "", min: 0, max: 1, sections: [], choices: [{ id: newId(), name: "", price: 0 }] }])} className="nd-btn nd-btn--m nd-btn--soft"><Plus size={16} aria-hidden />{tr(["Ajouter un groupe", "إضافة مجموعة", "Add a group"], locale)}</button></div>
        {groups.map(g => <fieldset key={g.id} className="flex flex-col gap-3 rounded-xl border border-[var(--nd-line)] p-4"><div className="flex flex-wrap items-end gap-3"><label className="min-w-[180px] flex-1"><span className="nd-label">{tr(["Nom du groupe", "اسم المجموعة", "Group name"], locale)}</span><input required maxLength={80} value={g.name} onChange={e => edit(g.id, { name: e.target.value })} className={small} /></label><label className="w-24"><span className="nd-label">{tr(["Minimum", "الأدنى", "Minimum"], locale)}</span><input type="number" min={0} max={10} value={g.min} onChange={e => edit(g.id, { min: Number(e.target.value) })} className={small} /></label><label className="w-24"><span className="nd-label">{tr(["Maximum", "الأقصى", "Maximum"], locale)}</span><input type="number" min={1} max={20} value={g.max} onChange={e => edit(g.id, { max: Number(e.target.value) })} className={small} /></label><button type="button" onClick={() => setGroups(groups.filter(x => x.id !== g.id))} className="min-h-10 text-[14px] font-semibold text-[var(--nd-danger)] hover:underline">{tr(["Supprimer le groupe", "حذف المجموعة", "Delete group"], locale)}</button></div>
          {sections.length > 0 && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px]"><span className="font-semibold">{tr(["Rubriques (aucune = toutes) :", "الأقسام (بدون = الكل):", "Sections (none = all):"], locale)}</span>{sections.map(x => <label key={x} className="flex min-h-9 items-center gap-2"><input type="checkbox" className="nd-check" checked={g.sections.includes(x)} onChange={e => edit(g.id, { sections: e.target.checked ? [...g.sections, x] : g.sections.filter(y => y !== x) })} /><bdi>{x}</bdi></label>)}</div>}
          {g.choices.map(c => { const set = (p: Partial<typeof c>) => edit(g.id, { choices: g.choices.map(x => (x.id === c.id ? { ...x, ...p } : x)) }); return <div key={c.id} className="flex items-center gap-2"><input required maxLength={80} aria-label={tr(["Choix", "الاختيار", "Choice"], locale)} placeholder={tr(["Fromage", "جبن", "Cheese"], locale)} value={c.name} onChange={e => set({ name: e.target.value })} className={`${small} flex-1`} /><input type="number" step="0.1" min={0} max={1000} aria-label={tr(["Prix en DT", "السعر بالدينار", "Price in DT"], locale)} value={c.price} onChange={e => set({ price: Number(e.target.value) })} className={`${small} !w-24`} dir="ltr" /><button type="button" disabled={g.choices.length === 1} onClick={() => edit(g.id, { choices: g.choices.filter(x => x.id !== c.id) })} aria-label={tr([`Retirer ${c.name}`, `حذف ${c.name}`, `Remove ${c.name}`], locale)} className="grid size-10 place-items-center text-[var(--nd-danger)] disabled:opacity-30"><Trash2 size={16} /></button></div>; })}
          <button type="button" onClick={() => edit(g.id, { choices: [...g.choices, { id: newId(), name: "", price: 0 }] })} className="nd-link self-start text-[14px]">{tr(["Ajouter un choix", "إضافة اختيار", "Add a choice"], locale)}</button></fieldset>)}</section>
      <button disabled={save.isPending} className="nd-btn lg:col-span-2 lg:justify-self-start">{save.isPending ? "…" : tr(["Enregistrer les réglages", "حفظ الإعدادات", "Save settings"], locale)}</button>
    </form>
  );
}
