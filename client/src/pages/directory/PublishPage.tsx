import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { Check, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { useSiteSettings } from "@/lib/siteSettings";
import { trpc } from "@/lib/trpc";
import { T3, VERTICALS, tr, verticalByKey } from "@/lib/verticals";
import { FieldInput } from "./RequestForm";
import { Hero, Label, LoginPrompt, Shell, btnGhost, btnPrimary, card, inputCls } from "./shared";

/* Publier ou modifier une fiche, une offre d'emploi, un événement (maquette 07.09). */

type Mine = { id: number; vertical: string; title: string; status: string; summary: string | null; description: string | null; priceLabel: string | null; address: string | null; city: string | null; contactName: string | null; contactPhone: string | null; contactWhatsapp: string | null; images: string[]; attrs: Record<string, string> };
type Photo = { file: File; url: string };
const readFile = (file: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(file); });
const STATUS: Record<string, [T3, string]> = { pending: [["En attente", "في الانتظار", "Pending"], "bg-[#fef6e4] text-[#a15c07]"], approved: [["Publiée", "نشط", "Live"], "bg-[#e7f6ec] text-[#067647]"], rejected: [["Refusée", "مرفوض", "Rejected"], "bg-[#fef3f2] text-[#b42318]"] };

export default function PublishPage({ preset }: { preset?: string }) {
  const search = useSearch(); const auth = useAuth(); const [path, navigate] = useLocation();
  const query = new URLSearchParams(search);
  const editId = Number(query.get("edit")) || null;
  const mine = trpc.directory.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const items = (mine.data?.items ?? []) as unknown as Mine[];
  const own = editId ? items.find(e => e.id === editId) : undefined;
  // Le super administrateur peut corriger la fiche ou l'événement d'une autre personne.
  const other = trpc.admin.entry.useQuery({ id: editId ?? 0 }, { enabled: !!editId && mine.isSuccess && !own && auth.user?.role === "admin" });
  const editing = own ?? ((other.data ?? undefined) as unknown as Mine | undefined); const { settings } = useSiteSettings();
  const asked = preset ?? query.get("vertical") ?? "";
  const [key, setKey] = useState(verticalByKey(asked) ? asked : "");
  const [kept, setKept] = useState<string[]>([]); const [photos, setPhotos] = useState<Photo[]>([]); const [done, setDone] = useState(false);
  useEffect(() => { setDone(false); setPhotos([]); if (editing) { setKey(editing.vertical); setKept(editing.images ?? []); } else { setKept([]); if (verticalByKey(asked)) setKey(asked); } }, [editing?.id, asked]); // eslint-disable-line react-hooks/exhaustive-deps
  const utils = trpc.useUtils();
  const onSuccess = () => { setDone(true); void utils.directory.mine.invalidate(); window.scrollTo({ top: 0 }); }; const onError = (e: { message: string }) => { toast.error(e.message); };
  const upload = trpc.immobilier.uploadImage.useMutation();
  const submit = trpc.directory.submit.useMutation({ onSuccess, onError });
  const update = trpc.directory.update.useMutation({ onSuccess, onError });
  const busy = submit.isPending || update.isPending || upload.isPending;
  const v = key ? verticalByKey(key) : undefined;
  const isEvent = v?.key === "events";

  const addPhotos = async (files: FileList | null, locale: Locale) => {
    const list = Array.from(files ?? []); const ok = list.filter(f => ["image/jpeg", "image/png", "image/webp"].includes(f.type) && f.size <= 5 * 1024 * 1024).slice(0, 6 - kept.length - photos.length);
    if (ok.length < list.length) toast.error(tr(["Certaines photos sont ignorées : JPG, PNG ou WebP, 5 Mo maximum, 6 photos au plus.", "تم تجاهل بعض الصور: JPG أو PNG أو WebP، 5 ميغا كحد أقصى، 6 صور على الأكثر.", "Some photos were skipped: JPG, PNG or WebP, 5 MB max, up to 6."], locale));
    const read = await Promise.all(ok.map(async file => ({ file, url: await readFile(file) }))); setPhotos(p => [...p, ...read].slice(0, 6));
  };
  const onSubmit = async (event: FormEvent<HTMLFormElement>, locale: Locale) => {
    event.preventDefault(); if (!v) return;
    const form = new FormData(event.currentTarget); const s = (n: string) => String(form.get(n) ?? "").trim() || undefined;
    const attributes: Record<string, string> = {};
    for (const f of v.fields) { const val = s(`attr_${f.key}`); if (val) attributes[f.key] = val; }
    if (attributes.endDate && attributes.date && attributes.endDate < attributes.date) { toast.error(tr(["La date de fin est avant la date de début.", "تاريخ النهاية قبل تاريخ البداية.", "The end date is before the start date."], locale)); return; }
    const images = [...kept];
    try { for (const p of photos) images.push((await upload.mutateAsync({ data: p.url.split(",")[1] ?? "", contentType: p.file.type as "image/jpeg" })).url); }
    catch { toast.error(tr(["L'envoi des photos a échoué. Réessayez, ou retirez-les pour continuer sans photo.", "فشل إرسال الصور. أعد المحاولة أو احذفها للمتابعة.", "Photo upload failed. Try again, or remove them to continue."], locale)); return; }
    const base = { title: String(form.get("title")), summary: s("summary"), description: s("description"), address: s("address"), city: s("city"), priceLabel: s("priceLabel"), contactName: s("contactName"), contactPhone: String(form.get("contactPhone")), contactWhatsapp: s("contactWhatsapp"), images, attributes };
    if (editing) update.mutate({ id: editing.id, ...base }); else submit.mutate({ vertical: v.key, ...base, expiresInDays: v.expiresInDays });
  };
  const title = (l: Locale) => editing ? tr(["Modifier ma fiche", "تعديل بطاقتي", "Edit my listing"], l) : isEvent ? tr(["Proposer un événement", "اقتراح فعالية", "Suggest an event"], l) : v?.key === "jobs" ? tr(["Publier une offre d'emploi", "نشر عرض شغل", "Post a job"], l) : tr(["Publier une fiche", "نشر إعلان", "Publish a listing"], l);
  const before: T3[] = isEvent
    ? [["L'événement est ouvert au public, à Ras Jebel ou à côté", "الفعالية مفتوحة للعموم في رأس الجبل أو قربها", "The event is open to the public, in or near Ras Jebel"], ["Pas de contenu politique ou religieux incitant à la haine", "لا محتوى سياسي أو ديني تحريضي", "No hateful political or religious content"], ["L'affiche vous appartient", "الصورة تخصّ الفعالية", "You own the poster"], ["Après publication, chaque modification repasse en vérification", "بعد النشر يمرّ كل تعديل بالمراجعة", "Once live, every edit is reviewed again"]]
    : [["Un modérateur vérifie la fiche avant sa publication", "يراجع المشرف البطاقة قبل نشرها", "A moderator reviews the listing before it goes live"], ["Le téléphone sera visible par les visiteurs", "سيظهر رقم الهاتف للزوّار", "The phone number will be visible to visitors"], ["Après publication, chaque modification repasse en vérification", "بعد النشر يمرّ كل تعديل بالمراجعة", "Once live, every edit is reviewed again"]];

  return (
    <Shell>
      {({ locale }) => (
        <>
          <Hero title={title(locale)} intro={tr(["La publication se fait après vérification par un modérateur.", "تُنشر بعد مراجعة المشرف.", "It goes live after a moderator's review."], locale)} />
          {auth.loading ? null : !auth.isAuthenticated ? <LoginPrompt locale={locale} /> : done ? (
            <div role="status" className={`${card} flex flex-col items-center gap-4 !p-10 text-center`}><span className="grid size-14 place-items-center rounded-full bg-[#ecfdf3] text-[#067647]"><Check size={28} aria-hidden /></span><p className="text-[18px] font-bold">{tr(["Envoyé. Ce sera visible après vérification.", "تم الإرسال. سيظهر بعد المراجعة.", "Sent. It will be visible after review."], locale)}</p><div className="flex flex-wrap justify-center gap-3"><button type="button" className={btnPrimary} onClick={() => { setDone(false); setPhotos([]); setKept([]); if (editId) navigate(path); }}>{tr(["Publier autre chose", "نشر شيء آخر", "Publish something else"], locale)}</button>{v && <Link href={v.route} className={btnGhost}>{tr(v.title, locale)}</Link>}</div></div>
          ) : editId && !editing ? (mine.isLoading || other.isLoading ? <div role="status" aria-label="…" className="h-64 animate-pulse rounded-2xl bg-[var(--nd-line)]" /> : <p className={`${card} text-center`}>{tr(["Cette fiche est introuvable dans votre compte.", "هذه البطاقة غير موجودة في حسابك.", "This listing is not in your account."], locale)}</p>) : (
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
              <div className="flex min-w-0 flex-col gap-5">
                {!preset && !editing && <div className={card}><Label text={tr(["Que voulez-vous publier ?", "ماذا تريد أن تنشر؟", "What do you want to publish?"], locale)}><select value={key} onChange={e => setKey(e.target.value)} className={inputCls}><option value="">{tr(["Choisir une rubrique", "اختر قسمًا", "Choose a section"], locale)}</option>{VERTICALS.map(x => <option key={x.key} value={x.key}>{tr(x.title, locale)}</option>)}</select></Label></div>}
                {v && (
                  <form key={`${v.key}-${editing?.id ?? "new"}`} onSubmit={e => void onSubmit(e, locale)} className={`${card} flex flex-col gap-4`}>
                    <h2 className="text-[18px] font-bold">{tr(["Informations principales", "المعلومات الأساسية", "Main information"], locale)}</h2>
                    <Label text={tr(["Titre", "العنوان", "Title"], locale)}><input name="title" required minLength={3} maxLength={255} defaultValue={editing?.title ?? ""} className={inputCls} /></Label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {v.priceLabel && <Label text={tr(v.priceLabel, locale)}><input name="priceLabel" maxLength={160} required={v.key === "jobs"} defaultValue={editing?.priceLabel ?? ""} className={inputCls} /></Label>}
                      {v.fields.map(f => <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}><Label text={tr(f.label, locale)}><FieldInput field={f} locale={locale} name={`attr_${f.key}`} defaultValue={editing?.attrs?.[f.key]} /></Label></div>)}
                    </div>
                    <Label text={tr(["Résumé en une phrase", "ملخص في جملة", "One-line summary"], locale)}><input name="summary" maxLength={500} defaultValue={editing?.summary ?? ""} className={inputCls} /></Label>
                    <Label text={tr(["Description", "الوصف", "Description"], locale)}><textarea name="description" rows={5} maxLength={10000} defaultValue={editing?.description ?? ""} className={`${inputCls} h-auto py-2`} /></Label>
                    <fieldset><legend className="nd-label mb-2">{isEvent ? tr(["Affiche et photos (6 max)", "المعلّقة والصور (6 كحد أقصى)", "Poster and photos (6 max)"], locale) : tr(["Photos (6 max)", "الصور (6 كحد أقصى)", "Photos (6 max)"], locale)}</legend>
                      {kept.length + photos.length > 0 && <ul className="mb-3 grid grid-cols-3 gap-3 sm:grid-cols-6">{[...kept.map(src => ({ src, drop: () => setKept(k => k.filter(x => x !== src)) })), ...photos.map((p, i) => ({ src: p.url, drop: () => setPhotos(l => l.filter((_, j) => j !== i)) }))].map((p, i) => <li key={i} className="relative"><img src={p.src} alt="" className="aspect-square w-full rounded-lg object-cover" /><button type="button" onClick={p.drop} aria-label={tr([`Retirer la photo ${i + 1}`, `حذف الصورة ${i + 1}`, `Remove photo ${i + 1}`], locale)} className="absolute end-1 top-1 grid size-7 place-items-center rounded-full bg-white text-[#b42318]"><Trash2 size={14} /></button></li>)}</ul>}
                      {kept.length + photos.length < 6 && <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[var(--nd-field)] p-6 text-[14px] text-[var(--nd-muted)] focus-within:border-[var(--nd-brand)]"><Upload size={22} aria-hidden />{tr(["Ajouter des photos (JPG, PNG, 5 Mo max)", "أضف صورًا (JPG/PNG، 5 ميغا كحد أقصى)", "Add photos (JPG, PNG, 5 MB max)"], locale)}<input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { void addPhotos(e.target.files, locale); e.target.value = ""; }} /></label>}
                    </fieldset>
                    <h2 className="border-t border-[var(--nd-line)] pt-4 text-[18px] font-bold">{tr(["Lieu et contact", "المكان والاتصال", "Place and contact"], locale)}</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Label text={tr(["Adresse", "العنوان", "Address"], locale)}><input name="address" maxLength={1000} defaultValue={editing?.address ?? ""} className={inputCls} /></Label>
                      <Label text={tr(["Ville", "المدينة", "Town"], locale)}><input name="city" list="nd-towns" maxLength={120} defaultValue={editing?.city ?? "Ras Jebel"} className={inputCls} /><datalist id="nd-towns">{(settings?.towns ?? []).map(t => <option key={t.fr} value={t.fr} />)}</datalist></Label>
                      <Label text={tr(["Nom du contact", "جهة الاتصال", "Contact name"], locale)}><input name="contactName" maxLength={160} defaultValue={editing?.contactName ?? ""} className={inputCls} /></Label>
                      <Label text={tr(["Téléphone", "رقم الهاتف", "Phone"], locale)}><input name="contactPhone" required minLength={6} maxLength={80} inputMode="tel" dir="ltr" defaultValue={editing?.contactPhone ?? ""} className={inputCls} /></Label>
                      <Label text={tr(["WhatsApp (facultatif)", "واتساب (اختياري)", "WhatsApp (optional)"], locale)}><input name="contactWhatsapp" maxLength={80} inputMode="tel" dir="ltr" defaultValue={editing?.contactWhatsapp ?? ""} className={inputCls} /></Label>
                    </div>
                    <button disabled={busy} className={`${btnPrimary} self-start`}><Check size={16} aria-hidden />{busy ? "…" : tr(["Envoyer pour vérification", "إرسال للمراجعة", "Send for review"], locale)}</button>
                  </form>
                )}
              </div>
              <aside className={card}>
                <h2 className="mb-3 text-[17px] font-bold">{tr(["Avant l'envoi", "قبل الإرسال", "Before sending"], locale)}</h2>
                <ul className="flex list-disc flex-col gap-2 ps-5 text-[14px]">{before.map(t => <li key={t[0]}>{tr(t, locale)}</li>)}{v?.expiresInDays && !isEvent && <li>{tr([`La fiche expire après ${v.expiresInDays} jours`, `تنتهي البطاقة بعد ${v.expiresInDays} يومًا`, `The listing expires after ${v.expiresInDays} days`], locale)}</li>}</ul>
                {items.length > 0 && <><h2 className="mb-2 mt-5 text-[17px] font-bold">{tr(["Mes dernières publications", "آخر منشوراتي", "My latest posts"], locale)}</h2><ul className="divide-y divide-[var(--nd-line-soft)]">{items.slice(0, 6).map(e => { const st = STATUS[e.status]; return <li key={e.id} className="flex items-center justify-between gap-2 py-2.5 text-[14px]"><Link href={`/pro/publier?edit=${e.id}`} className="min-w-0 truncate font-semibold hover:underline"><bdi>{e.title}</bdi></Link><span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-bold ${st?.[1] ?? "bg-[var(--nd-line-soft)] text-[var(--nd-ink-2)]"}`}>{st ? tr(st[0], locale) : tr(["Hors ligne", "غير متاح", "Offline"], locale)}</span></li>; })}</ul></>}
              </aside>
            </div>
          )}
        </>
      )}
    </Shell>
  );
}
