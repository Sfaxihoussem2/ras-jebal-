import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { Clock, Eye, Image as ImageIcon, MessageCircle, Pencil, Phone, Plus, Share2, ShoppingBag, Tag } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { formatDate, whatsappUrl } from "@/pages/directory/shared";
import { Bars, Kpi, ProHead, ProShell, type ProCtx } from "./ProShell";
import { ProLanding } from "./ProLanding";

const showError = (e: { message: string }) => { toast.error(e.message); };
const known = (v?: string | null) => (v && !/^non trouv/i.test(v.trim()) ? v : "");

/** Part des informations utiles remplies, pour inviter à compléter la fiche. */
function completeness(b: ProCtx["current"]["business"]) {
  const fields = [b.description, b.hours, b.phone, b.whatsapp, b.address, b.prices, b.products, b.logoUrl];
  return Math.round((fields.filter(f => known(f)).length / fields.length) * 100);
}

/* ----------------------------- Tableau de bord (07.03) ----------------------------- */
export function NdProDashboard() {
  return <ProShell empty={l => <ProLanding locale={l} />}>{ctx => <Dashboard {...ctx} />}</ProShell>;
}
function Dashboard({ locale, current, displayName }: ProCtx) {
  const stats = trpc.pro.stats.useQuery({ businessId: current.business.id, days: 30 });
  const inbox = trpc.account.inbox.useQuery();
  const s = stats.data;
  const total = (t: string) => s?.totals.find(x => x.type === t);
  const pct = completeness(current.business);
  const share = () => { const url = `${location.origin}/commerces/${current.business.slug}`; if (navigator.share) void navigator.share({ title: displayName, url }).catch(() => undefined); else navigator.clipboard?.writeText(url).then(() => toast.success(tr(["Lien copié", "تم نسخ الرابط", "Link copied"], locale)), () => toast.error(url)); };
  const actions: [string | (() => void), typeof Plus, T3][] = [["/pro/menu", ShoppingBag, ["Ajouter un produit", "إضافة منتج", "Add a product"]], ["/pro/menu", ImageIcon, ["Ajouter des photos", "إضافة صور", "Add photos"]], ["/pro/fiche#horaires", Clock, ["Modifier les horaires", "تعديل الأوقات", "Edit hours"]], ["/pro/menu", Pencil, ["Mettre à jour la carte", "تحديث القائمة", "Update the menu"]], [share, Share2, ["Partager ma page", "مشاركة صفحتي", "Share my page"]], ["/pro/offres", Tag, ["Créer une offre", "إنشاء عرض", "Create an offer"]]];
  const items = (inbox.data?.items ?? []).slice(0, 3) as { id: number; title: string; message: string; createdAt: string | Date; url: string | null }[];
  return (
    <>
      <ProHead title={tr([`Bienvenue, ${displayName}`, `مرحبًا، ${displayName}`, `Welcome, ${displayName}`], locale)} intro={tr(["Votre page est publiée. Chiffres des 30 derniers jours.", "صفحتك منشورة · أرقام آخر 30 يومًا", "Your page is live. Figures for the last 30 days."], locale)} action={<Link href="/pro/offres" className="nd-btn nd-btn--m"><Plus size={18} aria-hidden />{tr(["Ajouter une offre", "إضافة عرض", "Add an offer"], locale)}</Link>} />
      <section className="nd-card mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <p className="flex items-center gap-3 font-bold">{tr(["État de la page", "حالة الصفحة", "Page status"], locale)} <span className="rounded-full bg-[#e7f6ec] px-3 py-0.5 text-[13px] text-[#067647]">● {tr(["Active", "نشط", "Live"], locale)}</span></p>
        <div className="min-w-60 flex-1 sm:max-w-80"><p className="mb-1.5 text-[14px] font-semibold">{tr([`Page complétée : ${pct}%`, `اكتمال الصفحة: ${pct}%`, `Page completed: ${pct}%`], locale)}</p><div className="h-2 rounded-full bg-[var(--nd-line)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={tr(["Complétude de la page", "اكتمال الصفحة", "Page completeness"], locale)}><div className="h-full rounded-full bg-[var(--nd-brand)]" style={{ width: `${pct}%` }} /></div>{pct < 100 && <Link href="/pro/fiche" className="nd-link mt-1.5 inline-block text-[13px]">{tr(["Compléter ma page", "أكمل معلومات صفحتك", "Complete my page"], locale)}</Link>}</div>
      </section>
      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi icon={Eye} label={tr(["Visites de la page", "زيارات الصفحة", "Page visits"], locale)} value={total("view")?.now ?? current.views} change={total("view")?.change} />
        <Kpi icon={Phone} label={tr(["Clics « Appeler »", "نقرات الهاتف", "Call clicks"], locale)} value={total("call")?.now ?? current.calls} change={total("call")?.change} />
        <Kpi icon={MessageCircle} label={tr(["Clics WhatsApp", "نقرات واتساب", "WhatsApp clicks"], locale)} value={total("whatsapp")?.now ?? current.whatsapp} change={total("whatsapp")?.change} />
        <Kpi icon={ShoppingBag} label={tr(["Produits publiés", "منتجات منشورة", "Published products"], locale)} value={s?.products ?? "—"} hint={<span />} />
        <Kpi icon={Tag} label={tr(["Offres en cours", "عروض سارية", "Live offers"], locale)} value={s?.offers.length ?? "—"} hint={<span />} />
      </section>
      <div className="mb-6 grid items-start gap-6 lg:grid-cols-[1fr_400px]">
        <section className="nd-card p-5" aria-labelledby="qa"><h2 id="qa" className="mb-4 text-[19px] font-bold">{tr(["Actions rapides", "إجراءات سريعة", "Quick actions"], locale)}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{actions.map(([target, Icon, label]) => { const inner = <><span className="grid size-10 place-items-center rounded-[10px] bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><Icon size={20} aria-hidden /></span><span className="text-[14px] font-semibold">{tr(label, locale)}</span></>; const cls = "flex flex-col items-center gap-2 rounded-xl border border-[var(--nd-line)] p-4 text-center hover:border-[var(--nd-brand)]"; return typeof target === "string" ? <Link key={label[0]} href={target} className={cls}>{inner}</Link> : <button key={label[0]} type="button" onClick={target} className={cls}>{inner}</button>; })}</div>
        </section>
        <section className="nd-card p-5" aria-labelledby="notes"><h2 id="notes" className="mb-2 text-[19px] font-bold">{tr(["Messages de l'administration", "إشعارات الإدارة", "Messages from the team"], locale)}</h2>
          {items.length ? <ul className="divide-y divide-[var(--nd-line-soft)]">{items.map(n => <li key={n.id} className="py-3"><p className="font-semibold">{n.title}</p><p className="text-[13px] text-[var(--nd-muted)]">{n.message} · {formatDate(n.createdAt, locale)}</p></li>)}</ul> : <p className="py-3 text-[14px] text-[var(--nd-muted)]">{tr(["Aucun message pour le moment.", "لا توجد رسائل حاليًا.", "No messages yet."], locale)}</p>}
          <Link href="/compte/notifications" className="nd-link text-[13px]">{tr(["Toutes les notifications", "كل الإشعارات", "All notifications"], locale)}</Link>
        </section>
      </div>
      <section className="nd-card p-5" aria-labelledby="chart"><h2 id="chart" className="mb-4 text-[19px] font-bold">{tr(["Visites et contacts · 30 derniers jours", "الزيارات ونقرات الاتصال · آخر 30 يومًا", "Visits and contacts · last 30 days"], locale)}</h2>
        {s ? <Bars locale={locale} label={tr(["Visites et contacts par jour", "الزيارات والاتصالات يوميًا", "Visits and contacts per day"], locale)} series={s.series.map(x => ({ from: x.from, value: x.view + x.call + x.whatsapp }))} /> : <div className="h-44 animate-pulse rounded bg-[var(--nd-line)]" />}
      </section>
    </>
  );
}

/* ------------------------------ Ma page (07.04) ------------------------------ */
export function NdProPage() {
  return <ProShell empty={l => <ProLanding locale={l} />}>{ctx => <PageForm key={ctx.current.business.id} {...ctx} />}</ProShell>;
}
function PageForm({ locale, current, displayName }: ProCtx) {
  const b = current.business; const utils = trpc.useUtils();
  const [tab, setTab] = useState("description");
  const [length, setLength] = useState(known(b.description).length);
  const save = trpc.pro.updateProfile.useMutation({ onSuccess: () => { void utils.pro.mine.invalidate(); toast.success(tr(["Modifications enregistrées", "تم حفظ التعديلات", "Changes saved"], locale)); }, onError: showError });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); const g = (n: string) => String(f.get(n) ?? "").trim(); save.mutate({ businessId: b.id, description: g("description"), hours: g("hours"), phone: g("phone"), whatsapp: g("whatsapp"), prices: g("prices"), products: g("products"), cataloguesPromotions: g("cataloguesPromotions") }); };
  const tabs: [string, T3][] = [["description", ["Description", "الوصف", "Description"]], ["horaires", ["Horaires", "الأوقات", "Hours"]], ["contact", ["Contact", "الاتصال", "Contact"]], ["services", ["Services et carte", "الخدمات / القائمة", "Services & menu"]]];
  const area = (name: string, label: T3, value: string | null, help?: T3, rows = 4) => <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(label, locale)}</span><textarea name={name} rows={rows} maxLength={name === "description" ? 5000 : 3000} defaultValue={known(value)} onChange={name === "description" ? e => setLength(e.target.value.length) : undefined} className="nd-input !h-auto py-3" dir="auto" />{help && <span className="text-[12.5px] text-[var(--nd-muted)]">{tr(help, locale)}</span>}</label>;
  return (
    <form onSubmit={submit}>
      <ProHead title={tr(["Ma page", "صفحتي", "My page"], locale)} intro={tr(["Texte, horaires et contacts de votre page publique. Les changements sont visibles tout de suite.", "الوصف والأوقات ووسائل الاتصال في صفحتك العامة. تظهر التعديلات فورًا.", "Text, hours and contacts on your public page. Changes show straight away."], locale)}
        action={<div className="flex gap-2"><Link href={`/commerces/${b.slug}`} className="nd-btn nd-btn--m nd-btn--outline"><Eye size={18} aria-hidden />{tr(["Aperçu", "معاينة", "Preview"], locale)}</Link><button className="nd-btn nd-btn--m" disabled={save.isPending}>{tr(["Enregistrer", "حفظ التعديلات", "Save changes"], locale)}</button></div>} />
      <div role="tablist" className="mb-5 flex gap-6 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">{tabs.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`-mb-px shrink-0 border-b-[3px] pb-3 text-[15px] font-semibold ${tab === key ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)]"}`}>{tr(label, locale)}</button>)}</div>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section className="nd-card flex flex-col gap-5 p-6">
          <div className={tab === "description" ? "flex flex-col gap-5" : "hidden"}><h2 className="text-[19px] font-bold">{tr(["Description et spécialités", "الوصف والتخصّصات", "Description and specialities"], locale)}</h2>
            <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Nom de l'activité", "اسم النشاط", "Business name"], locale)}</span><input value={displayName} readOnly className="nd-input !bg-[var(--nd-bg)]" /><span className="text-[12.5px] text-[var(--nd-muted)]">{tr(["Pour changer le nom, contactez l'administration.", "لتغيير الاسم، اتصل بالإدارة.", "To change the name, contact the team."], locale)}</span></label>
            {area("description", ["Description de l'activité", "وصف النشاط", "Business description"], b.description, undefined, 6)}<span className="-mt-4 text-end text-[12px] text-[var(--nd-muted)]" dir="ltr">{length} / 5000</span>
          </div>
          <div id="horaires" className={tab === "horaires" ? "flex flex-col gap-5" : "hidden"}>{area("hours", ["Horaires d'ouverture", "أوقات العمل", "Opening hours"], b.hours, ["Une ligne par jour, par ex. « Lundi – Jeudi : 12:00 – 23:00 ».", "سطر لكل يوم، مثال: الإثنين – الخميس: 12:00 – 23:00", "One line per day, e.g. “Monday – Thursday: 12:00 – 23:00”."], 7)}</div>
          <div className={tab === "contact" ? "grid gap-5 sm:grid-cols-2" : "hidden"}>
            <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Téléphone", "الهاتف", "Phone"], locale)}</span><input name="phone" type="tel" maxLength={80} defaultValue={known(b.phone)} dir="ltr" className="nd-input" /></label>
            <label className="flex flex-col gap-1.5"><span className="nd-label">WhatsApp</span><input name="whatsapp" type="tel" maxLength={80} defaultValue={known(b.whatsapp)} dir="ltr" className="nd-input" /></label>
            <p className="text-[13px] text-[var(--nd-muted)] sm:col-span-2">{tr(["Adresse actuelle :", "العنوان الحالي:", "Current address:"], locale)} <bdi>{known(b.address) || "—"}</bdi>. {tr(["Pour la modifier, contactez l'administration.", "لتعديله، اتصل بالإدارة.", "To change it, contact the team."], locale)}</p>
          </div>
          <div className={tab === "services" ? "flex flex-col gap-5" : "hidden"}>
            {area("products", ["Produits et services", "المنتجات والخدمات", "Products and services"], b.products)}
            {area("prices", ["Prix indicatifs", "الأسعار التقريبية", "Indicative prices"], b.prices, undefined, 3)}
            {area("cataloguesPromotions", ["Promotions et catalogue", "العروض والكتالوج", "Promotions and catalogue"], b.cataloguesPromotions, undefined, 3)}
            <Link href="/pro/menu" className="nd-link text-[14px]">{tr(["Gérer la carte détaillée et les photos →", "إدارة القائمة المفصّلة والصور ←", "Manage the detailed menu and photos →"], locale)}</Link>
          </div>
        </section>
        <aside className="nd-card flex flex-col gap-3 p-5"><h2 className="text-[17px] font-bold">{tr(["Horaires affichés", "الأوقات المعروضة", "Hours shown"], locale)}</h2><p className="whitespace-pre-line text-[14px] text-[var(--nd-ink-2)]" dir="auto">{known(b.hours) || tr(["Pas encore renseignés.", "غير محدّدة بعد.", "Not set yet."], locale)}</p><button type="button" className="nd-link self-start text-[13px]" onClick={() => setTab("horaires")}>{tr(["Modifier", "تعديل", "Edit"], locale)}</button></aside>
      </div>
    </form>
  );
}

/* ------------------------------ Statistiques (07.07) ------------------------------ */
export function NdProStats() {
  return <ProShell empty={l => <ProLanding locale={l} />}>{ctx => <Stats {...ctx} />}</ProShell>;
}
function Stats({ locale, current }: ProCtx) {
  const [days, setDays] = useState<7 | 30 | 90 | 365>(30);
  const stats = trpc.pro.stats.useQuery({ businessId: current.business.id, days }, { placeholderData: p => p });
  const s = stats.data; const t = (k: string) => s?.totals.find(x => x.type === k);
  const ranges: [7 | 30 | 90 | 365, T3][] = [[7, ["7 jours", "7 أيام", "7 days"]], [30, ["30 jours", "30 يومًا", "30 days"]], [90, ["3 mois", "3 أشهر", "3 months"]], [365, ["1 an", "سنة", "1 year"]]];
  return (
    <>
      <ProHead title={tr(["Statistiques", "الإحصائيات", "Statistics"], locale)} intro={tr(["Chiffres agrégés, sans aucune donnée personnelle des visiteurs.", "بيانات مجمّعة دون معطيات شخصية عن الزوّار", "Aggregated figures, with no personal visitor data."], locale)} />
      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <Kpi icon={Eye} label={tr(["Visites de la page", "زيارات الصفحة", "Page visits"], locale)} value={t("view")?.now ?? "—"} change={t("view")?.change} />
        <Kpi icon={Phone} label={tr(["Clics « Appeler »", "نقرات الهاتف", "Call clicks"], locale)} value={t("call")?.now ?? "—"} change={t("call")?.change} />
        <Kpi icon={MessageCircle} label={tr(["Clics WhatsApp", "نقرات واتساب", "WhatsApp clicks"], locale)} value={t("whatsapp")?.now ?? "—"} change={t("whatsapp")?.change} />
      </section>
      <section className="nd-card p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[19px] font-bold">{tr(["Évolution sur la période", "التطوّر حسب الفترة", "Change over the period"], locale)}</h2><div role="group" aria-label={tr(["Période", "الفترة", "Period"], locale)} className="flex flex-wrap gap-2">{ranges.map(([d, label]) => <button key={d} type="button" aria-pressed={days === d} className="nd-chip !border !border-[var(--nd-line)] !bg-white aria-pressed:!border-[var(--nd-brand)] aria-pressed:!bg-[var(--nd-brand)] aria-pressed:!text-white" onClick={() => setDays(d)}>{tr(label, locale)}</button>)}</div></div>
        {s ? <Bars locale={locale} label={tr(["Visites et contacts", "الزيارات والاتصالات", "Visits and contacts"], locale)} series={s.series.map(x => ({ from: x.from, value: x.view + x.call + x.whatsapp }))} /> : <div className="h-44 animate-pulse rounded bg-[var(--nd-line)]" />}
        <p className="mt-3 text-[12.5px] text-[var(--nd-muted)]">{tr(["L'évolution (%) compare avec la période précédente de même durée.", "النسبة تقارن مع الفترة السابقة بنفس المدة.", "The % change compares with the previous period of the same length."], locale)}</p>
      </section>
    </>
  );
}

/* --------------------------------- Offres (07.06) --------------------------------- */
export function NdProOffers() {
  return <ProShell empty={l => <ProLanding locale={l} />}>{ctx => <Offers {...ctx} />}</ProShell>;
}
function Offers({ locale, current, displayName }: ProCtx) {
  const stats = trpc.pro.stats.useQuery({ businessId: current.business.id, days: 30 });
  const request = trpc.requests.create.useMutation({ onSuccess: r => toast.success(tr([`Demande envoyée (${r.reference})`, `تم إرسال الطلب (${r.reference})`, `Request sent (${r.reference})`], locale)), onError: showError });
  // Envoyée à l'administration (onglet « Demandes ») et non au commerce : elle n'apparaît pas dans ses propres demandes reçues.
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const g = (n: string) => String(f.get(n) ?? "").trim(); request.mutate({ kind: "offer_publication", name: displayName, phone: g("phone"), preferredDate: g("from"), message: [`${tr(["Commerce", "المحل", "Business"], locale)} : ${displayName} (#${current.business.id})`, g("title"), g("price") && `${tr(["Prix", "السعر", "Price"], locale)} : ${g("price")}`, `${g("from")} → ${g("to")}`, g("details")].filter(Boolean).join("\n"), payload: { businessId: String(current.business.id), title: g("title"), price: g("price"), from: g("from"), to: g("to") } }, { onSuccess: () => form.reset() }); };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <ProHead title={tr(["Offres", "العروض", "Offers"], locale)} intro={tr(["Vos offres en cours, et le formulaire pour en proposer une nouvelle : elle est publiée après vérification par l'administration.", "عروضك السارية، ونموذج اقتراح عرض جديد: يُنشر بعد مصادقة الإدارة.", "Your live offers, and the form to propose a new one: it goes live once the team approves it."], locale)} />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_420px]">
        <section className="nd-card p-5"><h2 className="mb-3 text-[19px] font-bold">{tr(["Offres en cours", "العروض السارية", "Live offers"], locale)}</h2>
          {stats.data?.offers.length ? <ul className="divide-y divide-[var(--nd-line-soft)]">{stats.data.offers.map(o => <li key={o.id} className="flex items-center justify-between gap-3 py-3"><Link href={`/offres/${o.slug}`} className="font-semibold hover:underline" dir="auto">{o.title}</Link><span className="text-[13px] text-[var(--nd-muted)]">{tr(["jusqu'au", "إلى", "until"], locale)} {formatDate(o.expiresAt, locale)}</span></li>)}</ul> : <p className="text-[14px] text-[var(--nd-muted)]">{tr(["Aucune offre en cours.", "لا توجد عروض سارية.", "No live offers."], locale)}</p>}
        </section>
        <form onSubmit={submit} className="nd-card flex flex-col gap-4 p-5"><h2 className="text-[19px] font-bold">{tr(["Proposer une offre", "إنشاء عرض", "Propose an offer"], locale)}</h2>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Titre de l'offre", "عنوان العرض", "Offer title"], locale)}</span><input name="title" required minLength={4} maxLength={160} className="nd-input" placeholder={tr(["ex. Pizza familiale -25 %", "مثال: بيتزا عائلية -25%", "e.g. Family pizza -25%"], locale)} /></label>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Prix ou réduction", "السعر أو التخفيض", "Price or discount"], locale)}</span><input name="price" maxLength={80} className="nd-input" placeholder="18 DT (24 DT)" dir="auto" /></label>
          <div className="grid grid-cols-2 gap-3"><label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Du", "من", "From"], locale)}</span><input name="from" type="date" required min={today} className="nd-input" /></label><label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Au", "إلى", "To"], locale)}</span><input name="to" type="date" required min={today} className="nd-input" /></label></div>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Conditions (facultatif)", "الشروط (اختياري)", "Conditions (optional)"], locale)}</span><textarea name="details" rows={3} maxLength={1000} className="nd-input !h-auto py-3" /></label>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Téléphone pour vous joindre", "هاتف للتواصل معك", "Phone to reach you"], locale)}</span><input name="phone" type="tel" required minLength={8} maxLength={30} defaultValue={known(current.business.phone) || known(current.business.whatsapp)} dir="ltr" className="nd-input" /></label>
          <button className="nd-btn" disabled={request.isPending}>{tr(["Envoyer pour publication", "إرسال للنشر", "Send for publication"], locale)}</button>
        </form>
      </div>
    </>
  );
}

/* ------------------------------ Demandes reçues (07.08) ------------------------------ */
const STATUS: Record<string, T3> = { pending: ["Nouvelle", "جديد", "New"], contacted: ["Contacté", "تم الاتصال", "Contacted"], confirmed: ["Confirmée", "مؤكد", "Confirmed"], closed: ["Clôturée", "مغلق", "Closed"] };
export function NdProRequests() {
  return <ProShell empty={l => <ProLanding locale={l} />}>{ctx => <Requests {...ctx} />}</ProShell>;
}
function Requests({ locale }: ProCtx) {
  const utils = trpc.useUtils();
  const list = trpc.pro.requests.useQuery(undefined, { refetchInterval: 30_000 });
  const setStatus = trpc.pro.setRequestStatus.useMutation({ onSuccess: () => utils.pro.requests.invalidate(), onError: showError });
  const [filter, setFilter] = useState("all");
  const items = (list.data?.items ?? []) as { id: number; kind: string; target: string; name: string; phone: string; email: string | null; preferredDate: string | null; message: string | null; status: string; reference: string; createdAt: string | Date }[];
  const shown = items.filter(r => filter === "all" || r.status === filter);
  return (
    <>
      <ProHead title={tr(["Demandes reçues", "الطلبات", "Requests received"], locale)} intro={tr(["Devis, réservations et messages envoyés depuis votre page. Vous êtes aussi prévenu par notification.", "طلبات الأسعار والحجوزات والرسائل المرسلة من صفحتك. تصلك إشعارات أيضًا.", "Quotes, bookings and messages sent from your page. You also get a notification."], locale)} />
      <div role="tablist" className="mb-4 flex gap-6 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">{([["all", ["Toutes", "الكل", "All"]], ...Object.entries(STATUS)] as [string, T3][]).map(([key, label]) => { const n = key === "all" ? items.length : items.filter(r => r.status === key).length; return <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)} className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 text-[15px] font-semibold ${filter === key ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)]"}`}>{tr(label as T3, locale)}<span className="rounded-full bg-[var(--nd-line)] px-2 text-[12px]">{n}</span></button>; })}</div>
      {list.isLoading ? <div className="h-40 animate-pulse rounded-2xl bg-[var(--nd-line)]" /> : !shown.length ? <p className="nd-card p-8 text-center text-[var(--nd-muted)]">{tr(["Aucune demande ici pour le moment.", "لا توجد طلبات هنا حاليًا.", "No requests here yet."], locale)}</p> : (
        <ul className="flex flex-col gap-3">{shown.map(r => { const wa = whatsappUrl(r.phone, `${r.name}, ${r.reference}`); return (
          <li key={r.id} className="nd-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[12px] font-bold uppercase text-[var(--nd-promo)]">{r.kind} · <bdi>{r.target}</bdi></p><h2 className="text-[17px] font-bold"><bdi>{r.name}</bdi></h2></div><span className="rounded-full bg-[var(--nd-brand-soft)] px-3 py-1 text-[12.5px] font-bold text-[var(--nd-brand)]">{tr(STATUS[r.status] ?? [r.status, r.status, r.status], locale)}</span></div>
            <p className="mt-1 text-[14px]"><a href={`tel:${r.phone}`} className="nd-link" dir="ltr">{r.phone}</a>{r.email ? ` · ${r.email}` : ""}{r.preferredDate ? ` · ${r.preferredDate}` : ""}</p>
            {r.message && <p className="mt-2 whitespace-pre-line text-[14px] text-[var(--nd-ink-2)]" dir="auto">{r.message}</p>}
            <p className="mt-1 text-[12px] text-[var(--nd-placeholder)]" dir="ltr">{r.reference} · {formatDate(r.createdAt, locale)}</p>
            <div className="mt-3 flex flex-wrap gap-2">{wa && <a href={wa} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--soft !h-9"><MessageCircle size={16} aria-hidden />WhatsApp</a>}{(["contacted", "confirmed", "closed"] as const).filter(st => st !== r.status).map(st => <button key={st} type="button" disabled={setStatus.isPending} className="nd-btn nd-btn--m nd-btn--outline !h-9" onClick={() => setStatus.mutate({ id: r.id, status: st })}>{tr(STATUS[st], locale)}</button>)}</div>
          </li>); })}</ul>
      )}
    </>
  );
}
