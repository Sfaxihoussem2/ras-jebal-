import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { ArrowDown, ArrowUp, CalendarDays, Info, Plus } from "lucide-react";
import { toast } from "sonner";
import { priceNumber } from "@shared/siteSettings";
import type { AppRouter } from "../../../../server/routers";
import type { inferRouterOutputs } from "@trpc/server";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { known } from "../listing";
import { shortCategory } from "../pages/shared";
import { Results } from "./AdminContent";
import { AdminShell } from "./AdminShell";
import { Act, AdminOnly, CountTabs, CsvButton, DataTable, FormField, Modal, Pick, Pill, SearchBox, downloadCsv, formText } from "./table";

type Out = inferRouterOutputs<AppRouter>["admin"];
const onError = (e: { message: string }) => { toast.error(e.message); };
const saved = (l: Locale) => toast.success(tr(["Enregistré", "تم الحفظ", "Saved"], l));
const has = (q: string, ...fields: (string | null | undefined)[]) => !q.trim() || fields.some(f => f?.toLocaleLowerCase("fr").includes(q.trim().toLocaleLowerCase("fr")));
const ALL: T3 = ["Tous", "الكل", "All"]; const EDIT: T3 = ["Modifier", "تعديل", "Edit"]; const VIEW: T3 = ["Voir", "عرض", "View"]; const ACTIONS: T3 = ["Actions", "الإجراءات", "Actions"]; const STATE: T3 = ["État", "الحالة", "Status"]; const CATEGORY: T3 = ["Catégorie", "الفئة", "Category"];
const Submit = ({ locale, busy, label = ["Enregistrer", "حفظ", "Save"] }: { locale: Locale; busy: boolean; label?: T3 }) => <button className="nd-btn" disabled={busy}>{busy ? "…" : tr(label, locale)}</button>;

/* ------------------------------ Professionnels (08.02) ------------------------------ */
type Biz = Out["businesses"][number];
const TEXTS = ["subcategory", "description", "address", "phone", "whatsapp", "hours", "website", "facebook", "instagram", "gps"] as const;
/** Part des informations utiles qui sont remplies. */
const completeness = (b: Biz) => { const v = [b.subcategory, b.description, b.address, known(b.phone) ?? known(b.whatsapp), b.hours, b.logoUrl, known(b.website) ?? known(b.facebook) ?? known(b.instagram)]; return Math.round((v.filter(x => known(x)).length / v.length) * 100); };
const bizState = (b: Biz) => (b.hiddenAt ? "hidden" : completeness(b) < 50 ? "todo" : "live");

export function NdAdminBusinesses() {
  const isAdmin = useAuth().user?.role === "admin"; const utils = trpc.useUtils();
  const list = trpc.admin.businesses.useQuery(undefined, { enabled: isAdmin }); const cats = trpc.admin.categories.useQuery(undefined, { enabled: isAdmin });
  const [tab, setTab] = useState<"all" | "live" | "todo" | "hidden">("all"); const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [picked, setPicked] = useState<number[]>([]); const [edit, setEdit] = useState<Biz | "new" | null>(null);
  const refresh = () => { void utils.admin.invalidate(); void utils.catalog.invalidate(); };
  const set = trpc.admin.setBusinesses.useMutation({ onSettled: refresh, onSuccess: () => setPicked([]), onError });
  const save = trpc.admin.saveBusiness.useMutation({ onSuccess: () => { refresh(); setEdit(null); }, onError });
  const items = list.data ?? [];
  const rows = items.filter(b => (tab === "all" || bizState(b) === tab) && (!cat || b.category === cat) && has(q, b.name, b.phone, b.whatsapp, b.address, b.subcategory));
  const suspend = (ids: number[], locale: Locale) => { const reason = prompt(tr(["Motif de la suspension (envoyé au gérant) :", "سبب التعليق (يُرسل إلى صاحب النشاط):", "Reason for suspending (sent to the owner):"], locale))?.trim(); if (reason) set.mutate({ ids, hidden: true, reason }, { onSuccess: () => saved(locale) }); };
  const submit = (e: FormEvent<HTMLFormElement>, locale: Locale) => { e.preventDefault(); const f = formText(e.currentTarget); save.mutate({ ...(edit !== "new" && edit ? { id: edit.id } : { name: f("name") }), category: f("category"), ...(Object.fromEntries(TEXTS.map(k => [k, k === "gps" ? f(k).replace(/\s+/g, "") : f(k)])) as Record<(typeof TEXTS)[number], string>) }, { onSuccess: () => saved(locale) }); };
  const states = (l: Locale) => ({ live: <Pill tone="ok">{tr(["Active", "نشط", "Active"], l)}</Pill>, todo: <Pill tone="wait">{tr(["À compléter", "يتطلّب إكمالًا", "To complete"], l)}</Pill>, hidden: <Pill tone="off">{tr(["Suspendue", "معلّق", "Suspended"], l)}</Pill> });
  const n = (s: string) => items.filter(b => bizState(b) === s).length;
  const options = (l: Locale) => (cats.data ?? []).map(c => [c.name, c.labelFr && l !== "ar" ? c.labelFr : shortCategory(c.name, l)] as [string, string]);
  const b = edit && edit !== "new" ? edit : null;
  return (
    <AdminShell title={["Professionnels", "المهنيون", "Businesses"]} intro={["Une page par commerce. Suspendre une page cache aussi ses produits et ses offres.", "صفحة واحدة لكل مهني. تعليق الصفحة يخفي منتجاتها وعروضها أيضًا.", "One page per business. Suspending a page also hides its products and offers."]}>
      {locale => <AdminOnly locale={locale}>
        <div className="mb-5 flex flex-wrap gap-2"><button type="button" className="nd-btn nd-btn--m" onClick={() => setEdit("new")}><Plus size={16} aria-hidden />{tr(["Ajouter un commerce", "إضافة مهني", "Add a business"], locale)}</button><CsvButton locale={locale} onClick={() => downloadCsv("commerces", ["Nom", "Catégorie", "Sous-catégorie", "Adresse", "Téléphone", "WhatsApp", "Complétude %", "État"], rows.map(x => [x.name, x.category, known(x.subcategory), known(x.address), known(x.phone), known(x.whatsapp), completeness(x), x.hiddenAt ? "Suspendue" : x.pausedAt ? "En pause" : "Active"]))} /></div>
        <CountTabs value={tab} onChange={t => { setTab(t); setPicked([]); }} locale={locale} options={[["all", ALL, items.length], ["live", ["Actives", "نشط", "Active"], n("live")], ["todo", ["À compléter", "يتطلّب إكمالًا", "To complete"], n("todo")], ["hidden", ["Suspendues", "معلّق", "Suspended"], n("hidden")]]} />
        <div className="mb-4 flex flex-wrap gap-3"><SearchBox value={q} onChange={setQ} placeholder={tr(["Nom, téléphone, adresse", "اسم، هاتف، عنوان", "Name, phone, address"], locale)} /><Pick value={cat} onChange={setCat} label={tr(CATEGORY, locale)} options={options(locale)} /></div>
        {picked.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-4 rounded-[10px] bg-[var(--nd-brand-soft)] px-4 py-3 text-[14px]"><strong>{tr([`${picked.length} sélectionné(s)`, `${picked.length} عناصر محدّدة`, `${picked.length} selected`], locale)}</strong>
          <Act danger disabled={set.isPending} onClick={() => suspend(picked, locale)}>{tr(["Suspendre", "تعليق", "Suspend"], locale)}</Act><Act disabled={set.isPending} onClick={() => set.mutate({ ids: picked, hidden: false }, { onSuccess: () => saved(locale) })}>{tr(["Réactiver", "إعادة التفعيل", "Reactivate"], locale)}</Act>
          <Pick value="" label={tr(["Changer de catégorie…", "تغيير الفئة…", "Change category…"], locale)} options={options(locale)} onChange={c => { if (c && confirm(tr([`Déplacer ${picked.length} commerce(s) ?`, `نقل ${picked.length} مهني؟`, `Move ${picked.length} business(es)?`], locale))) set.mutate({ ids: picked, category: c }, { onSuccess: () => saved(locale) }); }} /></div>}
        <Results loading={list.isLoading} error={list.isError} empty={false} locale={locale}><DataTable rows={rows} locale={locale} resetKey={`${tab}|${q}|${cat}`} selected={picked} onSelect={setPicked} name={x => x.name} columns={[
          { head: ["Commerce", "المهني", "Business"], cell: x => <><span className="block font-semibold"><bdi>{x.name}</bdi></span>{known(x.subcategory) && <span className="block max-w-64 truncate text-[12.5px] text-[var(--nd-muted)]"><bdi>{x.subcategory}</bdi></span>}</> },
          { head: CATEGORY, cell: x => shortCategory(x.category, locale) },
          { head: ["Complétude", "اكتمال الصفحة", "Completeness"], cell: x => { const c = completeness(x); return <span className="flex items-center gap-2"><span aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--nd-line)]"><span className={`block h-full ${c < 60 ? "bg-[var(--nd-promo)]" : "bg-[var(--nd-brand)]"}`} style={{ width: `${c}%` }} /></span><span dir="ltr" className="text-[12.5px] font-semibold">{c}%</span></span>; } },
          { head: ["Gérant", "المسيّر", "Owner"], cell: x => x.owned ? tr(["Rattaché", "مرتبط بحساب", "Linked"], locale) : <span className="text-[var(--nd-placeholder)]">—</span> },
          { head: STATE, cell: x => !x.hiddenAt && x.pausedAt ? <Pill tone="off">{tr(["En pause (gérant)", "مخفية من صاحبها", "Paused by owner"], locale)}</Pill> : states(locale)[bizState(x)] },
          { head: ACTIONS, cell: x => <span className="flex gap-3">{!x.hiddenAt && <Link href={`/commerces/${x.slug}`} className="nd-link text-[13.5px]">{tr(VIEW, locale)}</Link>}<Act onClick={() => setEdit(x)}>{tr(EDIT, locale)}</Act>{x.hiddenAt ? <Act disabled={set.isPending} onClick={() => set.mutate({ ids: [x.id], hidden: false }, { onSuccess: () => saved(locale) })}>{tr(["Réactiver", "إعادة التفعيل", "Reactivate"], locale)}</Act> : <Act danger disabled={set.isPending} onClick={() => suspend([x.id], locale)}>{tr(["Suspendre", "تعليق", "Suspend"], locale)}</Act>}</span> },
        ]} /></Results>
        {edit && <Modal locale={locale} onClose={() => setEdit(null)} title={b ? b.name : tr(["Ajouter un commerce", "إضافة مهني", "Add a business"], locale)}><form onSubmit={e => submit(e, locale)} className="grid gap-4 sm:grid-cols-2">
          {b ? <p className="text-[13px] text-[var(--nd-muted)] sm:col-span-2">{tr(["Le nom se corrige dans", "يُصحَّح الاسم في", "The name is edited in"], locale)} <Link href="/admin/noms-commerces" className="nd-link">{tr(["Noms des commerces", "أسماء المحلات", "Business names"], locale)}</Link>.</p> : <FormField label={tr(["Nom", "الاسم", "Name"], locale)} name="name" required minLength={2} maxLength={255} />}
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(CATEGORY, locale)}</span><select name="category" required defaultValue={b?.category ?? ""} className="nd-input"><option value="" disabled>—</option>{b && !options(locale).some(([k]) => k === b.category) && <option value={b.category}>{b.category}</option>}{options(locale).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          {([["subcategory", ["Activité précise", "النشاط بالتحديد", "Specific activity"]], ["phone", ["Téléphone", "الهاتف", "Phone"]], ["whatsapp", ["WhatsApp", "واتساب", "WhatsApp"]], ["address", ["Adresse", "العنوان", "Address"]], ["hours", ["Horaires", "أوقات العمل", "Opening hours"]], ["website", ["Site web", "الموقع", "Website"]], ["facebook", ["Facebook", "فيسبوك", "Facebook"]], ["instagram", ["Instagram", "إنستغرام", "Instagram"]], ["gps", ["Position sur la carte (ex. 37.2138,10.1281)", "الموقع على الخريطة (مثال 37.2138,10.1281)", "Map position (e.g. 37.2138,10.1281)"]]] as [(typeof TEXTS)[number], T3][]).map(([k, l]) => <FormField key={k} name={k} label={tr(l, locale)} maxLength={k === "phone" || k === "whatsapp" ? 255 : 500} defaultValue={(b && known(b[k])) || ""} />)}
          <div className="sm:col-span-2"><FormField area name="description" label={tr(["Description", "الوصف", "Description"], locale)} maxLength={5000} defaultValue={(b && known(b.description)) || ""} /></div>
          <div className="sm:col-span-2"><Submit locale={locale} busy={save.isPending} /></div>
        </form></Modal>}
      </AdminOnly>}
    </AdminShell>
  );
}

/* -------------------------------- Catégories (08.05) -------------------------------- */
export function NdAdminCategories() {
  const isAdmin = useAuth().user?.role === "admin"; const utils = trpc.useUtils(); const list = trpc.admin.categories.useQuery(undefined, { enabled: isAdmin });
  const [openId, setOpenId] = useState<number | "new" | null>(null);
  const refresh = () => { void utils.admin.categories.invalidate(); void utils.catalog.invalidate(); };
  const opts = { onSuccess: refresh, onError };
  const add = trpc.admin.addCategory.useMutation(opts); const set = trpc.admin.setCategory.useMutation(opts); const order = trpc.admin.orderCategories.useMutation(opts); const remove = trpc.admin.deleteCategory.useMutation(opts);
  const items = list.data ?? []; const c = typeof openId === "number" ? items.find(x => x.id === openId) : undefined;
  const label = (x: (typeof items)[number], l: Locale) => (l === "ar" ? x.labelAr : l === "en" ? x.labelEn : x.labelFr) || shortCategory(x.name, l);
  const move = (i: number, by: number) => { const ids = items.map(x => x.id); [ids[i], ids[i + by]] = [ids[i + by], ids[i]]; order.mutate({ ids }); };
  const toggle = (x: (typeof items)[number]) => set.mutate({ id: x.id, labelFr: x.labelFr || shortCategory(x.name, "fr"), labelAr: x.labelAr ?? "", labelEn: x.labelEn ?? "", hidden: !x.hiddenAt });
  const submit = (e: FormEvent<HTMLFormElement>, l: Locale) => { e.preventDefault(); const f = formText(e.currentTarget); const labels = { labelFr: f("fr"), labelAr: f("ar"), labelEn: f("en") }; const done = { onSuccess: () => { saved(l); if (!c) setOpenId(null); } }; if (c) set.mutate({ id: c.id, ...labels, hidden: !!c.hiddenAt }, done); else add.mutate(labels, done); };
  return (
    <AdminShell title={["Catégories", "الفئات", "Categories"]} intro={["Nom dans les trois langues, ordre d'affichage et visibilité des catégories de commerces.", "الاسم باللغات الثلاث وترتيب الظهور وإظهار فئات المحلات.", "Names in three languages, display order and visibility of business categories."]}>
      {locale => <AdminOnly locale={locale}>
        <button type="button" className="nd-btn nd-btn--m mb-5" onClick={() => setOpenId("new")}><Plus size={16} aria-hidden />{tr(["Ajouter une catégorie", "إضافة فئة", "Add a category"], locale)}</button>
        <Results loading={list.isLoading} error={list.isError} empty={false} locale={locale}><div className="grid items-start gap-5 xl:grid-cols-[1fr_400px]">
          <section className="nd-card overflow-x-auto p-5"><table className="w-full text-[14.5px]"><thead className="bg-[var(--nd-bg)] text-[13px] text-[var(--nd-muted)]"><tr>{([["Ordre", "الترتيب", "Order"], CATEGORY, ["Commerces", "المهنيون", "Businesses"], ["Visible", "مفعّلة", "Visible"]] as T3[]).map(h => <th key={h[0]} scope="col" className="p-2.5 text-start font-semibold">{tr(h, locale)}</th>)}</tr></thead>
            <tbody>{items.map((x, i) => <tr key={x.id} className={`border-t border-[var(--nd-line-soft)] ${openId === x.id ? "bg-[var(--nd-brand-soft)]" : ""}`}>
              <td className="p-2"><span className="flex">{([[-1, ArrowUp, ["Monter", "إلى الأعلى", "Move up"]], [1, ArrowDown, ["Descendre", "إلى الأسفل", "Move down"]]] as [number, typeof ArrowUp, T3][]).map(([by, Icon, l]) => <button key={by} type="button" disabled={order.isPending || !items[i + by]} onClick={() => move(i, by)} aria-label={`${tr(l, locale)} : ${label(x, locale)}`} className="grid size-8 place-items-center rounded hover:bg-[var(--nd-bg)] disabled:opacity-25"><Icon size={16} /></button>)}</span></td>
              <td className="p-2"><button type="button" onClick={() => setOpenId(x.id)} aria-pressed={openId === x.id} className={`text-start font-bold hover:underline ${x.hiddenAt ? "text-[var(--nd-placeholder)]" : ""}`}>{label(x, locale)}</button></td><td className="p-2">{x.businesses}</td>
              <td className="p-2"><input type="checkbox" role="switch" className="nd-switch" checked={!x.hiddenAt} disabled={set.isPending} aria-label={label(x, locale)} onChange={() => toggle(x)} /></td></tr>)}</tbody></table></section>
          {openId && <form key={openId} onSubmit={e => submit(e, locale)} className="nd-card flex flex-col gap-4 p-5"><h2 className="text-[18px] font-bold">{c ? <>{tr(EDIT, locale)} : <bdi>{label(c, locale)}</bdi></> : tr(["Nouvelle catégorie", "فئة جديدة", "New category"], locale)}</h2>
            <FormField name="ar" label={tr(["Nom en arabe", "الاسم بالعربية", "Arabic name"], locale)} maxLength={160} defaultValue={c ? c.labelAr ?? shortCategory(c.name, "ar") : ""} /><FormField name="fr" label={tr(["Nom en français", "الاسم بالفرنسية", "French name"], locale)} required minLength={2} maxLength={160} defaultValue={c ? c.labelFr ?? shortCategory(c.name, "fr") : ""} /><FormField name="en" label={tr(["Nom en anglais", "الاسم بالإنجليزية", "English name"], locale)} maxLength={160} defaultValue={c?.labelEn ?? ""} />
            <div className="flex flex-wrap gap-2"><Submit locale={locale} busy={set.isPending || add.isPending} />{c && <button type="button" disabled={c.businesses > 0 || remove.isPending} onClick={() => { if (confirm(tr([`Supprimer « ${label(c, "fr")} » ?`, `حذف «${label(c, "ar")}»؟`, `Delete "${label(c, "en")}"?`], locale))) remove.mutate({ id: c.id }, { onSuccess: () => setOpenId(null) }); }} className="nd-btn nd-btn--outline !border-[var(--nd-danger)] !text-[var(--nd-danger)] disabled:opacity-40">{tr(["Supprimer", "حذف", "Delete"], locale)}</button>}</div>
            {c && c.businesses > 0 && <p className="text-[12.5px] text-[var(--nd-muted)]">{tr(["Une catégorie qui contient des commerces ne peut pas être supprimée : déplacez-les ou masquez-la.", "لا يمكن حذف فئة مرتبطة بمهنيين: انقلهم أوّلًا أو أخفِ الفئة.", "A category with businesses cannot be deleted: move them first or hide it."], locale)}</p>}
          </form>}
        </div></Results>
      </AdminOnly>}
    </AdminShell>
  );
}

/* --------------------------------- Produits (08.06) --------------------------------- */
type Product = Out["products"][number];
export function NdAdminProducts() {
  const isAdmin = useAuth().user?.role === "admin"; const utils = trpc.useUtils(); const list = trpc.admin.products.useQuery(undefined, { enabled: isAdmin });
  const [tab, setTab] = useState<"all" | "live" | "hidden">("all"); const [q, setQ] = useState(""); const [shop, setShop] = useState(""); const [sale, setSale] = useState(""); const [edit, setEdit] = useState<Product | null>(null);
  const refresh = () => { void utils.admin.products.invalidate(); void utils.catalog.invalidate(); };
  const set = trpc.admin.setProducts.useMutation({ onSettled: refresh, onError }); const save = trpc.admin.saveProduct.useMutation({ onSuccess: () => { refresh(); setEdit(null); }, onError });
  const items = list.data ?? []; const off = (p: Product) => !!p.hiddenAt || p.shopHidden;
  const rows = items.filter(p => (tab === "all" || (tab === "hidden") === off(p)) && (!shop || p.storeName === shop) && (!sale || (sale === "stock" ? p.stock !== null : p.stock === null)) && has(q, p.name, p.storeName, p.category));
  const submit = (e: FormEvent<HTMLFormElement>, l: Locale) => { e.preventDefault(); const f = formText(e.currentTarget); save.mutate({ id: edit!.id, category: f("category"), price: f("price"), oldPrice: f("oldPrice"), promotion: f("promotion"), availability: f("availability"), description: f("description"), image: f("image"), stock: f("stock") === "" ? null : Number(f("stock")) }, { onSuccess: () => saved(l) }); };
  return (
    <AdminShell title={["Produits", "المنتجات", "Products"]} intro={["Prix, stock et visibilité des produits du catalogue.", "أسعار منتجات الكتالوج ومخزونها وظهورها.", "Prices, stock and visibility of catalogue products."]}>
      {locale => <AdminOnly locale={locale}>
        <div className="mb-5"><CsvButton locale={locale} onClick={() => downloadCsv("produits", ["Produit", "Magasin", "Catégorie", "Prix", "Ancien prix", "Stock", "État"], rows.map(p => [p.name, p.storeName, known(p.category), known(p.price), known(p.oldPrice), p.stock, off(p) ? "Masqué" : "Visible"]))} /></div>
        <CountTabs value={tab} onChange={setTab} locale={locale} options={[["all", ALL, items.length], ["live", ["Visibles", "منشور", "Visible"], items.filter(p => !off(p)).length], ["hidden", ["Masqués", "مخفى", "Hidden"], items.filter(off).length]]} />
        <div className="mb-4 flex flex-wrap gap-3"><SearchBox value={q} onChange={setQ} placeholder={tr(["Nom du produit", "اسم المنتج", "Product name"], locale)} /><Pick value={shop} onChange={setShop} label={tr(["Magasin", "المحل", "Shop"], locale)} options={Array.from(new Set(items.map(p => p.storeName))).sort().map(s => [s, s])} /><Pick value={sale} onChange={setSale} label={tr(["Vente en ligne", "البيع عبر الموقع", "Online sale"], locale)} options={[["stock", tr(["En vente", "للبيع", "On sale"], locale)], ["info", tr(["Catalogue seulement", "كتالوج فقط", "Catalogue only"], locale)]]} /></div>
        <Results loading={list.isLoading} error={list.isError} empty={false} locale={locale}><DataTable rows={rows} locale={locale} resetKey={`${tab}|${q}|${shop}|${sale}`} columns={[
          { head: ["Produit", "المنتج", "Product"], cell: p => <span className="flex min-w-48 items-center gap-3">{known(p.image) ? <img src={p.image!} alt="" loading="lazy" className="size-11 shrink-0 rounded-lg bg-[var(--nd-bg)] object-cover" /> : <span className="size-11 shrink-0 rounded-lg bg-[var(--nd-line)]" />}<span><span className="block font-semibold"><bdi>{p.name}</bdi></span><bdi className="text-[12.5px] text-[var(--nd-muted)]">{known(p.category)}</bdi></span></span> },
          { head: ["Magasin", "المحل", "Shop"], cell: p => <bdi>{p.storeName}</bdi> },
          { head: ["Prix", "السعر", "Price"], cell: p => <bdi className="whitespace-nowrap">{known(p.price) ?? "—"}</bdi> },
          { head: ["Stock", "المخزون", "Stock"], cell: p => p.stock === null ? <span className="text-[12.5px] text-[var(--nd-muted)]">{tr(["Non vendu en ligne", "لا يُباع عبر الموقع", "Not sold online"], locale)}</span> : <span className={p.stock ? "" : "font-bold text-[var(--nd-danger)]"}>{p.stock}</span> },
          { head: STATE, cell: p => off(p) ? <Pill tone="off">{p.shopHidden ? tr(["Magasin suspendu", "المحل معلّق", "Shop suspended"], locale) : tr(["Masqué", "مخفى", "Hidden"], locale)}</Pill> : <Pill tone="ok">{tr(["Visible", "منشور", "Visible"], locale)}</Pill> },
          { head: ACTIONS, cell: p => <span className="flex gap-3">{!off(p) && <Link href={`/produits/${p.slug}`} className="nd-link text-[13.5px]">{tr(VIEW, locale)}</Link>}<Act onClick={() => setEdit(p)}>{tr(EDIT, locale)}</Act><Act danger={!p.hiddenAt} disabled={set.isPending} onClick={() => set.mutate({ ids: [p.id], hidden: !p.hiddenAt })}>{p.hiddenAt ? tr(["Afficher", "إظهار", "Show"], locale) : tr(["Masquer", "إخفاء", "Hide"], locale)}</Act></span> },
        ]} /></Results>
        {edit && <Modal locale={locale} title={edit.name} onClose={() => setEdit(null)}><form onSubmit={e => submit(e, locale)} className="grid gap-4 sm:grid-cols-2">
          {([["price", ["Prix", "السعر", "Price"]], ["oldPrice", ["Ancien prix", "السعر القديم", "Old price"]], ["category", CATEGORY], ["availability", ["Disponibilité", "التوفّر", "Availability"]], ["promotion", ["Promotion", "التخفيض", "Promotion"]]] as ["price", T3][]).map(([k, l]) => <FormField key={k} name={k} label={tr(l, locale)} maxLength={k === "price" ? 100 : 255} defaultValue={known(edit[k]) ?? ""} />)}
          <FormField name="stock" type="number" min={0} max={1000000} label={tr(["Stock (vide = pas de vente en ligne)", "المخزون (فارغ = لا بيع عبر الموقع)", "Stock (empty = not sold online)"], locale)} defaultValue={edit.stock ?? ""} />
          <div className="flex flex-col gap-4 sm:col-span-2"><FormField name="image" dir="ltr" maxLength={1000} label={tr(["Adresse de l'image", "رابط الصورة", "Image address"], locale)} defaultValue={known(edit.image) ?? ""} /><FormField area name="description" maxLength={5000} label={tr(["Description", "الوصف", "Description"], locale)} defaultValue={known(edit.description) ?? ""} /><Submit locale={locale} busy={save.isPending} /></div>
        </form></Modal>}
      </AdminOnly>}
    </AdminShell>
  );
}

/* ----------------------------------- Offres (08.07) ----------------------------------- */
type Offer = Out["offers"]["items"][number]; type Proposal = Out["offers"]["proposals"][number];
/** Jour à Tunis (UTC+1), au format des champs de date. */
const tunisDay = (d: Date | string) => new Date(+new Date(d) + 3_600_000).toISOString().slice(0, 10);
const offerState = (o: Offer) => o.status !== "approved" ? (o.status === "expired" ? "ended" : "stopped") : +new Date(o.expiresAt) < Date.now() ? "ended" : +new Date(o.startsAt) > Date.now() ? "planned" : "live";
const OFFER: Record<ReturnType<typeof offerState>, [T3, "ok" | "info" | "off" | "bad"]> = { live: [["En cours", "سارية", "Live"], "ok"], planned: [["Programmée", "مجدولة", "Scheduled"], "info"], ended: [["Terminée", "منتهية", "Ended"], "off"], stopped: [["Arrêtée", "موقوفة", "Stopped"], "bad"] };

export function NdAdminOffers() {
  const utils = trpc.useUtils(); const list = trpc.admin.offers.useQuery(); const shops = trpc.admin.shops.useQuery();
  const [tab, setTab] = useState<"proposals" | "all" | keyof typeof OFFER>(location.search.includes("onglet=proposals") ? "proposals" : "all"); const [q, setQ] = useState(""); const [edit, setEdit] = useState<{ offer?: Offer; proposal?: Proposal } | null>(null);
  const refresh = () => { void utils.admin.invalidate(); void utils.catalog.invalidate(); };
  const set = trpc.admin.setOffer.useMutation({ onSettled: refresh, onError }); const refuse = trpc.admin.refuseProposal.useMutation({ onSettled: refresh, onError });
  const items = list.data?.items ?? []; const proposals = list.data?.proposals ?? []; const n = (s: string) => items.filter(o => offerState(o) === s).length;
  const rows = items.filter(o => (tab === "all" || offerState(o) === tab) && has(q, o.title, o.merchantName, o.category));
  const day = (d: Date | string) => tunisDay(d).split("-").reverse().join("/");
  return (
    <AdminShell title={["Offres", "العروض", "Offers"]} intro={["Une offre apparaît et disparaît toute seule à ses dates.", "يظهر العرض ويختفي تلقائيًا حسب تاريخيه.", "An offer appears and disappears by itself on its dates."]}>
      {locale => <>
        <div className="mb-5 flex flex-wrap gap-2"><button type="button" className="nd-btn nd-btn--m" onClick={() => setEdit({})}><Plus size={16} aria-hidden />{tr(["Créer une offre", "إنشاء عرض", "Create an offer"], locale)}</button><CsvButton locale={locale} onClick={() => downloadCsv("offres", ["Offre", "Commerce", "Du", "Au", "Prix normal", "Prix réduit", "État"], rows.map(o => [o.title, o.merchantName, tunisDay(o.startsAt), tunisDay(o.expiresAt), o.originalPrice, o.discountedPrice, OFFER[offerState(o)][0][0]]))} /></div>
        <CountTabs value={tab} onChange={setTab} locale={locale} options={[["all", ["Toutes", "الكل", "All"], items.length], ["live", ["En cours", "سارية", "Live"], n("live")], ["planned", ["Programmées", "مجدولة", "Scheduled"], n("planned")], ["proposals", ["À valider", "في الانتظار", "To review"], proposals.length], ["ended", ["Terminées", "منتهية", "Ended"], n("ended")], ["stopped", ["Arrêtées", "موقوفة", "Stopped"], n("stopped")]]} />
        <Results loading={list.isLoading} error={list.isError} empty={tab === "proposals" && !proposals.length} locale={locale}>{tab === "proposals"
          ? <div className="flex flex-col gap-4">{proposals.map(p => <article key={p.id} className="nd-card flex flex-col gap-3 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-[17px] font-bold" dir="auto">{p.payload.title || p.name}</h2><p className="text-[12.5px] text-[var(--nd-muted)]"><bdi>{p.name}</bdi> · <a href={`tel:${p.phone.replace(/\s+/g, "")}`} dir="ltr" className="nd-link">{p.phone}</a> · {formatDate(p.createdAt, locale)}</p></div>
            <div className="flex gap-2"><button type="button" className="nd-btn nd-btn--m !h-9" onClick={() => setEdit({ proposal: p })}>{tr(["Préparer l'offre", "تحضير العرض", "Prepare the offer"], locale)}</button><button type="button" disabled={refuse.isPending} className="nd-btn nd-btn--m nd-btn--outline !h-9 !border-[var(--nd-danger)] !text-[var(--nd-danger)]" onClick={() => { const reason = prompt(tr(["Motif du refus (envoyé au commerçant) :", "سبب الرفض (يُرسل إلى التاجر):", "Reason for refusal (sent to the business):"], locale))?.trim(); if (reason) refuse.mutate({ id: p.id, reason }); }}>{tr(["Refuser", "رفض", "Refuse"], locale)}</button></div></div>
            <p className="whitespace-pre-line rounded-[10px] bg-[var(--nd-bg)] p-3 text-[14px]" dir="auto">{p.message}</p></article>)}</div>
          : <><div className="mb-4 flex"><SearchBox value={q} onChange={setQ} placeholder={tr(["Titre ou commerce", "عنوان العرض أو المحل", "Title or business"], locale)} /></div>
            <DataTable rows={rows} locale={locale} resetKey={`${tab}|${q}`} columns={[
              { head: ["Offre", "العرض", "Offer"], cell: o => <span className="flex min-w-48 items-center gap-3">{o.image ? <img src={o.image} alt="" loading="lazy" className="size-11 shrink-0 rounded-lg object-cover" /> : <span className="size-11 shrink-0 rounded-lg bg-[var(--nd-line)]" />}<span><span className="block font-semibold"><bdi>{o.title}</bdi></span><bdi className="text-[12.5px] text-[var(--nd-muted)]">{o.category}</bdi></span></span> },
              { head: ["Commerce", "المحل", "Business"], cell: o => <bdi>{o.merchantName}</bdi> },
              { head: ["Période", "الفترة", "Dates"], cell: o => <span dir="ltr" className="whitespace-nowrap text-[13px]">{day(o.startsAt)} → {day(o.expiresAt)}</span> },
              { head: ["Prix", "السعر", "Price"], cell: o => <span className="whitespace-nowrap"><bdi>{o.discountedPrice ?? "—"}</bdi>{o.discountPercentage ? <span dir="ltr" className="ms-2 font-bold text-[var(--nd-promo)]">-{o.discountPercentage}%</span> : null}</span> },
              { head: STATE, cell: o => { const [l, tone] = OFFER[offerState(o)]; return <Pill tone={tone}>{tr(l, locale)}</Pill>; } },
              { head: ACTIONS, cell: o => { const s = offerState(o); return <span className="flex gap-3">{(s === "live" || s === "ended") && <Link href={`/offres/${o.slug}`} className="nd-link text-[13.5px]">{tr(VIEW, locale)}</Link>}<Act onClick={() => setEdit({ offer: o })}>{tr(EDIT, locale)}</Act>{s === "stopped" ? <Act disabled={set.isPending} onClick={() => set.mutate({ id: o.id, status: "approved" })}>{tr(["Reprendre", "استئناف", "Resume"], locale)}</Act> : s !== "ended" && <Act danger disabled={set.isPending} onClick={() => { if (confirm(tr(["Arrêter cette offre maintenant ?", "إيقاف هذا العرض الآن؟", "Stop this offer now?"], locale))) set.mutate({ id: o.id, status: "unavailable" }); }}>{tr(["Arrêter", "إيقاف", "Stop"], locale)}</Act>}</span>; } },
            ]} /></>}</Results>
        {edit && <OfferForm locale={locale} {...edit} shops={shops.data ?? []} onClose={() => setEdit(null)} onDone={() => { refresh(); setEdit(null); saved(locale); }} />}
      </>}
    </AdminShell>
  );
}
function OfferForm({ offer, proposal, shops, onClose, onDone, locale }: { offer?: Offer; proposal?: Proposal; shops: Out["shops"]; onClose: () => void; onDone: () => void; locale: Locale }) {
  const save = trpc.admin.saveOffer.useMutation({ onSuccess: onDone, onError }); const upload = trpc.immobilier.uploadImage.useMutation({ onError: () => toast.error(tr(["L'envoi de la photo a échoué.", "فشل إرسال الصورة.", "Photo upload failed."], locale)) });
  const [image, setImage] = useState(offer?.image ?? ""); const p = proposal?.payload ?? {}; const today = tunisDay(new Date());
  // « 18 DT (24 DT) » : prix réduit, puis prix normal entre parenthèses.
  const [now, before] = [p.price?.split("(")[0], p.price?.split("(")[1]?.replace(")", "")].map(v => (priceNumber(v) === null || v?.includes("%") ? "" : v!.trim()));
  const shop = shops.find(s => (offer ? s.name === offer.merchantName : String(s.id) === p.businessId)); const [shopId, setShopId] = useState(shop ? String(shop.id) : ""); const chosen = shops.find(s => String(s.id) === shopId);
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = formText(e.currentTarget); save.mutate({ id: offer?.id, requestId: proposal?.id, businessId: Number(shopId), title: f("title"), description: f("description"), category: offer?.category ?? (chosen ? shortCategory(chosen.category, "fr").slice(0, 160) : ""), image, originalPrice: f("before"), discountedPrice: f("now"), from: f("from"), to: f("to") }); };
  const pick = async (file?: File) => { if (!file) return; if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) { toast.error(tr(["JPG, PNG ou WebP, 5 Mo maximum.", "JPG أو PNG أو WebP، 5 ميغا كحد أقصى.", "JPG, PNG or WebP, 5 MB max."], locale)); return; } const data = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(file); }); const sent = await upload.mutateAsync({ data: data.split(",")[1] ?? "", contentType: file.type as "image/jpeg" }).catch(() => null); if (sent) setImage(sent.url); };
  return (
    <Modal locale={locale} onClose={onClose} title={offer ? offer.title : tr(["Créer une offre", "إنشاء عرض", "Create an offer"], locale)}><form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className="flex flex-col gap-1.5 sm:col-span-2"><span className="nd-label">{tr(["Commerce", "المحل", "Business"], locale)}</span><select required value={shopId} onChange={e => setShopId(e.target.value)} className="nd-input"><option value="" disabled>—</option>{shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <div className="flex flex-col gap-4 sm:col-span-2"><FormField name="title" required minLength={4} maxLength={255} label={tr(["Titre", "العنوان", "Title"], locale)} defaultValue={offer?.title ?? p.title ?? ""} /><FormField area name="description" required minLength={5} maxLength={5000} label={tr(["Description et conditions", "الوصف والشروط", "Description and conditions"], locale)} defaultValue={offer?.description ?? ""} />{proposal && <p className="whitespace-pre-line rounded-[10px] bg-[var(--nd-bg)] p-3 text-[13.5px]" dir="auto">{proposal.message}</p>}</div>
      <FormField name="before" maxLength={100} label={tr(["Prix normal", "السعر الأصلي", "Regular price"], locale)} defaultValue={offer?.originalPrice ?? before} placeholder="20 TND" /><FormField name="now" maxLength={100} label={tr(["Prix réduit", "السعر بعد التخفيض", "Reduced price"], locale)} defaultValue={offer?.discountedPrice ?? now} placeholder="14 TND" />
      <FormField name="from" type="date" required label={tr(["Du", "من", "From"], locale)} defaultValue={offer ? tunisDay(offer.startsAt) : p.from || today} /><FormField name="to" type="date" required min={offer ? undefined : today} label={tr(["Au (inclus)", "إلى (ضمنًا)", "To (included)"], locale)} defaultValue={offer ? tunisDay(offer.expiresAt) : p.to || ""} />
      <div className="flex items-center gap-3 sm:col-span-2">{image && <img src={image} alt="" className="size-16 rounded-lg object-cover" />}<label className="nd-btn nd-btn--m nd-btn--outline cursor-pointer focus-within:outline focus-within:outline-2">{upload.isPending ? "…" : tr(["Choisir une photo", "اختيار صورة", "Choose a photo"], locale)}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { void pick(e.target.files?.[0]); e.target.value = ""; }} /></label>{image && <Act danger onClick={() => setImage("")}>{tr(["Retirer", "إزالة", "Remove"], locale)}</Act>}</div>
      <div className="sm:col-span-2"><Submit locale={locale} busy={save.isPending || upload.isPending} label={offer ? undefined : ["Publier l'offre", "نشر العرض", "Publish the offer"]} /></div>
    </form></Modal>
  );
}

/* --------------------------------- Événements (08.08) --------------------------------- */
export function NdAdminEvents() {
  const isAdmin = useAuth().user?.role === "admin"; const utils = trpc.useUtils(); const list = trpc.admin.events.useQuery();
  const [tab, setTab] = useState<"soon" | "pending" | "past" | "off">("soon"); const [q, setQ] = useState("");
  const act = trpc.directory.moderate.useMutation({ onSettled: () => { void utils.admin.invalidate(); void utils.directory.invalidate(); }, onError });
  const items = list.data ?? []; type Event = (typeof items)[number]; const today = tunisDay(new Date());
  const state = (e: Event) => e.status === "pending" ? "pending" : e.status === "rejected" || e.status === "unavailable" ? "off" : (e.attrs.endDate || e.attrs.date || "9999") < today || e.status === "expired" ? "past" : "soon";
  const rows = items.filter(e => state(e) === tab && has(q, e.title, e.attrs.organizer, e.attrs.place)).sort((a, b) => (a.attrs.date ?? "").localeCompare(b.attrs.date ?? "") * (tab === "past" ? -1 : 1)); const n = (s: string) => items.filter(e => state(e) === s).length;
  const refuse = (e: Event, action: "rejected" | "unavailable", l: Locale) => { const reason = action === "rejected" ? prompt(tr(["Motif du refus (envoyé à l'organisateur) :", "سبب الرفض (يُرسل إلى المنظّم):", "Reason for refusal (sent to the organiser):"], l))?.trim() : confirm(tr(["Retirer cet événement du site ?", "سحب هذه الفعالية من الموقع؟", "Remove this event from the site?"], l)) ? "" : undefined; if (reason !== undefined && (reason || action === "unavailable")) act.mutate({ id: e.id, action, reason: reason || undefined }); };
  return (
    <AdminShell title={["Événements", "الفعاليات", "Events"]} intro={["Un événement passé disparaît tout seul de l'agenda.", "تُخفى الفعالية تلقائيًا من الأجندة بعد انتهائها.", "A past event leaves the calendar by itself."]}>
      {locale => <>
        <div className="mb-5 flex flex-wrap gap-2"><Link href="/evenements/proposer" className="nd-btn nd-btn--m"><Plus size={16} aria-hidden />{tr(["Ajouter un événement", "إضافة فعالية", "Add an event"], locale)}</Link><Link href="/evenements" className="nd-btn nd-btn--m nd-btn--outline"><CalendarDays size={16} aria-hidden />{tr(["Voir l'agenda", "عرض التقويم", "View the calendar"], locale)}</Link></div>
        <CountTabs value={tab} onChange={setTab} locale={locale} options={[["soon", ["À venir", "القادمة", "Upcoming"], n("soon")], ["pending", ["À valider", "في الانتظار", "To review"], n("pending")], ["past", ["Passés", "منتهية", "Past"], n("past")], ["off", ["Refusés ou retirés", "مرفوضة أو مسحوبة", "Refused or removed"], n("off")]]} />
        <div className="mb-4 flex"><SearchBox value={q} onChange={setQ} placeholder={tr(["Nom, lieu ou organisateur", "اسم الفعالية أو المكان أو المنظّم", "Name, place or organiser"], locale)} /></div>
        <Results loading={list.isLoading} error={list.isError} empty={false} locale={locale}><DataTable rows={rows} locale={locale} resetKey={`${tab}|${q}`} columns={[
          { head: ["Événement", "الفعالية", "Event"], cell: e => <span className="flex min-w-48 items-center gap-3"><span dir="ltr" className="rounded-lg bg-[var(--nd-brand-soft)] px-2 py-1 text-[12.5px] font-bold text-[var(--nd-brand)]">{(e.attrs.date ?? "").split("-").slice(1).reverse().join("/") || "—"}</span><span><span className="block font-semibold"><bdi>{e.title}</bdi></span><bdi className="text-[12.5px] text-[var(--nd-muted)]">{e.attrs.subtype || e.attrs.category}</bdi></span></span> },
          { head: ["Organisateur", "المنظّم", "Organiser"], cell: e => <bdi>{e.attrs.organizer || e.contactName || "—"}</bdi> },
          { head: ["Date", "التاريخ", "Date"], cell: e => <span dir="ltr" className="whitespace-nowrap">{(e.attrs.date ?? "—").split("-").reverse().join("/")}{e.attrs.time && ` · ${e.attrs.time}`}</span> },
          { head: ["Lieu", "المكان", "Place"], cell: e => <bdi>{e.attrs.place || e.address || "—"}</bdi> }, { head: ["Tarif", "التعريفة", "Price"], cell: e => <bdi>{e.priceLabel || (e.attrs.entry === "Gratuit" ? tr(["Gratuit", "مجاني", "Free"], locale) : e.attrs.entry === "Payant" ? tr(["Payant", "بمقابل", "Paid"], locale) : "—")}</bdi> },
          { head: ACTIONS, cell: e => <span className="flex gap-3">{e.status === "approved" && <Link href={`/evenements/${e.slug}`} className="nd-link text-[13.5px]">{tr(VIEW, locale)}</Link>}{isAdmin && <Link href={`/pro/publier?edit=${e.id}`} className="nd-link text-[13.5px]">{tr(EDIT, locale)}</Link>}{e.status !== "approved" && e.status !== "expired" && <Act disabled={act.isPending} onClick={() => act.mutate({ id: e.id, action: "approved" })}>{tr(["Publier", "نشر", "Publish"], locale)}</Act>}{e.status === "pending" && <Act danger disabled={act.isPending} onClick={() => refuse(e, "rejected", locale)}>{tr(["Refuser", "رفض", "Refuse"], locale)}</Act>}{e.status === "approved" && <Act danger disabled={act.isPending} onClick={() => refuse(e, "unavailable", locale)}>{tr(["Retirer", "سحب", "Remove"], locale)}</Act>}</span> },
        ]} /></Results>
        <p className="mt-5 flex items-center gap-2 rounded-[10px] bg-[var(--nd-brand-soft)] p-3 text-[13.5px] text-[var(--nd-brand)]"><Info size={16} className="shrink-0" aria-hidden />{tr(["Les événements proposés par les visiteurs passent toujours par « À valider ».", "الفعاليات المقترحة تمرّ دائمًا عبر المراجعة.", "Events suggested by visitors always go through review."], locale)}</p>
      </>}
    </AdminShell>
  );
}
