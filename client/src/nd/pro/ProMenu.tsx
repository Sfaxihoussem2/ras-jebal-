import { FormEvent, useRef, useState } from "react";
import { Link } from "wouter";
import { ImagePlus, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Icon } from "../Layout";
import { Skeleton } from "../listing";
import { ProLanding } from "./ProLanding";
import { ProCtx, ProHead, ProShell } from "./ProShell";

/* Produits et carte (maquette 07.05). */

type Item = { id: number; category: string; name: string; description: string | null; priceLabel: string | null; imageUrl: string | null; available: number | boolean; position: number };
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const toBase64 = (file: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => no(r.error); r.readAsDataURL(file); });
const BAD_FILE: T3 = ["Image JPG, PNG ou WebP de 5 Mo maximum.", "صورة JPG أو PNG أو WebP بحجم 5 ميغا كحد أقصى.", "JPG, PNG or WebP image, 5 MB max."];
const UPLOAD_FAILED: T3 = ["L'envoi de la photo a échoué. Réessayez, ou enregistrez sans photo.", "فشل إرسال الصورة. أعد المحاولة أو احفظ بدون صورة.", "Photo upload failed. Try again, or save without a photo."];

export function NdProMenu() {
  return <ProShell empty={l => <ProLanding locale={l} />}>{ctx => <Menu key={ctx.current.business.id} {...ctx} />}</ProShell>;
}

function Menu({ locale, current }: ProCtx) {
  const businessId = current.business.id;
  const utils = trpc.useUtils(); const formRef = useRef<HTMLDivElement>(null);
  const menu = trpc.pro.menu.useQuery({ businessId, includeHidden: true });
  const [editing, setEditing] = useState<Item | null>(null); const [formKey, setFormKey] = useState(0); const [preview, setPreview] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const refresh = () => void utils.pro.menu.invalidate(); const onError = (e: { message: string }) => { toast.error(e.message); };
  const upload = trpc.immobilier.uploadImage.useMutation();
  const saveItem = trpc.pro.saveItem.useMutation({ onSuccess: refresh, onError });
  const deleteItem = trpc.pro.deleteItem.useMutation({ onSuccess: refresh, onError });
  const addPhoto = trpc.pro.addPhoto.useMutation({ onSuccess: refresh, onError });
  const deletePhoto = trpc.pro.deletePhoto.useMutation({ onSuccess: refresh, onError });
  const items = (menu.data?.items ?? []) as Item[]; const photos = menu.data?.photos ?? [];
  const categories = Array.from(new Set(items.map(i => i.category))); const visible = items.filter(i => i.available).length;

  const start = (item: Item | null) => { setEditing(item); setPreview(null); setFormKey(k => k + 1); formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const valid = (file: File) => { const ok = TYPES.includes(file.type) && file.size <= 5 * 1024 * 1024; if (!ok) toast.error(tr(BAD_FILE, locale)); return ok; };
  const send = async (file: File) => (await upload.mutateAsync({ data: await toBase64(file), contentType: file.type as "image/jpeg" })).url;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const f = new FormData(event.currentTarget); const text = (k: string) => String(f.get(k) ?? "").trim();
    const file = f.get("image") as File | null; let imageUrl = editing?.imageUrl ?? undefined;
    setBusy(true);
    try {
      if (file && file.size > 0) { if (!valid(file)) return; try { imageUrl = await send(file); } catch { toast.error(tr(UPLOAD_FAILED, locale)); return; } }
      await saveItem.mutateAsync({ businessId, item: { id: editing?.id, position: editing?.position, category: text("category"), name: text("name"), description: text("description") || undefined, priceLabel: text("priceLabel") || undefined, imageUrl, available: f.get("available") === "on" } });
      toast.success(tr(["Enregistré", "تم الحفظ", "Saved"], locale)); start(null);
    } catch { /* le message du serveur est déjà affiché */ } finally { setBusy(false); }
  };
  const toggle = (i: Item) => saveItem.mutate({ businessId, item: { id: i.id, position: i.position, category: i.category, name: i.name, description: i.description ?? undefined, priceLabel: i.priceLabel ?? undefined, imageUrl: i.imageUrl ?? undefined, available: !i.available } });
  const remove = (i: Item) => { if (confirm(tr([`Supprimer « ${i.name} » ?`, `حذف « ${i.name} »؟`, `Delete “${i.name}”?`], locale))) { deleteItem.mutate({ id: i.id }); if (editing?.id === i.id) start(null); } };
  const onPhotos = async (files: FileList | null) => {
    const list = Array.from(files ?? []).slice(0, Math.max(0, 12 - photos.length)).filter(valid); if (!list.length) return;
    setBusy(true);
    try { for (const file of list) { let url: string; try { url = await send(file); } catch { toast.error(tr(UPLOAD_FAILED, locale)); break; } await addPhoto.mutateAsync({ businessId, url }); } } catch { /* déjà affiché */ } finally { setBusy(false); }
  };

  return (
    <>
      <ProHead title={tr(["Produits et carte", "المنتجات والقائمة", "Products and menu"], locale)} intro={tr([`${visible} article(s) visible(s) sur ${items.length} · catalogue, sans vente en ligne`, `${visible} ظاهر من ${items.length} · كتالوج دون بيع عبر المنصة`, `${visible} of ${items.length} item(s) visible · catalogue, no online sales`], locale)} action={<div className="flex flex-wrap gap-2"><Link href={`/commerces/${current.business.slug}/site`} className="nd-btn nd-btn--m nd-btn--outline">{tr(["Voir le mini-site", "عرض الموقع المصغّر", "View mini-site"], locale)}</Link><button type="button" onClick={() => start(null)} className="nd-btn nd-btn--m"><Plus size={16} aria-hidden />{tr(["Ajouter un produit", "إضافة منتج", "Add a product"], locale)}</button></div>} />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          {menu.isLoading ? <Skeleton /> : !items.length ? <div className="nd-card flex flex-col items-center gap-2 p-10 text-center"><p className="font-bold">{tr(["Aucun article pour le moment.", "لا توجد منتجات بعد.", "No items yet."], locale)}</p><p className="text-[14px] text-[var(--nd-muted)]">{tr(["Ajoutez vos plats, produits ou prestations avec leur prix.", "أضف أطباقك أو منتجاتك أو خدماتك مع أسعارها.", "Add your dishes, products or services with their price."], locale)}</p></div>
            : <section className="nd-card overflow-x-auto"><table className="w-full min-w-[560px] text-[14px]"><thead className="bg-[var(--nd-line-soft)] text-[13px] text-[var(--nd-muted)]"><tr>{([["Produit", "المنتج / الطبق", "Product"], ["Prix", "السعر", "Price"], ["Visible", "ظاهر", "Visible"], ["Actions", "الإجراءات", "Actions"]] as T3[]).map(h => <th key={h[0]} scope="col" className="p-3 text-start font-semibold">{tr(h, locale)}</th>)}</tr></thead>
              <tbody>{items.map(i => <tr key={i.id} className={`border-t border-[var(--nd-line-soft)] ${editing?.id === i.id ? "bg-[var(--nd-brand-soft)]" : ""}`}>
                <td className="p-3"><span className="flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[var(--nd-field)]">{i.imageUrl ? <img src={i.imageUrl} alt="" loading="lazy" className="size-full object-cover" /> : <Icon name="image" />}</span><span className="min-w-0"><bdi className="block font-bold">{i.name}</bdi><bdi className="block text-[12.5px] text-[var(--nd-muted)]">{i.category}</bdi></span></span></td>
                <td className="p-3"><bdi>{i.priceLabel || "—"}</bdi></td>
                <td className="p-3"><input type="checkbox" role="switch" className="nd-switch" checked={Boolean(i.available)} disabled={saveItem.isPending} onChange={() => toggle(i)} aria-label={tr([`Afficher ${i.name}`, `إظهار ${i.name}`, `Show ${i.name}`], locale)} /></td>
                <td className="p-3"><span className="flex gap-3"><button type="button" onClick={() => start(i)} className="nd-link flex items-center gap-1"><Pencil size={14} aria-hidden />{tr(["Modifier", "تعديل", "Edit"], locale)}</button><button type="button" onClick={() => remove(i)} className="flex items-center gap-1 font-semibold text-[var(--nd-danger)] hover:underline"><Trash2 size={14} aria-hidden />{tr(["Supprimer", "حذف", "Delete"], locale)}</button></span></td>
              </tr>)}</tbody></table></section>}
          <section className="nd-card p-5"><h2 className="text-[18px] font-bold">{tr(["Photos du commerce", "صور المحل", "Business photos"], locale)} <span dir="ltr" className="text-[14px] font-normal text-[var(--nd-muted)]">{photos.length}/12</span></h2>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{photos.map(p => <li key={p.id} className="relative"><img src={p.url} alt={p.caption ?? ""} loading="lazy" className="h-28 w-full rounded-xl object-cover" /><button type="button" onClick={() => { if (confirm(tr(["Supprimer cette photo ?", "حذف هذه الصورة؟", "Delete this photo?"], locale))) deletePhoto.mutate({ id: p.id }); }} aria-label={tr(["Supprimer la photo", "حذف الصورة", "Delete photo"], locale)} className="absolute end-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-white text-[var(--nd-danger)]"><Trash2 size={15} /></button></li>)}
              {photos.length < 12 && <li><label className={`flex h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[var(--nd-field)] text-center text-[13px] font-semibold text-[var(--nd-brand)] focus-within:border-[var(--nd-brand)] ${busy ? "opacity-50" : ""}`}><ImagePlus size={20} aria-hidden />{tr(["Ajouter", "إضافة", "Add"], locale)}<input type="file" multiple accept={TYPES.join(",")} disabled={busy} className="sr-only" onChange={e => { void onPhotos(e.target.files); e.target.value = ""; }} /></label></li>}</ul>
          </section>
        </div>
        <div ref={formRef} className="scroll-mt-4 xl:sticky xl:top-4">
          <ItemForm key={formKey} {...{ locale, editing, categories, preview, setPreview, busy, submit, valid }} onCancel={() => start(null)} />
        </div>
      </div>
    </>
  );
}

function ItemForm({ locale, editing, categories, preview, setPreview, busy, submit, valid, onCancel }: { locale: Locale; editing: Item | null; categories: string[]; preview: string | null; setPreview: (v: string | null) => void; busy: boolean; submit: (e: FormEvent<HTMLFormElement>) => void; valid: (f: File) => boolean; onCancel: () => void }) {
  const field = (name: string, label: T3, props: Record<string, unknown> = {}) => <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(label, locale)}</span><input name={name} className="nd-input h-11" {...props} /></label>;
  const image = preview ?? editing?.imageUrl;
  return (
    <form onSubmit={submit} className="nd-card flex flex-col gap-4 p-5">
      <h2 className="text-[18px] font-bold">{editing ? tr(["Modifier le produit", "تعديل المنتج", "Edit product"], locale) : tr(["Ajouter un produit", "إضافة منتج", "Add a product"], locale)}</h2>
      <label className="relative flex h-32 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-[var(--nd-field)] text-center text-[13px] text-[var(--nd-muted)] focus-within:border-[var(--nd-brand)]">
        {image ? <img src={image} alt="" className="absolute inset-0 size-full object-cover" /> : <><Upload size={22} aria-hidden />{tr(["Choisir une photo (5 Mo max)", "اختر صورة (5 ميغا كحد أقصى)", "Choose a photo (5 MB max)"], locale)}</>}
        {image && <span className="absolute inset-x-0 bottom-0 bg-[#1c2228cc] py-1 text-white">{tr(["Changer la photo", "تغيير الصورة", "Change photo"], locale)}</span>}
        {/* Aperçu en data: — la politique de sécurité du site refuse blob:. */}
        <input name="image" type="file" accept={TYPES.join(",")} className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (!f) return setPreview(null); if (!valid(f)) { e.target.value = ""; return setPreview(null); } const r = new FileReader(); r.onload = () => setPreview(String(r.result)); r.readAsDataURL(f); }} />
      </label>
      {field("name", ["Nom du produit", "اسم المنتج", "Product name"], { required: true, minLength: 2, maxLength: 160, defaultValue: editing?.name })}
      {field("category", ["Catégorie", "الفئة في الكتالوج", "Category"], { required: true, minLength: 2, maxLength: 80, list: "nd-cats", defaultValue: editing?.category, placeholder: tr(["Plats, boissons…", "الأطباق، المشروبات…", "Dishes, drinks…"], locale) })}
      <datalist id="nd-cats">{categories.map(c => <option key={c} value={c} />)}</datalist>
      {field("priceLabel", ["Prix", "السعر", "Price"], { maxLength: 80, defaultValue: editing?.priceLabel ?? "", placeholder: "38 DT" })}
      <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Description (facultatif)", "الوصف (اختياري)", "Description (optional)"], locale)}</span><textarea name="description" rows={3} maxLength={1000} defaultValue={editing?.description ?? ""} className="nd-input h-auto py-2" /></label>
      <label className="flex items-center justify-between gap-3 text-[14px] font-semibold">{tr(["Visible par les visiteurs", "ظاهر للزوّار", "Visible to visitors"], locale)}<input name="available" type="checkbox" role="switch" className="nd-switch" defaultChecked={editing ? Boolean(editing.available) : true} /></label>
      <div className="flex gap-2"><button disabled={busy} className="nd-btn nd-btn--m flex-1">{busy ? "…" : editing ? tr(["Enregistrer", "حفظ", "Save"], locale) : tr(["Publier", "نشر", "Publish"], locale)}</button>{editing && <button type="button" onClick={onCancel} className="nd-btn nd-btn--m nd-btn--outline">{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button>}</div>
    </form>
  );
}
