import { FormEvent, useEffect, useState } from "react";
import { Link } from "wouter";
import { Check, Eye, MessageCircle, Phone, Plus, Printer, ShoppingBag, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { MODULES, type Module, type SiteSettings, type Town } from "@shared/siteSettings";
import { ROLES, type Role } from "@shared/const";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { shortCategory } from "../pages/shared";
import { Kpi } from "../pro/ProShell";
import { Results, Tabs } from "./AdminContent";
import { AdminShell } from "./AdminShell";
import { Act, AdminOnly, CsvButton, DataTable, FormField, Pick, Pill, downloadCsv, formText } from "./table";

const onError = (e: { message: string }) => { toast.error(e.message); };
const saved = (l: Locale) => toast.success(tr(["Enregistré", "تم الحفظ", "Saved"], l));
const tag = (l: Locale) => (l === "ar" ? "ar-TN" : l === "en" ? "en-GB" : "fr-FR");
export const ROLE_NAMES: Record<Role, T3> = { user: ["Utilisateur", "مستخدم", "User"], pro: ["Professionnel", "مهني", "Business"], moderator: ["Modérateur", "مشرف", "Moderator"], admin: ["Super administrateur", "مدير عام", "Super admin"] };

/* ------------------------------- Statistiques (08.12) ------------------------------- */
function Lines({ series, locale }: { series: { from: string; views: number; contacts: number }[]; locale: Locale }) {
  const max = Math.max(1, ...series.map(s => Math.max(s.views, s.contacts))); const W = 640, H = 200;
  const points = (k: "views" | "contacts") => series.map((s, i) => `${(i / Math.max(1, series.length - 1)) * W},${H - (s[k] / max) * (H - 10)}`).join(" ");
  const day = (d: string) => new Intl.DateTimeFormat(tag(locale), { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const names = { views: tr(["Visites", "الزيارات", "Visits"], locale), contacts: tr(["Appels et WhatsApp", "الهاتف وواتساب", "Calls and WhatsApp"], locale) };
  return (
    <figure className="m-0"><div dir="ltr" className="flex gap-2"><div aria-hidden className="flex flex-col justify-between text-[12px] text-[var(--nd-muted)]"><span>{max}</span><span>0</span></div>
      <svg viewBox={`-3 -3 ${W + 6} ${H + 6}`} preserveAspectRatio="none" role="img" aria-label={series.map(s => `${day(s.from)} : ${s.views} ${names.views}, ${s.contacts} ${names.contacts}`).join(" ; ")} className="h-52 min-w-0 flex-1">{[0, 0.5, 1].map(y => <line key={y} x1="0" x2={W} y1={y * H} y2={y * H} stroke="var(--nd-line)" vectorEffect="non-scaling-stroke" />)}<polyline points={points("views")} fill="none" stroke="var(--nd-brand)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /><polyline points={points("contacts")} fill="none" stroke="var(--nd-promo)" strokeWidth="2.5" strokeDasharray="6 3" vectorEffect="non-scaling-stroke" /></svg></div>
      <figcaption className="mt-2 flex flex-wrap justify-between gap-2 text-[12.5px] text-[var(--nd-muted)]"><span className="flex gap-4"><span className="flex items-center gap-1.5"><span aria-hidden className="w-5 border-t-[3px] border-[var(--nd-brand)]" />{names.views}</span><span className="flex items-center gap-1.5"><span aria-hidden className="w-5 border-t-[3px] border-dashed border-[var(--nd-promo)]" />{names.contacts}</span></span><span dir="ltr">{series[0] && day(series[0].from)} – {series.at(-1) && day(series.at(-1)!.from)}</span></figcaption></figure>
  );
}
export function NdAdminStats() {
  const isAdmin = useAuth().user?.role === "admin"; const [days, setDays] = useState<"7" | "30" | "90">("30"); const q = trpc.admin.stats.useQuery({ days: Number(days) as 7 | 30 | 90 }, { enabled: isAdmin }); const d = q.data;
  return (
    <AdminShell title={["Statistiques", "الإحصائيات", "Statistics"]} intro={["Chiffres regroupés des pages de commerces, sans donnée personnelle. L'évolution compare avec la période précédente.", "بيانات مجمّعة لصفحات المهنيين دون معطيات شخصية، مقارنة بالفترة السابقة.", "Grouped figures from business pages, with no personal data. Change compares with the previous period."]}>
      {locale => <AdminOnly locale={locale}>
        <div className="flex flex-wrap items-start justify-between gap-3 print:hidden"><Tabs value={days} onChange={setDays} locale={locale} options={[["7", ["7 jours", "7 أيام", "7 days"]], ["30", ["30 jours", "30 يومًا", "30 days"]], ["90", ["90 jours", "90 يومًا", "90 days"]]]} />
          <div className="mb-5 flex gap-2"><CsvButton locale={locale} onClick={() => d && downloadCsv(`statistiques-${days}j`, ["Commerce", "Catégorie", "Visites", "Appels", "WhatsApp"], d.businesses.map(b => [b.name, b.category, b.views, b.calls, b.whatsapp]))} /><button type="button" onClick={() => window.print()} className="nd-btn nd-btn--m nd-btn--outline"><Printer size={16} aria-hidden />{tr(["Imprimer ou PDF", "طباعة أو PDF", "Print or PDF"], locale)}</button></div></div>
        <Results loading={q.isLoading} error={q.isError} empty={false} locale={locale}>{d && <>
          <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{([["views", ["Visites de pages", "الزيارات", "Page visits"], Eye], ["calls", ["Clics téléphone", "نقرات الهاتف", "Phone clicks"], Phone], ["whatsapp", ["Clics WhatsApp", "نقرات واتساب", "WhatsApp clicks"], MessageCircle], ["accounts", ["Nouveaux comptes", "حسابات جديدة", "New accounts"], UserPlus], ["orders", ["Commandes", "طلبات الشراء", "Orders"], ShoppingBag]] as ["views", T3, typeof Eye][]).map(([k, l, icon]) => <Kpi key={k} label={tr(l, locale)} value={d.totals[k].value} change={d.totals[k].change} icon={icon} />)}</div>
          <div className="mb-5 grid items-start gap-5 xl:grid-cols-[1fr_1.6fr]">
            <section className="nd-card p-5"><h2 className="mb-4 text-[18px] font-bold">{tr(["Catégories les plus visitées", "الفئات الأكثر زيارة", "Most visited categories"], locale)}</h2>{d.categories.length ? <ul className="flex flex-col gap-3 text-[14px]">{d.categories.map(c => <li key={c.name} className="grid grid-cols-[1fr_100px_auto] items-center gap-3"><span>{shortCategory(c.name, locale)}</span><span aria-hidden className="h-2 overflow-hidden rounded-full bg-[var(--nd-line)]"><span className="block h-full rounded-full bg-[var(--nd-brand)]" style={{ width: `${(c.views / d.categories[0].views) * 100}%` }} /></span><span className="font-semibold">{c.views}</span></li>)}</ul> : <p className="text-[14px] text-[var(--nd-muted)]">{tr(["Aucune visite sur cette période.", "لا زيارات في هذه الفترة.", "No visits in this period."], locale)}</p>}</section>
            <section className="nd-card min-w-0 p-5"><h2 className="mb-4 text-[18px] font-bold">{tr(["Visites et contacts", "تطوّر الزيارات ونقرات الاتصال", "Visits and contacts"], locale)}</h2><Lines series={d.series} locale={locale} /></section>
          </div>
          <h2 className="mb-3 text-[18px] font-bold">{tr(["Commerces les plus contactés", "المهنيون الأكثر تواصلًا", "Most contacted businesses"], locale)}</h2>
          <DataTable rows={d.businesses} locale={locale} columns={[{ head: ["Commerce", "المهني", "Business"], cell: b => <Link href={`/commerces/${b.slug}`} className="font-semibold hover:underline"><bdi>{b.name}</bdi></Link> }, { head: ["Catégorie", "الفئة", "Category"], cell: b => shortCategory(b.category, locale) }, { head: ["Visites", "الزيارات", "Visits"], cell: b => b.views }, { head: ["Appels", "هاتف", "Calls"], cell: b => b.calls }, { head: ["WhatsApp", "واتساب", "WhatsApp"], cell: b => b.whatsapp }, { head: ["Contacts / visites", "معدّل التحويل", "Contacts / visits"], cell: b => <span dir="ltr">{b.views ? `${Math.round(((b.calls + b.whatsapp) / b.views) * 100)}%` : "—"}</span> }]} />
        </>}</Results>
      </AdminOnly>}
    </AdminShell>
  );
}

/* --------------------------------- Villes (08.13) --------------------------------- */
export function NdAdminTowns() {
  const isAdmin = useAuth().user?.role === "admin"; const utils = trpc.useUtils(); const q = trpc.admin.towns.useQuery(undefined, { enabled: isAdmin }); const [open, setOpen] = useState("");
  const save = trpc.admin.saveTowns.useMutation({ onSuccess: () => { void utils.admin.towns.invalidate(); void utils.catalog.settings.invalidate(); }, onError });
  const towns = q.data ?? []; const town = towns.find(t => t.fr === open) ?? towns[0];
  const put = (next: Town[], l: Locale, done?: () => void) => save.mutate({ towns: next.map(({ fr, ar, open, areas }) => ({ fr, ar, open, areas })) }, { onSuccess: () => { saved(l); done?.(); } });
  const patch = (fr: string, change: Partial<Town>, l: Locale, done?: () => void) => put(towns.map(t => (t.fr === fr ? { ...t, ...change } : t)), l, done);
  return (
    <AdminShell title={["Villes et quartiers", "المدن والمحليات", "Towns and areas"]} intro={["Les villes actives et leurs quartiers sont proposés dans les formulaires d'annonces.", "تُقترح المدن المفعّلة وأحياؤها في استمارات الإعلانات.", "Active towns and their areas are suggested in listing forms."]}>
      {locale => <AdminOnly locale={locale}><Results loading={q.isLoading} error={q.isError} empty={false} locale={locale}><div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-5"><section className="nd-card overflow-x-auto"><table className="w-full text-[14px]"><thead className="bg-[var(--nd-bg)] text-[13px] text-[var(--nd-muted)]"><tr>{([["Ville", "المدينة", "Town"], ["Quartiers", "الأحياء", "Areas"], ["Annonces et fiches", "الإعلانات والبطاقات", "Listings"], ["Active", "مفعّلة", "Active"]] as T3[]).map(h => <th key={h[0]} scope="col" className="p-3 text-start font-semibold">{tr(h, locale)}</th>)}</tr></thead>
          <tbody>{towns.map(t => <tr key={t.fr} className={`border-t border-[var(--nd-line-soft)] ${town === t ? "bg-[var(--nd-brand-soft)]" : ""}`}><td className="p-3"><button type="button" aria-pressed={town === t} onClick={() => setOpen(t.fr)} className="font-bold hover:underline">{(locale === "ar" && t.ar) || t.fr}</button></td><td className="p-3">{t.areas.length}</td><td className="p-3">{t.listings}</td><td className="p-3"><input type="checkbox" role="switch" className="nd-switch" checked={t.open} disabled={save.isPending} aria-label={t.fr} onChange={() => patch(t.fr, { open: !t.open }, locale)} /></td></tr>)}</tbody></table></section>
          <form onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const f = formText(form); put([...towns, { fr: f("fr"), ar: f("ar"), open: false, areas: [] }], locale, () => form.reset()); }} className="nd-card grid items-end gap-4 p-5 sm:grid-cols-[1fr_1fr_auto]"><FormField name="fr" required minLength={2} maxLength={120} label={tr(["Nouvelle ville (français)", "مدينة جديدة (بالفرنسية)", "New town (French)"], locale)} /><FormField name="ar" maxLength={120} label={tr(["En arabe", "بالعربية", "In Arabic"], locale)} /><button className="nd-btn" disabled={save.isPending}><Plus size={16} aria-hidden />{tr(["Ajouter", "إضافة", "Add"], locale)}</button></form></div>
        {town && <section className="nd-card p-5"><h2 className="mb-3 text-[18px] font-bold">{tr(["Quartiers de", "أحياء", "Areas of"], locale)} {(locale === "ar" && town.ar) || town.fr} ({town.areas.length})</h2>
          {town.areas.length ? <ul className="mb-4 divide-y divide-[var(--nd-line-soft)] text-[14.5px]">{town.areas.map(a => <li key={a} className="flex items-center justify-between py-2"><bdi>{a}</bdi><Act danger disabled={save.isPending} onClick={() => patch(town.fr, { areas: town.areas.filter(x => x !== a) }, locale)}>{tr(["Retirer", "إزالة", "Remove"], locale)}</Act></li>)}</ul> : <p className="mb-4 text-[14px] text-[var(--nd-muted)]">{tr(["Aucun quartier pour le moment.", "لا أحياء بعد.", "No areas yet."], locale)}</p>}
          <form key={town.fr} onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const area = formText(form)("area"); if (town.areas.includes(area)) { toast.error(tr(["Ce quartier existe déjà.", "هذا الحي موجود.", "This area already exists."], locale)); return; } patch(town.fr, { areas: [...town.areas, area] }, locale, () => form.reset()); }} className="flex items-end gap-2"><div className="min-w-0 flex-1"><FormField name="area" required minLength={2} maxLength={160} label={tr(["Ajouter un quartier", "إضافة حي", "Add an area"], locale)} /></div><button className="nd-btn" disabled={save.isPending}>{tr(["Ajouter", "إضافة", "Add"], locale)}</button></form></section>}
      </div></Results></AdminOnly>}
    </AdminShell>
  );
}

/* --------------------------------- Rôles (08.16) --------------------------------- */
/** Reflète les droits réellement contrôlés par le serveur (moderatorProcedure / adminProcedure). */
const RIGHTS: [T3, Role[]][] = [
  [["Compte, favoris, commandes, publier une annonce", "الحساب والمفضلة والطلبات ونشر إعلان", "Account, favourites, orders, posting a listing"], ["user", "pro", "moderator", "admin"]],
  [["Gérer sa propre page de commerce", "إدارة صفحة نشاطه", "Manage their own business page"], ["pro", "admin"]],
  [["Vérifier fiches, avis, immobilier, projets et actualités", "مراجعة البطاقات والتقييمات والعقارات والمشاريع والأخبار", "Review listings, reviews, property, projects and news"], ["moderator", "admin"]],
  [["Publier et arrêter les offres et événements", "نشر العروض والفعاليات وإيقافها", "Publish and stop offers and events"], ["moderator", "admin"]],
  [["Traiter signalements, demandes, réservations, chauffeurs", "معالجة البلاغات والطلبات والحجوزات والسائقين", "Handle reports, requests, reservations, drivers"], ["moderator", "admin"]],
  [["Pharmacies de garde et avis sur les bus", "صيدليات الحراسة وإعلانات الحافلات", "On-duty pharmacies and bus notices"], ["moderator", "admin"]],
  [["Inscriptions et rattachement des commerçants", "طلبات التسجيل وربط المهنيين", "Sign-ups and linking businesses"], ["admin"]],
  [["Commerces, noms, catégories et produits", "المهنيون والأسماء والفئات والمنتجات", "Businesses, names, categories and products"], ["admin"]],
  [["Commandes des clients et tarif taxi", "طلبات الحرفاء وتعريفة التاكسي", "Customer orders and taxi fare"], ["admin"]],
  [["Statistiques, villes et réglages", "الإحصائيات والمدن والإعدادات", "Statistics, towns and settings"], ["admin"]],
  [["Rôles, équipe et journal", "الأدوار والفريق وسجلّ العمليات", "Roles, team and activity log"], ["admin"]],
];
export function NdAdminRoles() {
  return (
    <AdminShell title={["Rôles et permissions", "الأدوار والصلاحيات", "Roles and permissions"]} intro={["Qui peut faire quoi sur la plateforme. Les quatre rôles sont fixes.", "من يستطيع فعل ماذا في المنصة. الأدوار الأربعة ثابتة.", "Who can do what on the platform. The four roles are fixed."]}>
      {locale => <AdminOnly locale={locale}><section className="nd-card overflow-x-auto"><table className="w-full min-w-[720px] text-[14px]"><thead className="bg-[var(--nd-bg)] text-[13px] text-[var(--nd-muted)]"><tr><th scope="col" className="p-3 text-start font-semibold">{tr(["Permission", "الصلاحية", "Permission"], locale)}</th>{ROLES.map(r => <th key={r} scope="col" className="p-3 text-center font-semibold">{tr(ROLE_NAMES[r], locale)}</th>)}</tr></thead>
        <tbody>{RIGHTS.map(([l, who]) => <tr key={l[0]} className="border-t border-[var(--nd-line-soft)]"><th scope="row" className="p-3 text-start font-medium">{tr(l, locale)}</th>{ROLES.map(r => <td key={r} className="p-3 text-center">{who.includes(r) ? <Check size={18} className="inline text-[#067647]" aria-label={tr(["Oui", "نعم", "Yes"], locale)} /> : <span className="text-[var(--nd-placeholder)]" aria-label={tr(["Non", "لا", "No"], locale)}>—</span>}</td>)}</tr>)}</tbody></table></section>
        <p className="mt-4 text-[14px] text-[var(--nd-muted)]">{tr(["Chaque changement de rôle est inscrit au", "كل تغيير في الأدوار يُسجَّل في", "Every role change is recorded in the"], locale)} <Link href="/admin/journal" className="nd-link">{tr(["journal", "سجلّ العمليات", "activity log"], locale)}</Link>. <Link href="/admin/utilisateurs" className="nd-link">{tr(["Changer le rôle d'un compte", "تغيير دور حساب", "Change an account's role"], locale)}</Link></p></AdminOnly>}
    </AdminShell>
  );
}

/* --------------------------------- Équipe (08.17) --------------------------------- */
export function NdAdminTeam() {
  const auth = useAuth(); const isAdmin = auth.user?.role === "admin"; const utils = trpc.useUtils();
  const admins = trpc.users.list.useQuery({ role: "admin", page: 1, pageSize: 50 }, { enabled: isAdmin }); const mods = trpc.users.list.useQuery({ role: "moderator", page: 1, pageSize: 50 }, { enabled: isAdmin });
  const done = { onSuccess: () => { void utils.users.list.invalidate(); }, onError }; const add = trpc.admin.addStaff.useMutation(done); const set = trpc.users.setRole.useMutation(done);
  const people = [...(admins.data?.items ?? []), ...(mods.data?.items ?? [])]; const idle = (d: Date | string) => Date.now() - +new Date(d) > 90 * 86_400_000;
  const submit = (e: FormEvent<HTMLFormElement>, l: Locale) => { e.preventDefault(); const form = e.currentTarget; const f = formText(form); const role = f("role") as "admin" | "moderator"; if (role === "admin" && !confirm(tr([`Donner tous les droits à ${f("email")} ?`, `منح كل الصلاحيات لـ ${f("email")}؟`, `Give full rights to ${f("email")}?`], l))) return; add.mutate({ email: f("email"), role }, { onSuccess: () => { form.reset(); saved(l); } }); };
  return (
    <AdminShell title={["Équipe d'administration", "فريق الإدارة", "Admin team"]} intro={["Les comptes qui ont accès à l'administration.", "الحسابات التي لها حق الدخول إلى الإدارة.", "Accounts with access to the admin area."]}>
      {locale => <AdminOnly locale={locale}>
        <form onSubmit={e => submit(e, locale)} className="nd-card mb-5 grid items-end gap-4 p-5 sm:grid-cols-[1fr_220px_auto]"><FormField name="email" type="email" required maxLength={320} dir="ltr" label={tr(["E-mail d'un compte existant", "بريد حساب موجود", "Email of an existing account"], locale)} /><label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Rôle", "الدور", "Role"], locale)}</span><select name="role" className="nd-input" defaultValue="moderator">{(["moderator", "admin"] as const).map(r => <option key={r} value={r}>{tr(ROLE_NAMES[r], locale)}</option>)}</select></label><button className="nd-btn" disabled={add.isPending}><Plus size={16} aria-hidden />{tr(["Ajouter", "إضافة عضو", "Add"], locale)}</button></form>
        <Results loading={admins.isLoading || mods.isLoading} error={admins.isError || mods.isError} empty={false} locale={locale}><DataTable rows={people} locale={locale} size={50} columns={[
          { head: ["Membre", "العضو", "Member"], cell: u => <bdi className="font-semibold">{u.name || "—"}</bdi> }, { head: ["E-mail", "البريد", "Email"], cell: u => <span dir="ltr">{u.email ?? "—"}</span> }, { head: ["Rôle", "الدور", "Role"], cell: u => tr(ROLE_NAMES[u.role], locale) }, { head: ["Dernière connexion", "آخر دخول", "Last sign-in"], cell: u => formatDate(u.lastSignedIn, locale) },
          { head: ["État", "الحالة", "Status"], cell: u => idle(u.lastSignedIn) ? <Pill tone="wait">{tr(["Inactif depuis 90 jours", "غير نشط منذ 90 يومًا", "Inactive for 90 days"], locale)}</Pill> : <Pill tone="ok">{tr(["Actif", "نشط", "Active"], locale)}</Pill> },
          { head: ["Actions", "الإجراءات", "Actions"], cell: u => u.id === auth.user?.id ? <span className="text-[13px] text-[var(--nd-muted)]">{tr(["Vous", "أنت", "You"], locale)}</span> : <Act danger disabled={set.isPending} onClick={() => { if (confirm(tr([`Retirer l'accès de ${u.name || u.email} ?`, `سحب صلاحيات ${u.name || u.email}؟`, `Remove access for ${u.name || u.email}?`], locale))) set.mutate({ userId: u.id, role: "user" }); }}>{tr(["Retirer l'accès", "سحب الدخول", "Remove access"], locale)}</Act> },
        ]} /></Results>
        <section className="nd-card mt-5 p-5"><h2 className="mb-2 text-[18px] font-bold">{tr(["Règles", "قواعد الأمان", "Rules"], locale)}</h2><ul className="list-disc space-y-1 ps-5 text-[14px]">{([["Retirer l'accès garde le compte : la personne redevient simple utilisateur.", "سحب الدخول لا يحذف الحساب: يعود الشخص مستخدمًا عاديًا.", "Removing access keeps the account: the person becomes a regular user."], ["Le dernier super administrateur ne peut pas être retiré.", "لا يمكن سحب آخر مدير عام.", "The last super admin cannot be removed."], ["Retirez les comptes qui ne servent plus.", "اسحب الحسابات غير المستعملة.", "Remove accounts no longer in use."]] as T3[]).map(x => <li key={x[0]}>{tr(x, locale)}</li>)}</ul></section>
      </AdminOnly>}
    </AdminShell>
  );
}

/* -------------------------------- Réglages (08.18) -------------------------------- */
const MODULE_NAMES: Record<Module, T3> = { shop: ["Produits et panier", "المنتجات والسلّة", "Products and cart"], offers: ["Offres", "العروض الترويجية", "Offers"], events: ["Événements", "الفعاليات", "Events"], parties: ["Fêtes et mariages", "المناسبات والأعراس", "Parties and weddings"], stays: ["Hébergement", "الإقامة", "Stays"], realestate: ["Immobilier", "العقارات", "Real estate"], jobs: ["Emploi", "الشغل", "Jobs"], classifieds: ["Petites annonces", "الإعلانات المبوّبة", "Classifieds"], cars: ["Location de voitures", "كراء السيارات", "Car rental"], transport: ["Taxi et louages", "التاكسي واللواج", "Taxi and louages"], projects: ["Projets", "المشاريع", "Projects"] };
export function NdAdminSettings() {
  const isAdmin = useAuth().user?.role === "admin"; const utils = trpc.useUtils(); const q = trpc.admin.settings.useQuery(undefined, { enabled: isAdmin, refetchOnWindowFocus: false }); const [s, setS] = useState<SiteSettings | null>(null);
  useEffect(() => { if (q.data) setS(q.data); }, [q.data]);
  const save = trpc.admin.saveSettings.useMutation({ onSuccess: () => { void utils.admin.settings.invalidate(); void utils.catalog.settings.invalidate(); }, onError });
  return (
    <AdminShell title={["Réglages de la plateforme", "إعدادات المنصّة", "Platform settings"]} intro={["Appliqués à tout le site dès l'enregistrement.", "تُطبَّق على كامل الموقع عند الحفظ.", "Applied to the whole site once saved."]}>
      {locale => <AdminOnly locale={locale}><Results loading={q.isLoading} error={q.isError} empty={false} locale={locale}>{s && <form onSubmit={e => { e.preventDefault(); save.mutate(s, { onSuccess: () => saved(locale) }); }} className="grid items-start gap-5 xl:grid-cols-2">
        <div className="flex flex-col gap-5"><section className="nd-card flex flex-col gap-4 p-5"><h2 className="text-[18px] font-bold">{tr(["Contact affiché sur le site", "معلومات الاتصال الظاهرة في الموقع", "Contact shown on the site"], locale)}</h2>{([["contactEmail", ["E-mail", "البريد", "Email"], "email"], ["contactPhone", ["Téléphone", "الهاتف", "Phone"], "tel"], ["contactWhatsapp", ["WhatsApp", "واتساب", "WhatsApp"], "tel"]] as ["contactEmail" | "contactPhone" | "contactWhatsapp", T3, string][]).map(([k, l, type]) => <FormField key={k} label={tr(l, locale)} type={type} dir="ltr" maxLength={type === "tel" ? 30 : 320} value={s[k]} onChange={e => setS({ ...s, [k]: e.target.value })} />)}<p className="text-[12.5px] text-[var(--nd-muted)]">{tr(["Laissez vide pour ne rien afficher.", "اتركه فارغًا لعدم إظهاره.", "Leave empty to show nothing."], locale)}</p></section>
          <section className="nd-card flex flex-col gap-4 p-5"><h2 className="text-[18px] font-bold">{tr(["Règles des offres", "قواعد العروض", "Offer rules"], locale)}</h2><FormField type="number" required min={1} max={365} label={tr(["Durée maximale (jours)", "أقصى مدة للعرض (أيام)", "Maximum length (days)"], locale)} value={s.offerMaxDays || ""} onChange={e => setS({ ...s, offerMaxDays: Number(e.target.value) })} /><FormField type="number" required min={1} max={100} label={tr(["Réduction maximale (%)", "أقصى نسبة تخفيض (%)", "Maximum discount (%)"], locale)} value={s.offerMaxDiscount || ""} onChange={e => setS({ ...s, offerMaxDiscount: Number(e.target.value) })} />
            <label className="flex items-center justify-between gap-3 text-[14.5px]">{tr(["Interdire les offres dans la santé", "منع العروض في فئة الصحة", "Block offers in health care"], locale)}<input type="checkbox" role="switch" className="nd-switch" checked={s.blockHealthOffers} onChange={e => setS({ ...s, blockHealthOffers: e.target.checked })} /></label></section></div>
        <section className="nd-card p-5"><h2 className="mb-1 text-[18px] font-bold">{tr(["Rubriques ouvertes", "الوحدات", "Open sections"], locale)}</h2><p className="mb-3 text-[13px] text-[var(--nd-muted)]">{tr(["Une rubrique fermée quitte le menu et affiche un message aux visiteurs. L'équipe y a toujours accès.", "القسم المغلق يختفي من القائمة وتظهر للزوّار رسالة. يبقى متاحًا للفريق.", "A closed section leaves the menu and shows visitors a message. The team can still open it."], locale)}</p><ul>{MODULES.map(m => <li key={m}><label className="flex items-center justify-between gap-3 border-t border-[var(--nd-line-soft)] py-3 text-[14.5px]">{tr(MODULE_NAMES[m], locale)}<input type="checkbox" role="switch" className="nd-switch" checked={!s.closed.includes(m)} onChange={e => setS({ ...s, closed: e.target.checked ? s.closed.filter(x => x !== m) : [...s.closed, m] })} /></label></li>)}</ul></section>
        <div><button className="nd-btn" disabled={save.isPending}><Check size={18} aria-hidden />{tr(["Enregistrer les réglages", "حفظ التغييرات", "Save settings"], locale)}</button></div>
      </form>}</Results></AdminOnly>}
    </AdminShell>
  );
}

/* --------------------------------- Journal (08.19) --------------------------------- */
const ACTIONS: Record<string, T3> = {
  "directory.moderate": ["Fiche ou événement : décision", "بطاقة أو فعالية: قرار", "Listing or event: decision"], "directory.setPremium": ["Mise en avant", "إبراز", "Promotion"], "directory.resolveReport": ["Signalement traité", "معالجة بلاغ", "Report handled"], "immobilier.resolveReport": ["Signalement immobilier traité", "معالجة بلاغ عقاري", "Property report handled"], "immobilier.moderate": ["Annonce immobilière : décision", "إعلان عقاري: قرار", "Property ad: decision"], "immobilier.withdraw": ["Annonce immobilière retirée", "سحب إعلان عقاري", "Property ad removed"],
  "catalog.moderateNews": ["Actualité : décision", "خبر: قرار", "News: decision"], "projects.moderate": ["Projet : décision", "مشروع: قرار", "Project: decision"], "reservations.moderate": ["Réservation : décision", "حجز: قرار", "Reservation: decision"], "requests.setStatus": ["Demande mise à jour", "تحديث طلب", "Request updated"], "reviews.moderate": ["Avis : décision", "تقييم: قرار", "Review: decision"], "transport.setDriverStatus": ["Chauffeur : décision", "سائق: قرار", "Driver: decision"], "commerce.updateOrderStatus": ["Commande mise à jour", "تحديث طلب شراء", "Order updated"],
  "users.setRole": ["Rôle modifié", "تغيير صلاحيات", "Role changed"], "admin.addStaff": ["Membre ajouté à l'équipe", "إضافة عضو للفريق", "Team member added"], "merchants.approve": ["Inscription approuvée", "قبول تسجيل", "Sign-up approved"], "merchants.reject": ["Inscription refusée", "رفض تسجيل", "Sign-up refused"], "merchants.link": ["Gérant rattaché", "ربط مسيّر", "Owner linked"], "merchants.unlink": ["Gérant détaché", "فصل مسيّر", "Owner unlinked"], "names.save": ["Noms de commerces modifiés", "تعديل أسماء محلات", "Business names edited"], "names.reset": ["Nom de commerce rétabli", "استرجاع اسم محل", "Business name reset"], "practical.set": ["Info pratique modifiée", "تحديث معلومة عملية", "Practical info updated"],
  "admin.saveBusiness": ["Commerce modifié", "تعديل صفحة مهني", "Business edited"], "admin.setBusinesses": ["Commerce : visibilité ou catégorie", "مهني: الظهور أو الفئة", "Business: visibility or category"], "admin.addCategory": ["Catégorie ajoutée", "إضافة فئة", "Category added"], "admin.setCategory": ["Catégorie modifiée", "تعديل فئة", "Category edited"], "admin.orderCategories": ["Ordre des catégories modifié", "تغيير ترتيب الفئات", "Category order changed"], "admin.deleteCategory": ["Catégorie supprimée", "حذف فئة", "Category deleted"], "admin.saveProduct": ["Produit modifié", "تعديل منتج", "Product edited"], "admin.setProducts": ["Produit : visibilité", "منتج: الظهور", "Product: visibility"],
  "admin.escalate": ["Avis demandé au super administrateur", "تصعيد إلى المدير العام", "Opinion requested"], "admin.saveOffer": ["Offre publiée ou modifiée", "نشر أو تعديل عرض", "Offer published or edited"], "admin.setOffer": ["Offre : arrêt ou reprise", "عرض: إيقاف أو استئناف", "Offer: stopped or resumed"], "admin.refuseProposal": ["Offre refusée", "رفض عرض", "Offer refused"], "admin.saveTowns": ["Villes et quartiers modifiés", "تعديل المدن والأحياء", "Towns and areas edited"], "admin.saveSettings": ["Réglages modifiés", "تعديل الإعدادات", "Settings edited"],
};
const VALUES: Record<string, T3> = { approved: ["Accepté", "قبول", "Approved"], rejected: ["Refusé", "رفض", "Refused"], removed: ["Retiré", "سحب", "Removed"], unavailable: ["Retiré", "سحب", "Removed"], cancelled: ["Annulé", "إلغاء", "Cancelled"], hidden: ["Masqué", "إخفاء", "Hidden"], visible: ["Visible", "إظهار", "Visible"], pending: ["En attente", "في الانتظار", "Pending"], contacted: ["Contacté", "تم الاتصال", "Contacted"], confirmed: ["Confirmé", "تأكيد", "Confirmed"], closed: ["Clôturé", "إغلاق", "Closed"], suspended: ["Suspendu", "تعليق", "Suspended"], processing: ["En préparation", "قيد التحضير", "Processing"], shipped: ["En livraison", "في التوصيل", "Shipped"], delivered: ["Livré", "تم التسليم", "Delivered"], ...ROLE_NAMES };
const detail = (d: string | null, l: Locale) => { if (!d) return ""; const [first, ...rest] = d.split(" · "); return [VALUES[first] ? tr(VALUES[first], l) : first, ...rest].join(" · "); };
export function NdAdminAudit() {
  const isAdmin = useAuth().user?.role === "admin"; const [days, setDays] = useState<"7" | "30" | "365">("7"); const [who, setWho] = useState(""); const [what, setWhat] = useState("");
  const q = trpc.admin.audit.useQuery({ days: Number(days), userId: who ? Number(who) : undefined }, { enabled: isAdmin }); const rows = (q.data?.items ?? []).filter(r => !what || r.action === what);
  const name = (a: string, l: Locale) => (ACTIONS[a] ? tr(ACTIONS[a], l) : a); const at = (d: Date | string, l: Locale) => new Intl.DateTimeFormat(tag(l), { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Tunis" }).format(new Date(d));
  return (
    <AdminShell title={["Journal des opérations", "سجلّ العمليات", "Activity log"]} intro={["Toutes les modifications faites par l'équipe, gardées 12 mois.", "كل عمليات الإدارة والإشراف، تُحفظ 12 شهرًا.", "Every change made by the team, kept for 12 months."]}>
      {locale => <AdminOnly locale={locale}>
        <div className="flex flex-wrap items-start gap-3"><Tabs value={days} onChange={setDays} locale={locale} options={[["7", ["7 derniers jours", "آخر 7 أيام", "Last 7 days"]], ["30", ["30 jours", "30 يومًا", "30 days"]], ["365", ["12 mois", "12 شهرًا", "12 months"]]]} /><Pick value={who} onChange={setWho} label={tr(["Tous les membres", "كل الأعضاء", "All members"], locale)} options={(q.data?.members ?? []).map(m => [String(m.id), m.name ?? `#${m.id}`])} /><Pick value={what} onChange={setWhat} label={tr(["Toutes les opérations", "كل العمليات", "All operations"], locale)} options={Object.keys(ACTIONS).map(k => [k, name(k, locale)])} /><CsvButton locale={locale} onClick={() => downloadCsv("journal", ["Date", "Membre", "Rôle", "Opération", "Élément", "Détail"], rows.map(r => [at(r.createdAt, "fr"), r.userName, tr(ROLE_NAMES[r.role as Role] ?? [r.role, r.role, r.role], "fr"), name(r.action, "fr"), r.target, detail(r.detail, "fr")]))} /></div>
        <Results loading={q.isLoading} error={q.isError} empty={false} locale={locale}><DataTable rows={rows} locale={locale} size={25} resetKey={`${days}|${who}|${what}`} columns={[
          { head: ["Date", "التاريخ", "Date"], cell: r => <span dir="ltr" className="whitespace-nowrap">{at(r.createdAt, locale)}</span> }, { head: ["Membre", "العضو", "Member"], cell: r => <bdi className="font-semibold">{r.userName ?? `#${r.userId}`}</bdi> }, { head: ["Rôle", "الدور", "Role"], cell: r => tr(ROLE_NAMES[r.role as Role] ?? [r.role, r.role, r.role], locale) }, { head: ["Opération", "العملية", "Operation"], cell: r => name(r.action, locale) }, { head: ["Élément", "العنصر", "Item"], cell: r => <bdi>{r.target ?? "—"}</bdi> }, { head: ["Détail", "التفاصيل", "Detail"], cell: r => <bdi className="text-[var(--nd-muted)]">{detail(r.detail, locale)}</bdi> },
        ]} /></Results>
      </AdminOnly>}
    </AdminShell>
  );
}
