import { ChangeEvent, FormEvent, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { ArrowDown, ArrowUp, Copy, Download, ExternalLink, Printer, RefreshCw, Trash2 } from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import { toast } from "sonner";
import type { AppRouter } from "../../../../server/routers";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { Empty, Label, btnGhost, btnPrimary, card, formatDate, inputCls } from "../directory/shared";
import { Avatar, brandStyle, minutes, shrinkImage, useQr } from "./common";

export type QueueData = inferRouterOutputs<AppRouter>["salon"]["queue"];
export type PanelProps = { entryId: number; locale: Locale; data: QueueData; refresh: () => void };
type Slide = inferRouterOutputs<AppRouter>["salon"]["slides"][number];

const h2 = "text-lg font-extrabold";
const saved = (locale: Locale) => toast.success(tr(["Enregistré", "تم الحفظ", "Saved"], locale));
const showError = (e: { message: string }) => { toast.error(e.message); };

async function pickImage(event: ChangeEvent<HTMLInputElement>, maxSide: number, locale: Locale, use: (data: string) => void) {
  const file = event.target.files?.[0]; event.target.value = "";
  if (!file) return;
  try { use(await shrinkImage(file, maxSide)); } catch { toast.error(tr(["Cette image ne peut pas être lue. Essayez un fichier JPG ou PNG.", "تعذّرت قراءة الصورة. جرّب JPG أو PNG.", "This image cannot be read. Try a JPG or PNG file."], locale)); }
}
function FileButton({ label, onChange }: { label: string; onChange: (e: ChangeEvent<HTMLInputElement>) => void }) {
  return <label className={`${btnGhost} cursor-pointer focus-within:outline focus-within:outline-2`}>{label}<input type="file" accept="image/*" className="sr-only" onChange={onChange} /></label>;
}

/* ----------------------------------- Barbiers ----------------------------------- */
export function BarbersPanel({ entryId, locale, data, refresh }: PanelProps) {
  const save = trpc.salon.saveBarber.useMutation({ onSettled: refresh, onError: showError });
  const remove = trpc.salon.deleteBarber.useMutation({ onSettled: refresh, onError: showError });
  const busy = save.isPending || remove.isPending;
  const add = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = event.currentTarget; save.mutate({ entryId, name: String(new FormData(form).get("name")), active: true }, { onSuccess: () => form.reset() }); };
  return (
    <div className="grid max-w-3xl gap-4">
      <form onSubmit={add} className={`${card} flex flex-wrap items-end gap-3`}><div className="min-w-52 flex-1"><Label text={tr(["Ajouter un barbier", "إضافة حلاق", "Add a barber"], locale)}><input name="name" required minLength={2} maxLength={80} placeholder={tr(["Prénom", "الاسم", "First name"], locale)} className={inputCls} /></Label></div><button className={btnPrimary} disabled={busy}>{tr(["Ajouter", "إضافة", "Add"], locale)}</button></form>
      {!data.barbers.length && <Empty text={tr(["Aucun barbier. Ajoutez votre équipe pour ouvrir la file.", "لا يوجد حلاقون. أضف فريقك لفتح الطابور.", "No barbers yet. Add your team to open the queue."], locale)} />}
      {data.barbers.map(b => (
        <article key={b.id} className={`${card} flex flex-wrap items-center gap-3`}>
          <Avatar name={b.name} photo={b.photo} className="h-14 w-14 text-xl" />
          <input key={b.name} defaultValue={b.name} minLength={2} maxLength={80} aria-label={tr(["Nom du barbier", "اسم الحلاق", "Barber's name"], locale)} className={`${inputCls} min-w-36 flex-1 font-bold`} onBlur={e => { const name = e.target.value.trim(); if (name.length < 2) e.target.value = b.name; else if (name !== b.name) save.mutate({ entryId, id: b.id, name, active: b.active }); }} />
          <FileButton label={tr(["Photo", "الصورة", "Photo"], locale)} onChange={e => void pickImage(e, 320, locale, photo => save.mutate({ entryId, id: b.id, name: b.name, active: b.active, photo }))} />
          <label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-5 w-5" checked={b.active} disabled={busy} onChange={e => save.mutate({ entryId, id: b.id, name: b.name, active: e.target.checked })} />{tr(["Actif", "نشط", "Active"], locale)}</label>
          <button type="button" className={btnGhost} disabled={busy} aria-label={`${tr(["Supprimer", "حذف", "Delete"], locale)} ${b.name}`} onClick={() => { if (confirm(tr([`Supprimer ${b.name} ?`, `حذف ${b.name}؟`, `Delete ${b.name}?`], locale))) remove.mutate({ entryId, id: b.id }); }}><Trash2 size={16} /></button>
        </article>
      ))}
      <p className="text-sm text-slate-600">{tr(["Désactivez un barbier absent : ses clients « sans préférence » passent automatiquement aux autres.", "عطّل الحلاق الغائب: ينتقل حرفاؤه بدون تفضيل تلقائياً إلى الآخرين.", "Deactivate an absent barber: their no-preference clients move to the others automatically."], locale)}</p>
    </div>
  );
}

/* -------------------------------- Affichage & QR -------------------------------- */
export function DisplayPanel({ entryId, locale, data, refresh }: PanelProps) {
  const joinUrl = `${location.origin}/beaute/${data.slug}/file`;
  const tvUrl = `${location.origin}/beaute/${data.slug}/ecran?t=${data.settings.tvToken}`;
  const qr = useQr(joinUrl);
  const [printing, setPrinting] = useState(false);
  const regenerate = trpc.salon.regenerateTv.useMutation({ onSuccess: () => { refresh(); toast.success(tr(["Nouveau lien créé. Ouvrez-le sur la TV.", "تم إنشاء رابط جديد. افتحه على التلفاز.", "New link created. Open it on the TV."], locale)); }, onError: showError });
  // Hors HTTPS (adresse locale), le navigateur interdit la copie : on affiche le lien à copier.
  const copy = (url: string) => { if (!navigator.clipboard) { prompt(tr(["Copiez ce lien :", "انسخ هذا الرابط:", "Copy this link:"], locale), url); return; } navigator.clipboard.writeText(url).then(() => toast.success(tr(["Lien copié", "تم نسخ الرابط", "Link copied"], locale)), () => toast.error(url)); };
  const print = () => { flushSync(() => setPrinting(true)); document.body.classList.add("salon-printing"); window.print(); document.body.classList.remove("salon-printing"); setPrinting(false); };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <section className={`${card} grid justify-items-start gap-4`}>
        <h2 className={h2}>1. {tr(["Imprimez et affichez le QR code", "اطبع رمز QR وعلّقه", "Print and display the QR code"], locale)}</h2>
        <p className="text-sm text-slate-600">{tr(["Les clients le scannent à l'entrée pour prendre un ticket. Il reste valable tant que l'adresse de la fiche ne change pas.", "يمسحه الحرفاء عند المدخل لأخذ تذكرة. يبقى صالحاً ما دام عنوان البطاقة لم يتغير.", "Clients scan it at the entrance to get a ticket. It stays valid as long as the listing address does not change."], locale)}</p>
        {qr && <img src={qr} alt={tr(["QR code de la file d'attente", "رمز QR للطابور", "Queue QR code"], locale)} className="w-56 rounded-xl border" />}
        <code className="break-all text-xs" dir="ltr">{joinUrl}</code>
        <div className="flex flex-wrap gap-2">
          <a href={qr || undefined} download={`qr-${data.slug}.png`} className={btnPrimary}><Download size={16} />PNG</a>
          <button type="button" className={btnGhost} disabled={!qr} onClick={print}><Printer size={16} />{tr(["Imprimer l'affiche", "طباعة الملصق", "Print the poster"], locale)}</button>
          <button type="button" className={btnGhost} onClick={() => copy(joinUrl)}><Copy size={16} />{tr(["Copier", "نسخ", "Copy"], locale)}</button>
          <a href={joinUrl} target="_blank" rel="noreferrer" className={btnGhost}><ExternalLink size={16} />{tr(["Vue client", "عرض الحريف", "Client view"], locale)}</a>
        </div>
      </section>
      <section className={`${card} grid justify-items-start gap-4`}>
        <h2 className={h2}>2. {tr(["Ouvrez l'écran TV", "افتح شاشة التلفاز", "Open the TV screen"], locale)}</h2>
        <p className="text-sm text-slate-600">{tr(["Ouvrez ce lien dans le navigateur de la TV ou d'un ordinateur branché dessus, puis appuyez sur « Activer le son ».", "افتح هذا الرابط في متصفح التلفاز أو حاسوب موصول به ثم اضغط على تفعيل الصوت.", "Open this link in the TV's browser or a computer plugged into it, then press “Turn on sound”."], locale)}</p>
        <code className="break-all text-xs" dir="ltr">{tvUrl}</code>
        <div className="flex flex-wrap gap-2">
          <a href={tvUrl} target="_blank" rel="noreferrer" className={btnPrimary}><ExternalLink size={16} />{tr(["Ouvrir l'écran TV", "فتح الشاشة", "Open TV screen"], locale)}</a>
          <button type="button" className={btnGhost} onClick={() => copy(tvUrl)}><Copy size={16} />{tr(["Copier", "نسخ", "Copy"], locale)}</button>
          <button type="button" className={btnGhost} disabled={regenerate.isPending} onClick={() => { if (confirm(tr(["L'ancien lien cessera de fonctionner tout de suite. Continuer ?", "سيتوقف الرابط القديم فوراً. متابعة؟", "The old link will stop working immediately. Continue?"], locale))) regenerate.mutate({ entryId }); }}><RefreshCw size={16} />{tr(["Changer le lien", "تغيير الرابط", "Replace link"], locale)}</button>
        </div>
      </section>
      {printing && createPortal(<div className="salon-poster"><h1 style={{ fontSize: "3rem", fontWeight: 900 }}>{data.title}</h1><p style={{ fontSize: "1.6rem" }}>Scannez pour prendre votre ticket</p><p style={{ fontSize: "1.6rem" }} dir="rtl">امسح الرمز لأخذ تذكرتك</p><img src={qr} alt="" style={{ width: "13cm" }} /><p dir="ltr">{joinUrl}</p></div>, document.body)}
    </div>
  );
}

/* ---------------------------------- Contenus TV ---------------------------------- */
const KINDS: Record<Slide["kind"], T3> = { offer: ["Offre ou actualité", "عرض أو خبر", "Offer or news"], partner: ["Partenaire", "شريك", "Partner"], ticker: ["Texte défilant", "نص متحرك", "Scrolling text"] };

export function SlidesPanel({ entryId, locale }: PanelProps) {
  const list = trpc.salon.slides.useQuery({ entryId });
  const [editing, setEditing] = useState<Slide | "new" | null>(null);
  const done = () => void list.refetch();
  const remove = trpc.salon.deleteSlide.useMutation({ onSettled: done, onError: showError });
  const order = trpc.salon.orderSlides.useMutation({ onSettled: done, onError: showError });
  const slides = list.data ?? [];
  const move = (index: number, delta: number) => { const ids = slides.map(s => s.id); [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]]; order.mutate({ entryId, ids }); };
  return (
    <div className="grid max-w-3xl gap-4">
      <p className="text-sm text-slate-600">{tr(["Les offres et partenaires s'affichent sur la TV quand personne n'attend. Le texte défilant reste visible en permanence.", "تظهر العروض والشركاء على الشاشة عندما لا ينتظر أحد. يبقى النص المتحرك ظاهراً دائماً.", "Offers and partners show on the TV when nobody is waiting. Scrolling text is always visible."], locale)}</p>
      {editing ? <SlideForm key={editing === "new" ? "new" : editing.id} entryId={entryId} locale={locale} slide={editing === "new" ? null : editing} close={() => { setEditing(null); done(); }} /> : <button type="button" className={`${btnPrimary} justify-self-start`} onClick={() => setEditing("new")}>{tr(["Ajouter un contenu", "إضافة محتوى", "Add content"], locale)}</button>}
      {list.error && <p role="alert" className="font-bold text-rose-700">{list.error.message}</p>}
      {list.data && !slides.length && !editing && <Empty text={tr(["Aucun contenu pour le moment.", "لا يوجد محتوى حالياً.", "No content yet."], locale)} />}
      {slides.map((s, i) => (
        <article key={s.id} className={`${card} flex flex-wrap items-center gap-3 ${s.active ? "" : "opacity-60"}`}>
          {s.image && <img src={s.image} alt="" className="h-16 w-24 rounded-lg object-cover" />}
          <div className="min-w-40 flex-1"><strong><bdi>{s.title}</bdi></strong><p className="text-sm text-slate-600">{tr(KINDS[s.kind], locale)}{s.startDate || s.endDate ? ` · ${s.startDate ? formatDate(s.startDate, locale) : "…"} → ${s.endDate ? formatDate(s.endDate, locale) : "…"}` : ""}{!s.active && ` · ${tr(["masqué", "مخفي", "hidden"], locale)}`}</p></div>
          <button type="button" className={btnGhost} disabled={!i || order.isPending} aria-label={tr(["Monter", "إلى الأعلى", "Move up"], locale)} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
          <button type="button" className={btnGhost} disabled={i === slides.length - 1 || order.isPending} aria-label={tr(["Descendre", "إلى الأسفل", "Move down"], locale)} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
          <button type="button" className={btnGhost} onClick={() => setEditing(s)}>{tr(["Modifier", "تعديل", "Edit"], locale)}</button>
          <button type="button" className={btnGhost} disabled={remove.isPending} aria-label={`${tr(["Supprimer", "حذف", "Delete"], locale)} ${s.title}`} onClick={() => { if (confirm(tr(["Supprimer ce contenu ?", "حذف هذا المحتوى؟", "Delete this content?"], locale))) remove.mutate({ entryId, id: s.id }); }}><Trash2 size={16} /></button>
        </article>
      ))}
    </div>
  );
}

function SlideForm({ entryId, locale, slide, close }: { entryId: number; locale: Locale; slide: Slide | null; close: () => void }) {
  const save = trpc.salon.saveSlide.useMutation({ onSuccess: () => { saved(locale); close(); }, onError: showError });
  const [kind, setKind] = useState<Slide["kind"]>(slide?.kind ?? "offer");
  const [image, setImage] = useState<string | null | undefined>(undefined);
  const preview = image === undefined ? slide?.image : image;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const f = new FormData(event.currentTarget); const get = (n: string) => String(f.get(n) ?? "");
    save.mutate({ entryId, id: slide?.id, kind, title: get("title"), body: get("body"), layout: get("layout") === "full" ? "full" : "split", startDate: get("startDate"), endDate: get("endDate"), seconds: Number(get("seconds")) || slide?.seconds || 10, active: f.get("active") === "on", image: kind === "ticker" ? null : image });
  };
  return (
    <form onSubmit={submit} className={`${card} grid gap-3 sm:grid-cols-2`}>
      <Label text={tr(["Type", "النوع", "Type"], locale)}><select value={kind} onChange={e => setKind(e.target.value as Slide["kind"])} className={inputCls}>{(Object.keys(KINDS) as Slide["kind"][]).map(k => <option key={k} value={k}>{tr(KINDS[k], locale)}</option>)}</select></Label>
      <Label text={tr(["Titre", "العنوان", "Title"], locale)}><input name="title" required minLength={2} maxLength={160} defaultValue={slide?.title} className={inputCls} /></Label>
      <div className="sm:col-span-2"><Label text={tr(["Texte", "النص", "Text"], locale)}><textarea name="body" maxLength={500} defaultValue={slide?.body ?? ""} className={`${inputCls} min-h-20 py-2`} /></Label></div>
      {kind !== "ticker" && <>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">{preview && <img src={preview} alt="" className="h-20 w-32 rounded-lg object-cover" />}<FileButton label={tr(["Choisir une photo", "اختر صورة", "Choose a photo"], locale)} onChange={e => void pickImage(e, 1280, locale, setImage)} />{preview && <button type="button" className={btnGhost} onClick={() => setImage(null)}>{tr(["Retirer", "إزالة", "Remove"], locale)}</button>}</div>
        <Label text={tr(["Disposition", "التخطيط", "Layout"], locale)}><select name="layout" defaultValue={slide?.layout ?? "split"} className={inputCls}><option value="split">{tr(["Photo à côté du texte", "الصورة بجانب النص", "Photo beside text"], locale)}</option><option value="full">{tr(["Photo plein écran", "صورة ملء الشاشة", "Full-screen photo"], locale)}</option></select></Label>
        <Label text={tr(["Durée (secondes)", "المدة (ثوانٍ)", "Duration (seconds)"], locale)}><input name="seconds" type="number" min={4} max={120} defaultValue={slide?.seconds ?? 10} className={inputCls} /></Label>
      </>}
      <Label text={tr(["Du (facultatif)", "من (اختياري)", "From (optional)"], locale)}><input name="startDate" type="date" defaultValue={slide?.startDate ?? ""} className={inputCls} /></Label>
      <Label text={tr(["Au (facultatif)", "إلى (اختياري)", "To (optional)"], locale)}><input name="endDate" type="date" defaultValue={slide?.endDate ?? ""} className={inputCls} /></Label>
      <label className="flex min-h-11 items-center gap-3 text-sm font-bold"><input type="checkbox" name="active" defaultChecked={slide?.active ?? true} className="h-5 w-5" />{tr(["Afficher sur la TV", "عرض على الشاشة", "Show on the TV"], locale)}</label>
      <div className="flex gap-2 sm:col-span-2"><button className={btnPrimary} disabled={save.isPending}>{tr(["Enregistrer", "حفظ", "Save"], locale)}</button><button type="button" className={btnGhost} onClick={close}>{tr(["Fermer", "إغلاق", "Close"], locale)}</button></div>
    </form>
  );
}

/* ---------------------------------- Statistiques ---------------------------------- */
function Bars({ title, items }: { title: string; items: { label: string; n: number }[] }) {
  const max = Math.max(1, ...items.map(i => i.n));
  return <section className={card}><h2 className={h2}>{title}</h2><ul className="mt-3 grid gap-1.5">{items.map(i => <li key={i.label} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2 text-sm"><span className="truncate"><bdi>{i.label}</bdi></span><span className="h-4 rounded bg-slate-100"><span className="block h-full rounded bg-[#0e5e6f]" style={{ width: `${(i.n / max) * 100}%` }} /></span><strong className="text-end">{i.n}</strong></li>)}</ul></section>;
}

export function StatsPanel({ entryId, locale }: PanelProps) {
  const [period, setPeriod] = useState<7 | 30 | 90>(7);
  const stats = trpc.salon.stats.useQuery({ entryId, period }, { placeholderData: previous => previous });
  const [open, setOpen] = useState<string | null>(null);
  const s = stats.data;
  const tag = locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR";
  const weekday = (n: number) => new Intl.DateTimeFormat(tag, { weekday: "long", timeZone: "UTC" }).format(Date.UTC(2026, 0, 5 + n));
  const shortDay = (day: string) => new Intl.DateTimeFormat(tag, { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
  const value = (n: number | null, unit: "%" | "min") => (n === null ? "—" : unit === "%" ? `${n} %` : minutes(n, locale));
  const hours = s?.hours.filter(h => h.n) ?? [];
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-2">{([7, 30, 90] as const).map(p => <button key={p} type="button" aria-pressed={p === period} className={p === period ? `${btnPrimary} !h-10` : btnGhost} onClick={() => setPeriod(p)}>{tr([`${p} derniers jours`, `آخر ${p} يوماً`, `Last ${p} days`], locale)}</button>)}</div>
      {stats.error && <p role="alert" className="font-bold text-rose-700">{stats.error.message}</p>}
      {s && !s.total ? <Empty text={tr(["Aucun ticket sur cette période.", "لا توجد تذاكر في هذه الفترة.", "No tickets in this period."], locale)} /> : s && <>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {([[["Tickets", "التذاكر", "Tickets"], s.total], [["Terminés", "المنتهية", "Completed"], s.done], [["Menés au bout", "نسبة الإنجاز", "Completion rate"], value(s.completionRate, "%")], [["Service moyen", "متوسط الخدمة", "Average service"], value(s.serviceMin, "min")], [["Attente moyenne", "متوسط الانتظار", "Average wait"], value(s.waitMin, "min")], [["Absents", "الغائبون", "No-shows"], s.noShow], [["Taux d'absence", "نسبة الغياب", "No-show rate"], value(s.noShowRate, "%")], [["Annulés", "الملغاة", "Cancelled"], s.cancelled]] as [T3, string | number][]).map(([label, n]) => <div key={label[0]} className={card}><dt className="text-sm text-slate-600">{tr(label, locale)}</dt><dd className="mt-1 text-2xl font-black">{n}</dd></div>)}
        </dl>
        <div className="grid items-start gap-5 md:grid-cols-2">
          <Bars title={tr(["Prestations terminées par barbier", "الخدمات المنتهية حسب الحلاق", "Completed services by barber"], locale)} items={s.barbers.map(b => ({ label: b.name, n: b.n }))} />
          <Bars title={tr(["Jours les plus chargés", "الأيام الأكثر ازدحاماً", "Busiest days"], locale)} items={s.weekdays.map(w => ({ label: weekday(w.weekday), n: w.n }))} />
          <Bars title={tr(["Heures de pointe", "ساعات الذروة", "Peak hours"], locale)} items={hours.length ? s.hours.slice(hours[0].hour, hours[hours.length - 1].hour + 1).map(h => ({ label: `${String(h.hour).padStart(2, "0")}:00`, n: h.n })) : []} />
          <Bars title={tr(["Tickets par jour", "التذاكر حسب اليوم", "Tickets per day"], locale)} items={(period === 7 ? s.days : s.days.filter(d => d.n)).map(d => ({ label: shortDay(d.day), n: d.n }))} />
        </div>
        <section className={`${card} overflow-x-auto`}>
          <h2 className={h2}>{tr(["Prestations terminées par jour", "الخدمات المنتهية حسب اليوم", "Completed services per day"], locale)}</h2>
          <table className="mt-3 w-full text-sm">
            <thead><tr>{[tr(["Date", "التاريخ", "Date"], locale), ...s.services, "Total"].map((label, i) => <th key={i} scope="col" className="border-b p-2 text-start"><bdi>{label}</bdi></th>)}</tr></thead>
            <tbody>{s.table.filter(r => r.total).flatMap(r => [
              <tr key={r.day}><th scope="row" className="border-b p-2 text-start"><button type="button" aria-expanded={open === r.day} className="font-bold text-[#0e5e6f] underline" onClick={() => setOpen(open === r.day ? null : r.day)}>{shortDay(r.day)}</button></th>{r.byService.map((n, i) => <td key={i} className="border-b p-2">{n}</td>)}<td className="border-b p-2 font-black">{r.total}</td></tr>,
              open === r.day && <tr key={`${r.day}-d`}><td colSpan={s.services.length + 2} className="border-b bg-slate-50 p-2">{r.byBarber.map(b => `${b.name} : ${b.n}`).join(" · ")}</td></tr>,
            ])}</tbody>
          </table>
        </section>
      </>}
    </div>
  );
}

/* ----------------------------------- Paramètres ----------------------------------- */
const COLORS: [string, T3][] = [["#004e89", ["Bleu", "أزرق", "Blue"]], ["#0c1514", ["Noir", "أسود", "Black"]], ["#ff6b35", ["Orange", "برتقالي", "Orange"]], ["#0f766e", ["Vert", "أخضر", "Green"]], ["#b91c1c", ["Rouge", "أحمر", "Red"]], ["#a16207", ["Doré", "ذهبي", "Gold"]]];

export function SettingsPanel({ entryId, locale, data, refresh }: PanelProps) {
  const s = data.settings;
  const save = trpc.salon.saveSettings.useMutation({ onSuccess: () => { saved(locale); setLogo(undefined); refresh(); }, onError: showError });
  const [accent, setAccent] = useState(s.accent); const [theme, setTheme] = useState(s.theme);
  const [logo, setLogo] = useState<string | null | undefined>(undefined);
  const preview = logo === undefined ? s.logo : logo;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const f = new FormData(event.currentTarget); const on = (n: string) => f.get(n) === "on";
    save.mutate({ entryId, enabled: on("enabled"), appointments: on("appointments"), dailyReport: on("dailyReport"), accent, theme, welcome: String(f.get("welcome")), reviewUrl: String(f.get("reviewUrl")), defaultDurationMin: Number(f.get("defaultDurationMin")) || 25, logo });
  };
  const check = (name: string, checked: boolean, label: T3, help: T3) => <label className="flex items-start gap-3 py-1"><input type="checkbox" name={name} defaultChecked={checked} className="mt-0.5 h-5 w-5 shrink-0" /><span><strong className="block">{tr(label, locale)}</strong><small className="text-slate-600">{tr(help, locale)}</small></span></label>;
  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-5">
      <section className={`${card} grid gap-3`}>
        <h2 className={h2}>{tr(["Fonctionnement", "طريقة العمل", "How it works"], locale)}</h2>
        {check("enabled", Boolean(s.enabled), ["File d'attente activée", "الطابور مفعّل", "Queue turned on"], ["Les clients peuvent prendre un ticket pendant les horaires d'ouverture.", "يمكن للحرفاء أخذ تذكرة خلال أوقات العمل.", "Clients can get a ticket during opening hours."])}
        {check("appointments", Boolean(s.appointments), ["Accepter aussi les rendez-vous en ligne", "قبول المواعيد عبر الإنترنت أيضاً", "Also accept online appointments"], ["Décochez pour fonctionner uniquement avec la file d'attente.", "ألغِ التحديد للعمل بالطابور فقط.", "Untick to work with the queue only."])}
        {check("dailyReport", Boolean(s.dailyReport), ["Recevoir le rapport quotidien par email", "استلام التقرير اليومي بالبريد", "Receive the daily report by email"], ["Chaque matin, le résumé de la veille est envoyé au compte propriétaire.", "كل صباح يُرسل ملخص اليوم السابق إلى حساب المالك.", "Each morning, yesterday's summary is sent to the owner's account."])}
        <Label text={tr(["Durée par défaut (min)", "المدة الافتراضية (دق)", "Default duration (min)"], locale)}><input name="defaultDurationMin" type="number" min={5} max={240} defaultValue={s.defaultDurationMin} className={`${inputCls} max-w-32`} /></Label>
        <p className="text-sm text-slate-600">{tr(["Utilisée seulement si aucune prestation n'est saisie.", "تُستعمل فقط إذا لم تُدخل أي خدمة.", "Used only when no service has been entered."], locale)}</p>
      </section>
      <section className={`${card} grid gap-4`}>
        <h2 className={h2}>{tr(["Apparence", "المظهر", "Appearance"], locale)}</h2>
        <div className="flex flex-wrap items-center gap-3"><Avatar name={data.title} photo={preview} className="h-16 w-16 text-2xl" /><FileButton label={tr(["Choisir le logo", "اختر الشعار", "Choose logo"], locale)} onChange={e => void pickImage(e, 400, locale, setLogo)} />{preview && <button type="button" className={btnGhost} onClick={() => setLogo(null)}>{tr(["Retirer", "إزالة", "Remove"], locale)}</button>}</div>
        <fieldset><legend className="text-sm font-bold">{tr(["Couleur du salon", "لون الصالون", "Salon colour"], locale)}</legend><div className="mt-2 flex flex-wrap items-center gap-2">{COLORS.map(([hex, label]) => <button key={hex} type="button" aria-label={tr(label, locale)} aria-pressed={accent === hex} onClick={() => setAccent(hex)} className="h-11 w-11 rounded-full border-4 aria-pressed:ring-2 aria-pressed:ring-black" style={{ background: hex, borderColor: "#fff" }} />)}<input type="color" aria-label={tr(["Autre couleur", "لون آخر", "Other colour"], locale)} value={accent} onChange={e => setAccent(e.target.value)} className="h-11 w-14" /></div></fieldset>
        <Label text={tr(["Thème par défaut", "المظهر الافتراضي", "Default theme"], locale)}><select value={theme} onChange={e => setTheme(e.target.value as "light" | "dark")} className={inputCls}><option value="light">{tr(["Clair", "فاتح", "Light"], locale)}</option><option value="dark">{tr(["Sombre", "داكن", "Dark"], locale)}</option></select></Label>
        <div className="salon !min-h-0 rounded-xl border p-4" data-theme={theme} style={brandStyle(accent, theme)}><strong className="s-accent">{data.title}</strong><p className="s-muted mb-3 text-sm">{tr(["Aperçu", "معاينة", "Preview"], locale)}</p><span className="s-primary">{tr(["Valider mon ticket", "تأكيد تذكرتي", "Get my ticket"], locale)}</span></div>
        <Label text={tr(["Message d'accueil (200 caractères max.)", "رسالة الترحيب (200 حرف كحد أقصى)", "Welcome message (200 characters max.)"], locale)}><input name="welcome" maxLength={200} defaultValue={s.welcome ?? ""} className={inputCls} /></Label>
      </section>
      <section className={`${card} grid gap-3`}>
        <h2 className={h2}>{tr(["Avis Google", "تقييمات Google", "Google reviews"], locale)}</h2>
        <Label text={tr(["Lien d'avis du salon", "رابط تقييم الصالون", "Salon review link"], locale)}><input name="reviewUrl" type="url" pattern="https://.*" maxLength={500} placeholder="https://g.page/r/…" dir="ltr" defaultValue={s.reviewUrl ?? ""} className={inputCls} /></Label>
        <p className="text-sm text-slate-600">{tr(["Proposé sur le téléphone du client à la fin de la coupe. Trouvez-le dans votre fiche Google, bouton « Demander des avis ». Laissez vide pour désactiver.", "يُعرض على هاتف الحريف عند نهاية الخدمة. تجده في بطاقتك على Google. اتركه فارغاً للتعطيل.", "Shown on the client's phone after the cut. Find it in your Google profile under “Ask for reviews”. Leave empty to turn off."], locale)}</p>
      </section>
      <button className={`${btnPrimary} justify-self-start`} disabled={save.isPending}>{tr(["Enregistrer", "حفظ", "Save"], locale)}</button>
    </form>
  );
}
