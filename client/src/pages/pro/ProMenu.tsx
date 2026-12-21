import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { ImagePlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, btnGhost, btnPrimary, card, inputCls } from "../directory/shared";

const toBase64 = (file: File) => new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(",")[1] ?? ""); r.onerror = () => reject(r.error); r.readAsDataURL(file); });
const OK_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ProMenu() {
  const auth = useAuth();
  const mine = trpc.pro.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const businesses = (mine.data?.items ?? []).map((i: any) => i.business as { id: number; name: string });
  const [selected, setSelected] = useState<number | null>(null);
  const businessId = selected ?? businesses[0]?.id ?? null;
  const menu = trpc.pro.menu.useQuery({ businessId: businessId ?? 0, includeHidden: true }, { enabled: Boolean(businessId) });
  const utils = trpc.useUtils();
  const refresh = () => utils.pro.menu.invalidate();
  const saveItem = trpc.pro.saveItem.useMutation({ onSuccess: () => { refresh(); setEditing(null); toast.success("✓"); }, onError: e => toast.error(e.message) });
  const deleteItem = trpc.pro.deleteItem.useMutation({ onSuccess: refresh, onError: e => toast.error(e.message) });
  const addPhoto = trpc.pro.addPhoto.useMutation({ onSuccess: refresh, onError: e => toast.error(e.message) });
  const deletePhoto = trpc.pro.deletePhoto.useMutation({ onSuccess: refresh });
  const upload = trpc.immobilier.uploadImage.useMutation();
  const [editing, setEditing] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const uploadFile = async (file: File) => {
    if (!OK_TYPES.includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error("Image JPG/PNG/WebP de 5 Mo maximum.");
    return (await upload.mutateAsync({ data: await toBase64(file), contentType: file.type as "image/jpeg" })).url;
  };
  const onPhotos = async (files: FileList | null) => {
    if (!files || !businessId) return;
    setBusy(true);
    try { for (const file of Array.from(files).slice(0, 6)) await addPhoto.mutateAsync({ businessId, url: await uploadFile(file) }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Échec de l'envoi"); }
    finally { setBusy(false); }
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!businessId) return;
    const f = new FormData(event.currentTarget);
    let imageUrl = editing?.imageUrl ?? undefined;
    const file = f.get("image") as File | null;
    try { if (file && file.size > 0) imageUrl = await uploadFile(file); } catch (e) { toast.error(e instanceof Error ? e.message : "Échec de l'envoi"); return; }
    saveItem.mutate({ businessId, item: { id: editing?.id, category: String(f.get("category")), name: String(f.get("name")), description: String(f.get("description") ?? "") || undefined, priceLabel: String(f.get("priceLabel") ?? "") || undefined, imageUrl: imageUrl || undefined, available: f.get("available") === "on" } });
  };
  const items = menu.data?.items ?? [];
  const categories = Array.from(new Set(items.map(i => i.category)));

  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Carte, catalogue et photos", "القائمة والكتالوج والصور", "Menu, catalogue and photos"], locale)} intro={tr(["Ce que vos clients voient sur le mini-site de votre commerce.", "ما يراه زبائنك في الموقع المصغّر لمحلك.", "What your customers see on your business mini-site."], locale)} back={{ href: "/pro", label: tr(["Espace pro", "فضاء المحترفين", "Pro space"], locale) }} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : mine.data && !businesses.length ? <div className="mt-8"><Empty text={tr(["Aucun commerce rattaché à votre compte.", "لا يوجد محل مرتبط بحسابك.", "No business is linked to your account."], locale)} /></div> : (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {businesses.length > 1 && <select value={businessId ?? ""} onChange={e => setSelected(Number(e.target.value))} className={`${inputCls} !w-auto`} aria-label="Commerce">{businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>}
                {businesses.find(b => b.id === businessId) && <Link href={`/commerces/${(mine.data?.items as any[]).find(i => i.business.id === businessId)?.business.slug}/site`} className={btnGhost}>{tr(["Voir le mini-site", "عرض الموقع المصغّر", "View mini-site"], locale)}</Link>}
              </div>

              <section className={`${card} mt-6`}>
                <h2 className="text-lg font-extrabold">{editing ? tr(["Modifier l'article", "تعديل العنصر", "Edit item"], locale) : tr(["Ajouter un article", "إضافة عنصر", "Add an item"], locale)}</h2>
                <form key={editing?.id ?? "new"} onSubmit={submit} className="mt-3 grid gap-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Label text={tr(["Catégorie", "الصنف", "Category"], locale)}><input name="category" list="cats" required defaultValue={editing?.category ?? ""} placeholder="Boissons, Pizzas, Coupes…" className={inputCls} /><datalist id="cats">{categories.map(c => <option key={c} value={c} />)}</datalist></Label>
                    <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} defaultValue={editing?.name ?? ""} className={inputCls} /></Label>
                    <Label text={tr(["Prix", "السعر", "Price"], locale)}><input name="priceLabel" defaultValue={editing?.priceLabel ?? ""} placeholder="8 TND" className={inputCls} /></Label>
                  </div>
                  <Label text={tr(["Description", "الوصف", "Description"], locale)}><textarea name="description" defaultValue={editing?.description ?? ""} className={`${inputCls} min-h-16 py-2`} /></Label>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-sm font-bold"><ImagePlus size={16} /><input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>
                    <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="available" defaultChecked={editing ? Boolean(editing.available) : true} />{tr(["Disponible", "متوفر", "Available"], locale)}</label>
                  </div>
                  <div className="flex gap-2"><button disabled={saveItem.isPending || upload.isPending} className={btnPrimary}>{tr(["Enregistrer", "حفظ", "Save"], locale)}</button>{editing && <button type="button" className={btnGhost} onClick={() => setEditing(null)}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button>}</div>
                </form>
              </section>

              <section className="mt-8">
                {categories.map(c => (
                  <div key={c} className="mt-4">
                    <h3 className="font-extrabold">{c}</h3>
                    <ul className="mt-2 divide-y rounded-2xl border bg-white">
                      {items.filter(i => i.category === c).map(i => (
                        <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                          <span className={i.available ? "" : "text-slate-400 line-through"}><strong>{i.name}</strong>{i.priceLabel ? ` · ${i.priceLabel}` : ""}{i.description ? <span className="block text-slate-500">{i.description}</span> : null}</span>
                          <span className="flex gap-2"><button aria-label="Modifier" className={btnGhost} onClick={() => { setEditing(i); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil size={14} /></button><button aria-label="Supprimer" className={btnGhost} onClick={() => { if (confirm(tr(["Supprimer cet article ?", "حذف العنصر؟", "Delete this item?"], locale))) deleteItem.mutate({ id: i.id }); }}><Trash2 size={14} /></button></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {menu.data?.available && !items.length && <Empty text={tr(["Aucun article pour le moment.", "لا توجد عناصر.", "No items yet."], locale)} />}
              </section>

              <section className={`${card} mt-8`}>
                <h2 className="text-lg font-extrabold">{tr(["Photos du commerce", "صور المحل", "Business photos"], locale)} ({menu.data?.photos.length ?? 0}/12)</h2>
                <label className="mt-3 flex items-center gap-3 text-sm font-bold"><ImagePlus size={18} /><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e => { onPhotos(e.target.files); e.target.value = ""; }} /></label>
                <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">{menu.data?.photos.map(p => <div key={p.id} className="relative"><img src={p.url} alt="" className="h-32 w-full rounded-xl object-cover" /><button aria-label="Supprimer la photo" className="absolute end-2 top-2 rounded-full bg-white/90 p-1.5 text-rose-700" onClick={() => deletePhoto.mutate({ id: p.id })}><Trash2 size={14} /></button></div>)}</div>
              </section>
            </>
          )}
        </>
      )}
    </Shell>
  );
}
