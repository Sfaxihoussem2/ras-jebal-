import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { Plus, ShieldAlert, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, btnPrimary, card, formatDate, inputCls } from "@/pages/directory/shared";
import { Icon, NdShell } from "../Layout";
import { Breadcrumb, CheckOption, ContactPanel, EmptyState, FavoriteButton, FilterGroup, FilterPanel, PageHead, Pagination, SearchBox, Skeleton } from "../listing";

/* Projets locaux : liste, fiche, dépôt et modification. */

const HOME: T3 = ["Accueil", "الرئيسية", "Home"];
const PROJECTS: T3 = ["Projets", "المشاريع", "Projects"];
export const PROJECT_CATEGORIES: Record<string, T3> = { "Projets associatifs": ["Associatifs", "جمعياتية", "Associations"], "Projets entrepreneuriaux": ["Entrepreneuriaux", "ريادة أعمال", "Business"], "Projets technologiques": ["Technologiques", "تكنولوجية", "Technology"], "Projets culturels": ["Culturels", "ثقافية", "Culture"], "Projets éducatifs": ["Éducatifs", "تعليمية", "Education"], "Projets environnementaux": ["Environnementaux", "بيئية", "Environment"], "Projets sportifs": ["Sportifs", "رياضية", "Sport"], "Projets communautaires": ["Communautaires", "مجتمعية", "Community"] };
type Status = "planned" | "active" | "completed" | "archived";
const STATUS: Record<Status, T3> = { planned: ["Prévu", "مخطّط له", "Planned"], active: ["En cours", "جارٍ", "In progress"], completed: ["Terminé", "منتهٍ", "Completed"], archived: ["Archivé", "مؤرشف", "Archived"] };
const category = (c: string, l: Locale) => (PROJECT_CATEGORIES[c] ? tr(PROJECT_CATEGORIES[c], l) : c);

/* ---------------------------------- Liste ---------------------------------- */
export function NdProjects() {
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [status, setStatus] = useState<Status | undefined>(); const [page, setPage] = useState(1);
  const query = trpc.projects.list.useQuery({ q: q || undefined, category: cat || undefined, status, sort: "newest", page, pageSize: 12 });
  const total = query.data?.total ?? 0; const items = query.data?.items ?? [];
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);
  return (
    <NdShell>
      {({ locale }) => (
        <>
          <PageHead crumbs={[["/", tr(HOME, locale)], [null, tr(PROJECTS, locale)]]} title={tr(["Projets de Ras Jebel", "مشاريع رأس الجبل", "Ras Jebel projects"], locale)} count={query.data?.available ? total : undefined} intro={tr(["Des initiatives locales à découvrir, soutenir ou rejoindre.", "مبادرات محلية يمكنك اكتشافها أو دعمها أو الانضمام إليها.", "Local initiatives to discover, support or join."], locale)} locale={locale}><Link href="/projets/ajouter" className="nd-btn nd-btn--m self-start"><Plus size={16} aria-hidden />{tr(["Présenter un projet", "قدّم مشروعًا", "Submit a project"], locale)}</Link></PageHead>
          <div className="nd-container grid items-start gap-6 pb-14 lg:grid-cols-[280px_1fr]">
            <FilterPanel locale={locale} onReset={q || cat || status ? () => { setQ(""); setCat(""); setStatus(undefined); setPage(1); } : undefined}>
              <div className="mb-3 [&>form]:!w-full"><SearchBox value={q} onSearch={v => { setQ(v); setPage(1); }} placeholder={tr(["Rechercher", "بحث", "Search"], locale)} locale={locale} /></div>
              <FilterGroup title={tr(["Domaine", "المجال", "Field"], locale)}>{Object.keys(PROJECT_CATEGORIES).map(c => <CheckOption key={c} label={category(c, locale)} checked={cat === c} onChange={() => { setCat(cat === c ? "" : c); setPage(1); }} />)}</FilterGroup>
              <FilterGroup title={tr(["Avancement", "التقدّم", "Progress"], locale)}>{(Object.keys(STATUS) as Status[]).map(s => <CheckOption key={s} label={tr(STATUS[s], locale)} checked={status === s} onChange={() => { setStatus(status === s ? undefined : s); setPage(1); }} />)}</FilterGroup>
            </FilterPanel>
            <section className="min-w-0">
              {query.isLoading ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map(i => <Skeleton key={i} />)}</div>
                : query.isError || query.data?.available === false ? <EmptyState text={tr(["Les projets sont momentanément indisponibles.", "المشاريع غير متاحة مؤقتًا.", "Projects are temporarily unavailable."], locale)} locale={locale} />
                : items.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{items.map(p => <article key={p.id} className="nd-card relative flex flex-col overflow-hidden !rounded-xl hover:border-[var(--nd-brand)]">
                  <div className="relative grid h-[180px] place-items-center overflow-hidden bg-[var(--nd-field)]">{p.images[0] ? <img src={p.images[0]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /> : <Icon name="image" />}<span className="absolute start-2.5 top-2.5 rounded-md bg-white/95 px-2.5 py-0.5 text-[13px] font-bold">{tr(STATUS[p.status], locale)}</span></div>
                  <span className="absolute end-2.5 top-2.5 z-[1]"><FavoriteButton type="project" slug={p.slug} label={p.title} locale={locale} /></span>
                  <div className="flex flex-1 flex-col gap-1.5 p-4"><p className="text-[12.5px] font-bold text-[var(--nd-brand)]">{category(p.category, locale)}</p><h2 className="text-[17px] font-bold leading-snug"><Link href={`/projets/${p.slug}`} className="after:absolute after:inset-0"><bdi>{p.title}</bdi></Link></h2><p className="line-clamp-2 text-[14px] text-[var(--nd-ink-2)]" dir="auto">{p.shortDescription}</p><p className="mt-auto flex items-center gap-1.5 pt-1 text-[13px] text-[var(--nd-muted)]"><Icon name="pin" /><bdi className="truncate">{p.location}</bdi></p></div>
                </article>)}</div>
                : <EmptyState text={tr(["Aucun projet ne correspond.", "لا يوجد مشروع مطابق.", "No matching project."], locale)} action={{ href: "/projets/ajouter", label: ["Présenter un projet", "قدّم مشروعًا", "Submit a project"] }} locale={locale} />}
              <Pagination page={page} pages={Math.max(1, Math.ceil(total / 12))} onPage={setPage} locale={locale} />
            </section>
          </div>
        </>
      )}
    </NdShell>
  );
}

/* ---------------------------------- Fiche ---------------------------------- */
export function NdProjectDetail() {
  const [, params] = useRoute("/projets/:slug"); const slug = params?.slug ?? "";
  const query = trpc.projects.detail.useQuery({ slug }, { enabled: Boolean(slug) }); const p = query.data; const [open, setOpen] = useState(false);
  const report = trpc.projects.report.useMutation({ onSuccess: () => setOpen(false), onError: e => { toast.error(e.message); } });
  return (
    <NdShell>
      {({ locale }) => {
        if (query.isLoading) return <div className="nd-container py-8"><Skeleton h="h-96" /></div>;
        if (!p) return <div className="nd-container py-10"><EmptyState text={tr(["Projet introuvable.", "المشروع غير موجود.", "Project not found."], locale)} action={{ href: "/projets", label: PROJECTS }} locale={locale} /></div>;
        const block = (title: T3, text: string | null) => text && <section><h2 className="mb-2 text-[20px] font-bold">{tr(title, locale)}</h2><p className="whitespace-pre-line text-[15px] leading-7" dir="auto">{text}</p></section>;
        return (
          <div className="nd-container flex flex-col gap-5 pb-14 pt-5">
            <Breadcrumb items={[["/", tr(HOME, locale)], ["/projets", tr(PROJECTS, locale)], [null, p.title]]} locale={locale} />
            <div className="flex items-start justify-between gap-3"><div><p className="text-[13px] font-bold text-[var(--nd-brand)]">{category(p.category, locale)} · {tr(STATUS[p.status], locale)}</p><h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]"><bdi>{p.title}</bdi></h1><p className="mt-1 text-[14px] text-[var(--nd-muted)]">{tr(["Proposé par", "مقدّم من", "Submitted by"], locale)} <bdi>{p.ownerName || tr(["un membre", "عضو", "a member"], locale)}</bdi> · {formatDate(p.createdAt, locale)}</p></div><FavoriteButton type="project" slug={p.slug} label={p.title} locale={locale} className="!size-10 shrink-0 border border-[var(--nd-line)]" /></div>
            {p.images.length > 0 && <div className={`grid gap-3 ${p.images.length > 1 ? "sm:grid-cols-4" : ""}`}>{p.images.map((src, i) => <img key={src} src={src} alt={i ? "" : p.title} loading={i ? "lazy" : undefined} className={`w-full rounded-xl object-cover ${i ? "h-44 sm:h-[180px]" : `h-64 sm:h-[372px] ${p.images.length > 1 ? "sm:col-span-2 sm:row-span-2" : ""}`}`} />)}</div>}
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
              <div className="flex min-w-0 flex-col gap-6">
                {block(["Le projet", "المشروع", "The project"], p.description)}{block(["Objectifs", "الأهداف", "Goals"], p.objectives)}{block(["Besoins", "الاحتياجات", "Needs"], p.requirements)}
                <div>{report.isSuccess ? <p role="status" className="text-[14px] font-semibold text-[#067647]">{tr(["Merci, le signalement est envoyé.", "شكرًا، تم إرسال البلاغ.", "Thanks, your report was sent."], locale)}</p> : <><button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex items-center gap-2 text-[14px] font-semibold text-[var(--nd-danger)]"><ShieldAlert size={16} aria-hidden />{tr(["Signaler ce projet", "الإبلاغ عن هذا المشروع", "Report this project"], locale)}</button>{open && <form onSubmit={e => { e.preventDefault(); report.mutate({ projectId: p.id, reason: String(new FormData(e.currentTarget).get("reason")) }); }} className="mt-3 flex max-w-lg flex-col gap-2"><textarea name="reason" required minLength={10} maxLength={2000} aria-label={tr(["Motif", "السبب", "Reason"], locale)} placeholder={tr(["Motif (10 caractères minimum)", "السبب (10 أحرف على الأقل)", "Reason (min. 10 characters)"], locale)} className="nd-input !h-24 py-2" /><button disabled={report.isPending} className="nd-btn nd-btn--m self-start !bg-[var(--nd-danger)]">{tr(["Envoyer", "إرسال", "Send"], locale)}</button></form>}</>}</div>
              </div>
              <ContactPanel name={p.contactName || p.ownerName || p.title} phone={p.contactPhone} mapsQuery={`${p.location}, Tunisie`} locale={locale} extra={p.contactEmail ? <a href={`mailto:${p.contactEmail}`} className="nd-btn nd-btn--outline w-full">{tr(["Écrire un e-mail", "إرسال بريد", "Send an email"], locale)}</a> : undefined} />
            </div>
          </div>
        );
      }}
    </NdShell>
  );
}

/* ---------------------------- Dépôt et modification ---------------------------- */
const readFile = (file: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(file); });

export function NdProjectAdd() {
  const auth = useAuth(); const [, navigate] = useLocation(); const editId = Number(new URLSearchParams(useSearch()).get("edit")) || 0;
  const mine = trpc.projects.mine.useQuery(undefined, { enabled: Boolean(editId) && auth.isAuthenticated });
  const editing = editId ? mine.data?.items.find(p => p.id === editId) : undefined;
  // Les photos déjà en ligne sont gardées : le serveur remplace toute la liste à chaque enregistrement.
  const [kept, setKept] = useState<string[]>([]); const [added, setAdded] = useState<{ url: string; type: "image/jpeg" | "image/png" | "image/webp" }[]>([]);
  useEffect(() => { setKept(editing?.images ?? []); setAdded([]); }, [editing?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const utils = trpc.useUtils(); const upload = trpc.projects.uploadImage.useMutation(); const create = trpc.projects.create.useMutation(); const update = trpc.projects.update.useMutation();
  const busy = upload.isPending || create.isPending || update.isPending; const count = kept.length + added.length;
  const pick = async (files: FileList | null, locale: Locale) => {
    const list = Array.from(files ?? []); const ok = list.filter(f => ["image/jpeg", "image/png", "image/webp"].includes(f.type) && f.size <= 5 * 1024 * 1024).slice(0, 12 - count);
    if (ok.length < list.length) toast.error(tr(["Certaines photos sont ignorées : JPG, PNG ou WebP, 5 Mo maximum, 12 au plus.", "تم تجاهل بعض الصور: JPG أو PNG أو WebP، 5 ميغا كحد أقصى، 12 على الأكثر.", "Some photos were skipped: JPG, PNG or WebP, 5 MB max, up to 12."], locale));
    const read = await Promise.all(ok.map(async f => ({ url: await readFile(f), type: f.type as "image/jpeg" }))); setAdded(a => [...a, ...read]);
  };
  const submit = async (e: FormEvent<HTMLFormElement>, locale: Locale) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) ?? "").trim();
    const images = [...kept];
    try { for (const a of added) images.push((await upload.mutateAsync({ data: a.url.split(",")[1] ?? "", contentType: a.type })).url); }
    catch { toast.error(tr(["L'envoi des photos a échoué. Réessayez, ou retirez-les pour continuer.", "فشل إرسال الصور. أعد المحاولة أو احذفها للمتابعة.", "Photo upload failed. Try again, or remove them to continue."], locale)); return; }
    const data = { title: s("title"), shortDescription: s("shortDescription"), description: s("description"), category: s("category"), location: s("location"), objectives: s("objectives"), requirements: s("requirements"), contactName: s("contactName"), contactPhone: s("contactPhone"), contactEmail: s("contactEmail"), status: s("status") as Status, images };
    try { if (editing) await update.mutateAsync({ ...data, id: editing.id }); else await create.mutateAsync(data); void utils.projects.invalidate(); toast.success(tr(["Projet envoyé pour vérification.", "تم إرسال المشروع للمراجعة.", "Project sent for review."], locale)); navigate("/compte/projets"); }
    catch (error) { toast.error(error instanceof Error && !error.message.startsWith("[") ? error.message : tr(["Vérifiez les champs du formulaire.", "تحقق من حقول الاستمارة.", "Check the form fields."], locale)); }
  };
  return (
    <Shell>
      {({ locale }) => (
        <>
          <Hero title={editId ? tr(["Modifier le projet", "تعديل المشروع", "Edit project"], locale) : tr(["Présenter un projet", "قدّم مشروعًا", "Submit a project"], locale)} intro={tr(["Le projet est publié après vérification par un modérateur.", "يُنشر المشروع بعد مراجعة المشرف.", "The project goes live after a moderator's review."], locale)} back={{ href: editId ? "/compte/projets" : "/projets", label: editId ? tr(["Mes projets", "مشاريعي", "My projects"], locale) : tr(PROJECTS, locale) }} />
          {auth.loading || (editId && mine.isLoading && auth.isAuthenticated) ? <Skeleton /> : !auth.isAuthenticated ? <LoginPrompt locale={locale} /> : editId && !editing ? <Empty text={tr(["Projet introuvable dans votre compte.", "المشروع غير موجود في حسابك.", "Project not found in your account."], locale)} /> : (
            <form key={editing?.id ?? "new"} onSubmit={e => void submit(e, locale)} className={`${card} flex max-w-3xl flex-col gap-4`}>
              <Label text={tr(["Titre", "العنوان", "Title"], locale)}><input name="title" required minLength={3} maxLength={255} defaultValue={editing?.title} className={inputCls} /></Label>
              <Label text={tr(["Résumé (10 à 500 caractères)", "ملخّص (من 10 إلى 500 حرف)", "Summary (10 to 500 characters)"], locale)}><textarea name="shortDescription" required minLength={10} maxLength={500} rows={2} defaultValue={editing?.shortDescription} className={`${inputCls} h-auto py-2`} /></Label>
              <Label text={tr(["Description détaillée", "وصف مفصّل", "Detailed description"], locale)}><textarea name="description" required minLength={20} rows={6} defaultValue={editing?.description} className={`${inputCls} h-auto py-2`} /></Label>
              <div className="grid gap-4 sm:grid-cols-3"><Label text={tr(["Domaine", "المجال", "Field"], locale)}><select name="category" defaultValue={editing?.category} className={inputCls}>{Object.keys(PROJECT_CATEGORIES).map(c => <option key={c} value={c}>{category(c, locale)}</option>)}</select></Label><Label text={tr(["Lieu", "المكان", "Place"], locale)}><input name="location" required minLength={2} maxLength={180} defaultValue={editing?.location ?? "Ras Jebel"} className={inputCls} /></Label><Label text={tr(["Avancement", "التقدّم", "Progress"], locale)}><select name="status" defaultValue={editing?.status ?? "planned"} className={inputCls}>{(Object.keys(STATUS) as Status[]).map(s => <option key={s} value={s}>{tr(STATUS[s], locale)}</option>)}</select></Label></div>
              <Label text={tr(["Objectifs (facultatif)", "الأهداف (اختياري)", "Goals (optional)"], locale)}><textarea name="objectives" maxLength={5000} rows={3} defaultValue={editing?.objectives ?? ""} className={`${inputCls} h-auto py-2`} /></Label>
              <Label text={tr(["Besoins : bénévoles, matériel, financement… (facultatif)", "الاحتياجات: متطوعون، معدات، تمويل… (اختياري)", "Needs: volunteers, equipment, funding… (optional)"], locale)}><textarea name="requirements" maxLength={5000} rows={3} defaultValue={editing?.requirements ?? ""} className={`${inputCls} h-auto py-2`} /></Label>
              <div className="grid gap-4 sm:grid-cols-3"><Label text={tr(["Contact affiché", "جهة الاتصال", "Contact shown"], locale)}><input name="contactName" defaultValue={editing?.contactName ?? ""} className={inputCls} /></Label><Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="contactPhone" inputMode="tel" dir="ltr" defaultValue={editing?.contactPhone ?? ""} className={inputCls} /></Label><Label text={tr(["E-mail", "البريد", "Email"], locale)}><input name="contactEmail" type="email" dir="ltr" defaultValue={editing?.contactEmail ?? ""} className={inputCls} /></Label></div>
              <fieldset><legend className="nd-label mb-2">{tr(["Photos", "الصور", "Photos"], locale)} <span dir="ltr" className="font-normal text-[var(--nd-muted)]">{count}/12</span></legend>
                {count > 0 && <ul className="mb-3 grid grid-cols-3 gap-3 sm:grid-cols-6">{[...kept.map(src => ({ src, drop: () => setKept(k => k.filter(x => x !== src)) })), ...added.map((a, i) => ({ src: a.url, drop: () => setAdded(l => l.filter((_, j) => j !== i)) }))].map((x, i) => <li key={i} className="relative"><img src={x.src} alt="" className="aspect-square w-full rounded-lg object-cover" /><button type="button" onClick={x.drop} aria-label={tr([`Retirer la photo ${i + 1}`, `حذف الصورة ${i + 1}`, `Remove photo ${i + 1}`], locale)} className="absolute end-1 top-1 grid size-7 place-items-center rounded-full bg-white text-[#b42318]"><Trash2 size={14} /></button></li>)}</ul>}
                {count < 12 && <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[var(--nd-field)] p-5 text-[14px] text-[var(--nd-muted)] focus-within:border-[var(--nd-brand)]"><Upload size={22} aria-hidden />{tr(["Ajouter des photos (5 Mo max)", "أضف صورًا (5 ميغا كحد أقصى)", "Add photos (5 MB max)"], locale)}<input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { void pick(e.target.files, locale); e.target.value = ""; }} /></label>}
              </fieldset>
              <button disabled={busy} className={`${btnPrimary} self-start`}>{busy ? "…" : tr(["Envoyer pour vérification", "إرسال للمراجعة", "Send for review"], locale)}</button>
            </form>
          )}
        </>
      )}
    </Shell>
  );
}
