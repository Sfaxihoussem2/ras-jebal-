import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { ArrowRight, Bell, Briefcase, Bus, Camera, Car, FileText, Map as MapIcon, Pill, Scissors, Shirt, ShieldAlert, Sofa, Stethoscope, User, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { BookingOrRequest } from "@/components/BookingWidget";
import { Reviews } from "@/components/Reviews";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { HUBS, RequestConfig, T3, Vertical, tr, verticalByKey, verticalByRoute } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { FieldInput } from "@/pages/directory/RequestForm";
import { QueueCard } from "@/pages/salon/QueueCard";
import { Icon, NdShell } from "../Layout";
import { Breadcrumb, CheckOption, EmptyState, FavoriteButton, FilterGroup, FilterPanel, PageHead, Pagination, SearchBox, SectionTitle, Skeleton, ViewToggle, whatsappLink, type View } from "../listing";

/* Gabarit commun des métiers (maquettes 05.02 Mariages, 05.06 Hébergement…) : univers, liste, fiche. */

type Entry = { id: number; slug: string; title: string; summary: string | null; description?: string | null; images: string[]; attrs: Record<string, string>; priceLabel: string | null; city: string | null; address: string | null; featured?: boolean | number | null; contactPhone: string | null; contactWhatsapp: string | null; latitude?: string | null; longitude?: string | null; expiresAt?: string | Date | null; vertical: string };

const HOME: T3 = ["Accueil", "الرئيسية", "Home"];
const HUB_OF: Partial<Record<Vertical["group"], string>> = { evenementiel: "/evenementiel", beaute: "/beaute", sante: "/sante" };
const crumbsFor = (v: Vertical, locale: Locale, last?: string): [string | null, string][] => {
  const hub = HUB_OF[v.group];
  return [["/", tr(HOME, locale)], ...(hub ? [[hub, tr(HUBS[hub].title, locale)] as [string, string]] : []), [last ? v.route : null, tr(v.title, locale)], ...(last ? [[null, last] as [null, string]] : [])];
};
const specs = (v: Vertical, e: Entry) => v.fields.filter(f => f.type !== "textarea" && e.attrs[f.key] && !/^https?:/.test(e.attrs[f.key]));

/* --------------------------------- Carte --------------------------------- */
export function NdEntryCard({ entry: e, v, view = "grid", locale }: { entry: Entry; v: Vertical; view?: View; locale: Locale }) {
  const href = `${v.detailBase}/${e.slug}`;
  const badgeKey = v.fields.find(f => f.filter)?.key;
  const wa = whatsappLink(e.contactWhatsapp || e.contactPhone);
  const facts = specs(v, e).filter(f => f.key !== badgeKey).slice(0, 3).map(f => e.attrs[f.key]).join(" · ");
  return (
    <article className={`nd-card flex overflow-hidden !rounded-xl ${view === "list" ? "flex-col sm:flex-row" : "flex-col"}`}>
      <div className={`relative grid h-[180px] place-items-center overflow-hidden bg-[var(--nd-field)] ${view === "list" ? "sm:h-auto sm:w-60 sm:shrink-0" : ""}`}>
        {e.images[0] ? <img src={e.images[0]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /> : <Icon name="image" />}
        <div className="absolute start-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {e.featured ? <span className="rounded-md bg-[var(--nd-promo)] px-2.5 py-0.5 text-[13px] font-bold text-white">{tr(["Mis en avant", "مميّز", "Featured"], locale)}</span> : null}
          {badgeKey && e.attrs[badgeKey] && <span className="rounded-md bg-white/95 px-2.5 py-0.5 text-[13px] font-bold text-[var(--nd-ink-2)]"><bdi>{e.attrs[badgeKey]}</bdi></span>}
        </div>
        <div className="absolute end-2.5 top-2.5"><FavoriteButton type={v.key} slug={e.slug} label={e.title} locale={locale} /></div>
        {e.images.length > 1 && <span className="absolute bottom-2.5 end-2.5 flex items-center gap-1 rounded-md bg-[#1c2228cc] px-2 py-0.5 text-[12px] font-semibold text-white"><Camera size={12} aria-hidden />{tr([`${e.images.length} photos`, `${e.images.length} صورة`, `${e.images.length} photos`], locale)}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-3.5 pb-3.5 pt-3">
        <h3 className="text-[17px] font-bold leading-snug"><Link href={href} className="hover:text-[var(--nd-brand)]"><bdi>{e.title}</bdi></Link></h3>
        {facts && <p className="flex items-center gap-1.5 text-[13px] text-[var(--nd-muted)]"><Icon name="check" /><bdi className="truncate">{facts}</bdi></p>}
        {(e.city || e.address) && <p className="flex items-center gap-1.5 text-[13px] text-[var(--nd-muted)]"><Icon name="pin" /><bdi className="truncate">{[e.city, e.address].filter(Boolean).join(" · ")}</bdi></p>}
        {e.priceLabel && <p className="text-[14px]"><strong className="text-[var(--nd-brand)]"><bdi>{e.priceLabel}</bdi></strong> <span className="text-[12px] text-[var(--nd-muted)]">{tr(v.priceLabel ?? ["Prix indicatif", "سعر تقريبي", "Indicative price"], locale)}</span></p>}
        <div className="mt-auto flex gap-2 pt-1.5">
          {e.contactPhone ? <a href={`tel:${e.contactPhone}`} className="nd-btn nd-btn--m nd-btn--outline !h-8 flex-1 !px-3 !text-[13px]"><Icon name="phone" />{tr(["Appeler", "اتصل", "Call"], locale)}</a> : <Link href={href} className="nd-btn nd-btn--m !h-8 flex-1 !px-3 !text-[13px]">{tr(["Voir la fiche", "عرض الصفحة", "View"], locale)}</Link>}
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="nd-btn nd-btn--soft nd-btn--m !h-8 flex-1 !px-3 !text-[13px]"><Icon name="whatsapp-sm" />{tr(["WhatsApp", "واتساب", "WhatsApp"], locale)}</a>}
        </div>
      </div>
    </article>
  );
}

/* --------------------------------- Liste --------------------------------- */
export function NdVerticalList({ vkey, presetFilter }: { vkey: string; presetFilter?: Record<string, string> }) {
  const v = verticalByKey(vkey)!;
  const [q, setQ] = useState(""); const [filters, setFilters] = useState<Record<string, string>>({}); const [page, setPage] = useState(1); const [view, setView] = useState<View>("grid");
  const merged = useMemo(() => ({ ...filters, ...(presetFilter ?? {}) }), [filters, presetFilter]);
  const query = trpc.directory.list.useQuery({ vertical: v.key, q: q.trim() || undefined, filters: merged, page, pageSize: 12 });
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);
  const set = (key: string, value: string) => { setFilters(c => ({ ...c, [key]: c[key] === value ? "" : value })); setPage(1); };
  const filterFields = v.fields.filter(f => f.filter && f.options && !(presetFilter && f.key in presetFilter));
  const quick = filterFields[0];
  const total = query.data?.total ?? 0; const pages = Math.max(1, Math.ceil(total / 12));
  const items = (query.data?.items ?? []) as Entry[];
  return (
    <NdShell>
      {({ locale }) => (
        <>
          <PageHead crumbs={crumbsFor(v, locale)} title={tr(v.title, locale)} count={query.data ? total : undefined} intro={tr(v.intro, locale)} locale={locale}>
            <div className="flex flex-wrap items-center gap-2">
              {quick?.options?.map(o => <button key={o} type="button" aria-pressed={filters[quick.key] === o} onClick={() => set(quick.key, o)} className={`flex h-9 items-center rounded-full border px-4 text-[14px] font-semibold ${filters[quick.key] === o ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white hover:border-[var(--nd-brand)]"}`}><bdi>{o}</bdi></button>)}
              <span className="ms-auto flex flex-wrap gap-2">
                {v.key === "jobs" && <><Link href="/emploi/cv" className="nd-btn nd-btn--m nd-btn--outline">{tr(["Déposer mon CV", "أودع سيرتي الذاتية", "Submit my CV"], locale)}</Link><Link href="/emploi/publier" className="nd-btn nd-btn--m nd-btn--outline">{tr(["Publier une offre", "انشر عرض شغل", "Post a job"], locale)}</Link></>}
                <Link href={`/pro/publier?vertical=${v.key}`} className="nd-btn nd-btn--m"><Icon name="plus" />{tr(["Publier une fiche", "انشر إعلاناً", "Add a listing"], locale)}</Link>
              </span>
            </div>
          </PageHead>
          <div className="nd-container grid items-start gap-6 pb-14 lg:grid-cols-[280px_1fr]">
            <FilterPanel locale={locale} onReset={Object.values(filters).some(Boolean) || q ? () => { setFilters({}); setQ(""); setPage(1); } : undefined}>
              <div className="mb-3 [&>form]:!w-full"><SearchBox value={q} onSearch={s => { setQ(s); setPage(1); }} placeholder={tr(["Rechercher", "بحث", "Search"], locale)} locale={locale} /></div>
              {filterFields.map(f => <FilterGroup key={f.key} title={tr(f.label, locale)}>{f.options!.map(o => <CheckOption key={o} label={o} checked={filters[f.key] === o} onChange={() => set(f.key, o)} />)}</FilterGroup>)}
            </FilterPanel>
            <section aria-label={tr(v.title, locale)} className="min-w-0">
              <div className="mb-4 flex justify-end"><ViewToggle value={view} onChange={setView} locale={locale} /></div>
              {query.data && !query.data.available && <p role="status" className="nd-card mb-4 p-4 text-[14px] font-semibold text-[var(--nd-promo)]">{tr(["Base de données indisponible : aucune donnée affichée.", "قاعدة البيانات غير متاحة.", "Database unavailable: no data shown."], locale)}</p>}
              {query.isLoading ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map(i => <Skeleton key={i} />)}</div>
                : items.length ? <div className={view === "grid" ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "flex flex-col gap-4"}>{items.map(e => <NdEntryCard key={e.id} entry={e} v={v} view={view} locale={locale} />)}</div>
                : query.data?.available !== false && <EmptyState text={tr(v.empty, locale)} action={{ href: `/pro/publier?vertical=${v.key}`, label: ["Publier la première fiche", "انشر أول إعلان", "Post the first listing"] }} locale={locale} />}
              <Pagination page={page} pages={pages} onPage={setPage} locale={locale} />
            </section>
          </div>
        </>
      )}
    </NdShell>
  );
}

/* ------------------------------ Formulaire de demande ------------------------------ */
function NdRequestForm({ config, entry, locale }: { config: RequestConfig; entry: Entry; locale: Locale }) {
  const [done, setDone] = useState<{ reference: string; wa: string | null } | null>(null);
  const mutation = trpc.requests.create.useMutation({ onError: e => { toast.error(e.message); } });
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload: Record<string, string> = {};
    for (const f of config.fields) { const x = String(form.get(f.key) ?? "").trim(); if (x) payload[f.key] = x; }
    const name = String(form.get("name")); const phone = String(form.get("phone")); const preferredDate = String(form.get("preferredDate") ?? ""); const message = String(form.get("message") ?? "");
    const res = await mutation.mutateAsync({ kind: config.kind, entryId: entry.id, name, phone, preferredDate: preferredDate || undefined, message: message || undefined, payload });
    const text = [`${tr(config.title, locale)} — ${entry.title}`, `Réf. ${res.reference}`, `${name} · ${phone}`, preferredDate, ...Object.values(payload), message].filter(Boolean).join("\n");
    const wa = whatsappLink(entry.contactWhatsapp || entry.contactPhone);
    setDone({ reference: res.reference, wa: wa ? `${wa}?text=${encodeURIComponent(text)}` : null });
  };
  if (done) return (
    <div role="status" className="nd-card flex flex-col gap-2 border-[#abefc6] bg-[#ecfdf3] p-5">
      <p className="font-bold text-[#067647]">{tr(["Demande envoyée.", "تم إرسال الطلب.", "Request sent."], locale)} <span dir="ltr" className="font-mono">{done.reference}</span></p>
      <p className="text-[14px] text-[#067647]">{tr(["Le professionnel vous recontacte. Gardez la référence.", "سيتصل بك المهني. احتفظ بالمرجع.", "The professional will get back to you. Keep the reference."], locale)}</p>
      {done.wa && <a href={done.wa} target="_blank" rel="noreferrer" className="nd-btn nd-btn--soft nd-btn--m"><Icon name="whatsapp-sm" />{tr(["Confirmer par WhatsApp", "التأكيد عبر واتساب", "Confirm on WhatsApp"], locale)}</a>}
    </div>
  );
  const field = (label: string, input: ReactNode, key: string) => <label key={key} className="flex flex-col gap-1.5"><span className="nd-label">{label}</span>{input}</label>;
  return (
    <form onSubmit={submit} className="nd-card flex flex-col gap-3 p-5 shadow-[0_4px_16px_#0000000f]">
      <h2 className="text-[18px] font-bold">{tr(config.title, locale)}</h2>
      <p className="-mt-1 text-[13px] text-[var(--nd-muted)]">{tr(["Gratuit et sans engagement. Le professionnel vous répond directement.", "مجاني وبدون التزام. يجيبك المهني مباشرة.", "Free, no commitment. The professional answers you directly."], locale)}</p>
      {config.dateLabel && field(tr(config.dateLabel, locale), <input name="preferredDate" type="date" required className="nd-input !h-11" />, "date")}
      {config.fields.map(f => field(tr(f.label, locale), <span className="contents [&>*]:!h-11 [&>*]:w-full [&>*]:rounded-[10px] [&>*]:border-[1.5px] [&>*]:border-[var(--nd-field)] [&>*]:px-3 [&>textarea]:!h-20 [&>textarea]:py-2"><FieldInput field={f} locale={locale} /></span>, f.key))}
      {field(tr(["Nom", "الاسم", "Name"], locale), <input name="name" required minLength={2} autoComplete="name" className="nd-input !h-11" />, "name")}
      {field(tr(["Téléphone", "رقم الهاتف", "Phone"], locale), <input name="phone" required minLength={6} inputMode="tel" autoComplete="tel" dir="ltr" className="nd-input !h-11" />, "phone")}
      {field(tr(["Message (facultatif)", "رسالة (اختياري)", "Message (optional)"], locale), <textarea name="message" rows={3} className="nd-input !h-auto py-2" />, "message")}
      <button disabled={mutation.isPending} className="nd-btn">{mutation.isPending ? "…" : tr(config.cta, locale)}</button>
    </form>
  );
}

/* ---------------------------------- Fiche ---------------------------------- */
export function NdVerticalDetail({ vkey, pattern }: { vkey: string; pattern: string }) {
  const [, params] = useRoute<{ slug: string }>(pattern);
  const slug = params?.slug ?? "";
  const query = trpc.directory.detail.useQuery({ slug }, { enabled: Boolean(slug) });
  const e = query.data as Entry | null | undefined;
  const v = verticalByKey(e?.vertical ?? vkey)!;
  const related = trpc.directory.list.useQuery({ vertical: v.key, page: 1, pageSize: 5 });
  const report = trpc.directory.report.useMutation({ onSuccess: () => { toast.success("✓"); }, onError: x => { toast.error(x.message); } });
  const [reportOpen, setReportOpen] = useState(false); const [all, setAll] = useState(false);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [slug]);
  return (
    <NdShell>
      {({ locale }) => {
        if (query.isLoading) return <div className="nd-container py-8"><Skeleton h="h-96" /></div>;
        if (!e) return <div className="nd-container py-10"><EmptyState text={tr(["Fiche introuvable ou expirée.", "الصفحة غير موجودة أو منتهية.", "Listing not found or expired."], locale)} action={{ href: v.route, label: v.title }} locale={locale} /></div>;
        const facts = specs(v, e);
        const tiles = facts.slice(0, 4);
        const links = v.fields.filter(f => /^https?:/.test(e.attrs[f.key] ?? ""));
        const long = v.fields.filter(f => f.type === "textarea" && e.attrs[f.key]);
        const pics = all ? e.images : e.images.slice(0, 5);
        const where = [e.address, e.city].filter(Boolean).join(", ");
        const isSalon = ["salons", "barbers"].includes(v.key);
        return (
          <div className="nd-container flex flex-col gap-6 pb-14 pt-5">
            <Breadcrumb items={crumbsFor(v, locale, e.title)} locale={locale} />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]" dir="auto">{e.title}</h1>{(e.summary || where) && <p className="mt-1 text-[15px] text-[var(--nd-muted)]" dir="auto">{[e.summary, where].filter(Boolean).join(" · ")}</p>}</div>
              <div className="flex gap-2"><button type="button" className="nd-btn nd-btn--m !border-[var(--nd-line)] !bg-white !text-[var(--nd-ink)]" onClick={() => { if (navigator.share) void navigator.share({ title: e.title, url: location.href }).catch(() => undefined); else void navigator.clipboard?.writeText(location.href).then(() => toast.success(tr(["Lien copié", "تم نسخ الرابط", "Link copied"], locale))); }}><Icon name="share-dark" />{tr(["Partager", "مشاركة", "Share"], locale)}</button><FavoriteButton type={v.key} slug={e.slug} label={e.title} locale={locale} className="!size-10 border border-[var(--nd-line)]" /></div>
            </div>
            {e.images.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-4 sm:grid-rows-2">
                {pics.map((src, i) => <img key={src} src={src} alt={i === 0 ? e.title : ""} loading={i ? "lazy" : undefined} className={`w-full rounded-xl object-cover ${i === 0 ? "h-64 sm:col-span-2 sm:row-span-2 sm:h-[372px]" : "h-44"}`} />)}
                {!all && e.images.length > 5 && <button type="button" onClick={() => setAll(true)} className="nd-btn nd-btn--m !border-[var(--nd-line)] !bg-white !text-[var(--nd-ink)] sm:col-start-4 sm:justify-self-end"><Camera size={16} aria-hidden />{tr([`Voir toutes les photos (${e.images.length})`, `عرض كل الصور (${e.images.length})`, `See all photos (${e.images.length})`], locale)}</button>}
              </div>
            )}
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
              <div className="flex min-w-0 flex-col gap-6">
                {(tiles.length > 0 || e.priceLabel) && <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{e.priceLabel && <Tile value={e.priceLabel} label={tr(v.priceLabel ?? ["Prix indicatif", "السعر التقريبي", "Indicative price"], locale)} />}{tiles.slice(0, e.priceLabel ? 3 : 4).map(f => <Tile key={f.key} value={f.type === "date" ? formatDate(e.attrs[f.key], locale) : e.attrs[f.key]} label={tr(f.label, locale)} />)}</div>}
                {e.description && <Block title={tr(["À propos", "نبذة", "About"], locale)}><p className="whitespace-pre-line text-[15px] leading-7" dir="auto">{e.description}</p></Block>}
                {facts.length > 4 && <Block title={tr(["Caractéristiques", "المواصفات", "Features"], locale)}><ul className="flex flex-wrap gap-x-6 gap-y-2">{facts.slice(4).map(f => <li key={f.key} className="flex items-center gap-2 text-[14px]"><Icon name="check" /><span className="text-[var(--nd-muted)]">{tr(f.label, locale)} :</span> <bdi className="font-semibold">{e.attrs[f.key]}</bdi></li>)}</ul></Block>}
                {long.map(f => <Block key={f.key} title={tr(f.label, locale)}><p className="whitespace-pre-line text-[15px] leading-7" dir="auto">{e.attrs[f.key]}</p></Block>)}
                {links.length > 0 && <Block title={tr(["Liens", "روابط", "Links"], locale)}><ul className="flex flex-col gap-1">{links.map(f => <li key={f.key}><a href={e.attrs[f.key]} target="_blank" rel="noreferrer" className="nd-link">{tr(f.label, locale)} ↗</a></li>)}</ul></Block>}
                {where && <Block title={tr(["Localisation", "الموقع", "Location"], locale)}><a href={e.latitude && e.longitude ? `https://www.google.com/maps/search/?api=1&query=${e.latitude},${e.longitude}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.title} ${where}`)}`} target="_blank" rel="noreferrer" className="relative grid h-48 place-items-center overflow-hidden rounded-xl bg-[#dfe7ea] bg-[linear-gradient(#ffffff80_1px,transparent_1px),linear-gradient(90deg,#ffffff80_1px,transparent_1px)] bg-[size:48px_48px]"><span className="flex flex-col items-center gap-2"><span className="grid size-11 place-items-center rounded-full bg-[var(--nd-brand)]"><MapIcon size={20} className="text-white" aria-hidden /></span><span className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold"><bdi>{where}</bdi> · {tr(["Ouvrir la carte", "افتح الخريطة", "Open map"], locale)}</span></span></a></Block>}
                {e.expiresAt && <p className="text-[13px] text-[var(--nd-muted)]">{tr(["Valable jusqu'au", "صالح حتى", "Valid until"], locale)} {formatDate(e.expiresAt, locale)}</p>}
                <Reviews entryId={e.id} locale={locale} />
                <div>
                  <button type="button" className="flex items-center gap-2 text-[14px] font-semibold text-[var(--nd-danger)]" aria-expanded={reportOpen} onClick={() => setReportOpen(o => !o)}><ShieldAlert size={16} aria-hidden />{tr(["Signaler un problème", "الإبلاغ عن مشكلة", "Report a problem"], locale)}</button>
                  {reportOpen && <form className="mt-3 flex max-w-lg flex-col gap-2" onSubmit={ev => { ev.preventDefault(); const reason = String(new FormData(ev.currentTarget).get("reason")); report.mutate({ entryId: e.id, reason }); setReportOpen(false); }}><textarea name="reason" required minLength={10} aria-label={tr(["Motif", "السبب", "Reason"], locale)} className="nd-input !h-24 py-2" placeholder={tr(["Motif (10 caractères minimum)", "السبب (10 أحرف على الأقل)", "Reason (min. 10 characters)"], locale)} /><button className="nd-btn nd-btn--m self-start !bg-[var(--nd-danger)]">{tr(["Envoyer", "إرسال", "Send"], locale)}</button></form>}
                </div>
              </div>
              <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
                {isSalon && <QueueCard slug={e.slug} locale={locale} />}
                {v.request && (["salons", "barbers", "doctors"].includes(v.key) ? <BookingOrRequest entry={e as never} locale={locale} fallback={v.request} /> : <NdRequestForm config={v.request} entry={e} locale={locale} />)}
                <div className="flex gap-2">
                  {e.contactPhone && <a href={`tel:${e.contactPhone}`} className="nd-btn nd-btn--m nd-btn--outline flex-1"><Icon name="phone" />{tr(["Appeler", "اتصل", "Call"], locale)}</a>}
                  {whatsappLink(e.contactWhatsapp || e.contactPhone) && <a href={whatsappLink(e.contactWhatsapp || e.contactPhone)!} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--soft flex-1"><Icon name="whatsapp-sm" />{tr(["WhatsApp", "واتساب", "WhatsApp"], locale)}</a>}
                </div>
              </aside>
            </div>
            {(() => { const others = ((related.data?.items ?? []) as Entry[]).filter(x => x.slug !== e.slug).slice(0, 4); return others.length > 0 && <section className="mt-4 border-t border-[var(--nd-line)] pt-8"><SectionTitle title={tr(["Dans la même rubrique", "في نفس القسم", "In the same section"], locale)} href={v.route} locale={locale} /><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{others.map(x => <NdEntryCard key={x.id} entry={x} v={v} locale={locale} />)}</div></section>; })()}
          </div>
        );
      }}
    </NdShell>
  );
}
const Tile = ({ value, label }: { value: string; label: string }) => <div className="flex flex-col items-center justify-center gap-1 rounded-xl bg-[var(--nd-brand-soft)] px-3 py-4 text-center"><bdi className="text-[18px] font-extrabold text-[var(--nd-brand)]">{value}</bdi><span className="text-[12.5px] text-[var(--nd-ink-2)]">{label}</span></div>;
const Block = ({ title, children }: { title: string; children: ReactNode }) => <section className="flex flex-col gap-3"><h2 className="text-[20px] font-bold">{title}</h2>{children}</section>;

/* --------------------------------- Univers --------------------------------- */
const TILE_ICONS: [RegExp, LucideIcon][] = [[/salles/, Users], [/materiel/, Sofa], [/prestataires/, UtensilsCrossed], [/devis/, FileText], [/photographes/, Camera], [/tenues/, Shirt], [/coiffure|barber/, Scissors], [/medecins/, Stethoscope], [/pharmacies/, Pill], [/taxi|louages/, Car], [/alertes/, Bell], [/carte/, MapIcon], [/chauffeur/, User], [/buses/, Bus], [/emploi/, Briefcase]];
const iconFor = (href: string) => TILE_ICONS.find(([re]) => re.test(href))?.[1] ?? ArrowRight;

function Preview({ v, locale }: { v: Vertical; locale: Locale }) {
  const list = trpc.directory.list.useQuery({ vertical: v.key, page: 1, pageSize: 4 });
  const items = (list.data?.items ?? []) as Entry[];
  if (!list.isLoading && !items.length) return null;
  return <section className="nd-container py-8"><SectionTitle title={tr(v.title, locale)} href={v.route} more={["Tout voir", "عرض الكل", "See all"]} locale={locale} />{list.isLoading ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map(i => <Skeleton key={i} />)}</div> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{items.map(e => <NdEntryCard key={e.id} entry={e} v={v} locale={locale} />)}</div>}</section>;
}

export function NdHubPage({ route }: { route: string }) {
  const hub = HUBS[route];
  const [, navigate] = useLocation();
  const verticals = hub.links.map(l => verticalByRoute(l.href)).filter((x): x is Vertical => Boolean(x));
  return (
    <NdShell>
      {({ locale }) => (
        <>
          <div className="nd-container pt-5"><Breadcrumb items={[["/", tr(HOME, locale)], [null, tr(hub.title, locale)]]} locale={locale} /></div>
          <div className="nd-container pt-4">
            <section className="flex flex-col gap-4 rounded-2xl bg-[#123f4a] p-6 text-white sm:p-10">
              <h1 className="text-[32px] font-extrabold leading-tight sm:text-[44px]">{tr(hub.title, locale)}</h1>
              <p className="max-w-2xl text-[16px] text-white/80">{tr(hub.intro, locale)}</p>
              <form role="search" onSubmit={ev => { ev.preventDefault(); const q = String(new FormData(ev.currentTarget).get("q") ?? "").trim(); if (q) navigate(`/recherche?q=${encodeURIComponent(q)}`); }} className="flex max-w-xl items-center gap-2 rounded-xl bg-white p-1.5">
                <Icon name="search" className="ms-2" /><input name="q" type="search" aria-label={tr(["Rechercher", "بحث", "Search"], locale)} placeholder={tr(["Que cherchez-vous ?", "عن ماذا تبحث؟", "What are you looking for?"], locale)} className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-[var(--nd-ink)] outline-none" /><button className="nd-btn nd-btn--m">{tr(["Chercher", "ابحث", "Search"], locale)}</button>
              </form>
            </section>
          </div>
          <section className="nd-container py-8">
            <h2 className="mb-5 text-[24px] font-bold sm:text-[28px]">{tr(["Tout ce qu'il vous faut", "كل ما تحتاجه", "Everything you need"], locale)}</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{hub.links.map(l => { const I = iconFor(l.href); return <Link key={l.href} href={l.href} className="nd-card flex flex-col items-center gap-3 p-5 text-center transition hover:border-[var(--nd-brand)]"><span className="grid size-12 place-items-center rounded-full bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><I size={22} aria-hidden /></span><span className="text-[15px] font-semibold">{tr(l.label, locale)}</span></Link>; })}</div>
          </section>
          <div className="bg-[var(--nd-bg)]">{verticals.slice(0, 3).map(v => <Preview key={v.key} v={v} locale={locale} />)}</div>
          <div className="nd-container pb-14 pt-6"><Link href={`/pro/publier${verticals[0] ? `?vertical=${verticals[0].key}` : ""}`} className="nd-card flex items-center gap-4 p-5 hover:border-[var(--nd-brand)]"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--nd-brand-soft)]"><Icon name="plus" /></span><span><span className="block font-bold">{tr(["Vous êtes professionnel ?", "هل أنت مهني؟", "Are you a professional?"], locale)}</span><span className="text-[14px] text-[var(--nd-muted)]">{tr(["Publiez votre fiche gratuitement, elle sera vérifiée avant mise en ligne.", "انشر صفحتك مجانًا، تتم مراجعتها قبل النشر.", "List your business for free; it is reviewed before going live."], locale)}</span></span></Link></div>
        </>
      )}
    </NdShell>
  );
}
