import { FormEvent, useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { VERTICALS, tr, verticalByKey } from "@/lib/verticals";
import { FieldInput } from "./RequestForm";
import { Hero, Label, LoginPrompt, Shell, btnPrimary, card, inputCls } from "./shared";

const fileToBase64 = (file: File) => new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(",")[1] ?? ""); r.onerror = () => reject(r.error); r.readAsDataURL(file); });

export default function PublishPage({ preset }: { preset?: string }) {
  const search = useSearch();
  const auth = useAuth();
  const query = new URLSearchParams(search);
  const editId = Number(query.get("edit")) || null;
  const mine = trpc.directory.mine.useQuery(undefined, { enabled: auth.isAuthenticated && Boolean(editId) });
  const editing = editId ? (mine.data?.items as any[] | undefined)?.find(e => e.id === editId) : undefined;
  const initial = preset ?? query.get("vertical") ?? "";
  const [key, setKey] = useState(verticalByKey(initial) ? initial : "");
  const [kept, setKept] = useState<string[]>([]);
  useEffect(() => { if (editing) { setKey(editing.vertical); setKept(editing.images ?? []); } }, [editing?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [files, setFiles] = useState<File[]>([]);
  const [done, setDone] = useState(false);
  const upload = trpc.immobilier.uploadImage.useMutation();
  const submit = trpc.directory.submit.useMutation({ onSuccess: () => setDone(true), onError: e => toast.error(e.message) });
  const update = trpc.directory.update.useMutation({ onSuccess: () => setDone(true), onError: e => toast.error(e.message) });
  const v = key ? verticalByKey(key) : undefined;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!v) return;
    const form = new FormData(event.currentTarget);
    const images: string[] = [...kept];
    try {
      for (const file of files.slice(0, 6)) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error("Images JPG/PNG/WebP de 5 Mo maximum.");
        images.push((await upload.mutateAsync({ data: await fileToBase64(file), contentType: file.type as "image/jpeg" })).url);
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Échec de l'envoi des photos"); return; }
    const attributes: Record<string, string> = {};
    for (const f of v.fields) { const val = String(form.get(`attr_${f.key}`) ?? "").trim(); if (val) attributes[f.key] = val; }
    const s = (n: string) => String(form.get(n) ?? "").trim() || undefined;
    const base = { title: String(form.get("title")), summary: s("summary"), description: s("description"), address: s("address"), city: s("city"), priceLabel: s("priceLabel"), contactName: s("contactName"), contactPhone: String(form.get("contactPhone")), contactWhatsapp: s("contactWhatsapp"), images, attributes };
    if (editing) update.mutate({ id: editing.id, ...base });
    else submit.mutate({ vertical: v.key, ...base, expiresInDays: v.expiresInDays });
  };

  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={editing ? tr(["Modifier ma fiche", "تعديل بطاقتي", "Edit my listing"], locale) : v ? (v.key === "jobs" ? tr(["Publier une offre", "نشر عرض شغل", "Post a job"], locale) : v.key === "events" ? tr(["Proposer un événement", "اقتراح حدث", "Propose an event"], locale) : `${tr(["Publier", "نشر", "Publish"], locale)} — ${tr(v.title, locale)}`) : tr(["Publier une fiche", "نشر إعلان", "Publish a listing"], locale)} intro={editing ? tr(["Une fiche publiée modifiée repasse en validation avant de réapparaître.", "البطاقة المنشورة المعدّلة تُراجَع من جديد قبل ظهورها.", "A published listing that you edit goes back to review before reappearing."], locale) : tr(["Votre fiche est vérifiée par l'administration avant d'apparaître sur le site.", "تتم مراجعة إعلانك من الإدارة قبل ظهوره.", "Your listing is reviewed by the admin before it appears."], locale)} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : done ? (
            <div className={`${card} mt-8 bg-emerald-50`} role="status"><p className="font-bold text-emerald-900">{tr(["Envoyé pour validation. Elle sera visible une fois approuvée.", "تم الإرسال للمراجعة وستظهر بعد الموافقة.", "Submitted for review. It will show once approved."], locale)}</p><div className="mt-4 flex gap-3"><Link href="/compte" className={btnPrimary}>{tr(["Mon compte", "حسابي", "My account"], locale)}</Link>{v && <Link href={v.route} className={btnPrimary}>{tr(["Retour à la liste", "العودة للقائمة", "Back to list"], locale)}</Link>}</div></div>
          ) : (
            <div className="mx-auto mt-8 max-w-3xl">
              {!preset && !editing && <Label text={tr(["Rubrique", "الصنف", "Section"], locale)}><select value={key} onChange={e => setKey(e.target.value)} className={inputCls}><option value="">—</option>{VERTICALS.map(x => <option key={x.key} value={x.key}>{tr(x.title, locale)}</option>)}</select></Label>}
              {v && (
                <form onSubmit={onSubmit} className={`${card} mt-4 grid gap-3`} key={`${v.key}-${editing?.id ?? "new"}`}>
                  <Label text={tr(["Titre", "العنوان", "Title"], locale)}><input name="title" required minLength={3} maxLength={255} defaultValue={editing?.title ?? ""} className={inputCls} /></Label>
                  <Label text={tr(["Résumé (500 car. max)", "ملخص", "Summary (500 chars max)"], locale)}><input name="summary" maxLength={500} defaultValue={editing?.summary ?? ""} className={inputCls} /></Label>
                  <Label text={tr(["Description", "الوصف", "Description"], locale)}><textarea name="description" defaultValue={editing?.description ?? ""} className={`${inputCls} min-h-28 py-2`} /></Label>
                  {v.priceLabel && <Label text={tr(v.priceLabel, locale)}><input name="priceLabel" defaultValue={editing?.priceLabel ?? ""} className={inputCls} required={v.key === "jobs"} /></Label>}
                  {v.fields.map(f => <Label key={f.key} text={tr(f.label, locale)}><FieldInput field={f} locale={locale} name={`attr_${f.key}`} defaultValue={editing?.attrs?.[f.key]} /></Label>)}
                  <div className="grid gap-3 sm:grid-cols-2"><Label text={tr(["Adresse", "العنوان", "Address"], locale)}><input name="address" defaultValue={editing?.address ?? ""} className={inputCls} /></Label><Label text={tr(["Ville", "المدينة", "City"], locale)}><input name="city" defaultValue={editing?.city ?? "Ras Jebel"} className={inputCls} /></Label></div>
                  <div className="grid gap-3 sm:grid-cols-3"><Label text={tr(["Contact", "جهة الاتصال", "Contact name"], locale)}><input name="contactName" defaultValue={editing?.contactName ?? ""} className={inputCls} /></Label><Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="contactPhone" required minLength={6} inputMode="tel" defaultValue={editing?.contactPhone ?? ""} className={inputCls} /></Label><Label text="WhatsApp"><input name="contactWhatsapp" inputMode="tel" defaultValue={editing?.contactWhatsapp ?? ""} className={inputCls} /></Label></div>
                  <Label text={tr(["Photos (6 max)", "الصور", "Photos (6 max)"], locale)}><span className="flex flex-wrap items-center gap-3">{kept.map(src => <span key={src} className="relative"><img src={src} alt="" className="h-16 w-16 rounded-lg object-cover" /><button type="button" aria-label="Retirer la photo" className="absolute -end-1 -top-1 rounded-full bg-white px-1.5 text-xs font-bold text-rose-700 shadow" onClick={() => setKept(k => k.filter(x => x !== src))}>✕</button></span>)}<ImagePlus size={18} /><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => setFiles(Array.from(e.target.files ?? []).slice(0, 6))} /></span></Label>
                  {v.expiresInDays && <p className="text-xs text-slate-500">{tr([`Expire automatiquement après ${v.expiresInDays} jours.`, `تنتهي تلقائياً بعد ${v.expiresInDays} يوماً.`, `Expires automatically after ${v.expiresInDays} days.`], locale)}</p>}
                  <button disabled={submit.isPending || update.isPending || upload.isPending} className={btnPrimary}>{submit.isPending || update.isPending ? "…" : editing ? tr(["Enregistrer les modifications", "حفظ التعديلات", "Save changes"], locale) : tr(["Envoyer pour validation", "إرسال للمراجعة", "Submit for review"], locale)}</button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </Shell>
  );
}
