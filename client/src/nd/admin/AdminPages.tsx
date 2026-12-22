import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { AlertTriangle, BarChart3, Bell, Check, ClipboardCheck, Clock, Eye, Flag, Info, LayoutDashboard, Megaphone, MessageSquare, Newspaper, Phone, Search, ShieldCheck, ShoppingBag, Store, Tag, Truck, Type, Users, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { ROLES, ROLE_LABELS, type Role } from "@shared/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocale } from "@/components/marketplace";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { Bars, Kpi } from "../pro/ProShell";
import { AdminShell } from "./AdminShell";
import "../nd.css";

const showError = (e: { message: string }) => { toast.error(e.message); };

const Badge = ({ tone, children }: { tone: "wait" | "ok" | "bad" | "info" | "off"; children: ReactNode }) => <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ${{ wait: "bg-[#fef6e4] text-[#a15c07]", ok: "bg-[#e7f6ec] text-[#067647]", bad: "bg-[#fef3f2] text-[var(--nd-danger)]", info: "bg-[#eaf2fe] text-[#1d4ed8]", off: "bg-[#eef0f2] text-[var(--nd-ink-2)]" }[tone]}`}>● {children}</span>;
const STATUS: Record<string, [T3, "wait" | "ok" | "bad" | "info" | "off"]> = { pending: [["En attente", "في الانتظار", "Pending"], "wait"], approved: [["Publié", "نشط", "Live"], "ok"], rejected: [["Refusé", "مرفوض", "Rejected"], "bad"], open: [["Ouvert", "مُبلَّغ عنه", "Open"], "bad"], resolved: [["Classé", "مغلق", "Closed"], "off"], expired: [["Expiré", "منتهٍ", "Expired"], "off"], unavailable: [["Retiré", "غير متاح", "Removed"], "off"] };

/* --------------------------- Tableau de bord (08.01) --------------------------- */
export function NdAdminHome() {
  const overview = trpc.admin.overview.useQuery(undefined, { refetchInterval: 60_000 });
  return (
    <AdminShell title={["Tableau de bord", "لوحة القيادة", "Dashboard"]} intro={["Vue d'ensemble de la plateforme · Ras Jebel", "نظرة عامة على المنصة · رأس الجبل", "Platform overview · Ras Jebel"]}>
      {locale => {
        const d = overview.data;
        if (!d) return <div className="h-64 animate-pulse rounded-2xl bg-[var(--nd-line)]" />;
        const k = d.kpis; const t = d.tasks;
        const hint = (text: string, warn = false) => <span className={`text-[12.5px] font-semibold ${warn ? "text-[var(--nd-promo)]" : "text-[#067647]"}`}>{text}</span>;
        const tasks: [string, LucideIcon, string, string, boolean?][] = [
          ["/admin/commercants", Check, tr([`${t.registrations} inscriptions à valider`, `${t.registrations} طلب تسجيل في انتظار المصادقة`, `${t.registrations} sign-ups to approve`], locale), t.oldest ? `${tr(["La plus ancienne :", "الأقدم:", "Oldest:"], locale)} ${t.oldest.name} · ${formatDate(t.oldest.at, locale)}` : ""],
          ["/admin/moderation", Eye, tr([`${t.moderation} contenus à modérer`, `${t.moderation} محتويات للإشراف`, `${t.moderation} items to moderate`], locale), tr([`${t.entries} fiches · ${t.properties} immobilier · ${t.reviews} avis`, `${t.entries} بطاقات · ${t.properties} عقارات · ${t.reviews} تقييمات`, `${t.entries} listings · ${t.properties} property · ${t.reviews} reviews`], locale)],
          ["/admin/signalements", Flag, tr([`${t.reports} signalements ouverts`, `${t.reports} بلاغات مفتوحة`, `${t.reports} open reports`], locale), "", t.reports > 0],
          ...(t.orders ? [["/admin/commandes", ShoppingBag, tr([`${t.orders} commandes à confirmer`, `${t.orders} طلبات شراء للتأكيد`, `${t.orders} orders to confirm`], locale), tr(["Paiement à la livraison", "الدفع عند التسليم", "Cash on delivery"], locale), true] as [string, LucideIcon, string, string, boolean]] : []),
          ["/admin/demandes", MessageSquare, tr([`${t.requests} demandes à traiter`, `${t.requests} طلبات للمعالجة`, `${t.requests} requests to handle`], locale), tr(["Propositions d'offres, devis…", "اقتراحات عروض، طلبات أسعار…", "Offer proposals, quotes…"], locale)],
          ["/admin/offres", Clock, tr([`${t.offersToday} offres se terminent aujourd'hui`, `${t.offersToday} عروض تنتهي اليوم`, `${t.offersToday} offers end today`], locale), tr(["Masquées automatiquement à minuit", "ستُخفى تلقائيًا عند منتصف الليل", "Hidden automatically at midnight"], locale)],
        ];
        return (
          <>
            <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
              <Kpi icon={Store} label={tr(["Commerces", "المهنيون النشطون", "Businesses"], locale)} value={k.businesses} hint={<span />} />
              <Kpi icon={Check} label={tr(["Inscriptions en attente", "طلبات في الانتظار", "Pending sign-ups"], locale)} value={k.registrations} hint={hint(t.oldest ? `${tr(["Depuis le", "منذ", "Since"], locale)} ${formatDate(t.oldest.at, locale)}` : "—", k.registrations > 0)} />
              <Kpi icon={Tag} label={tr(["Offres en cours", "العروض السارية", "Live offers"], locale)} value={k.offers} hint={hint(tr([`${k.offersEnding} finissent cette semaine`, `${k.offersEnding} تنتهي هذا الأسبوع`, `${k.offersEnding} end this week`], locale), k.offersEnding > 0)} />
              <Kpi icon={Users} label={tr(["Utilisateurs", "المستخدمون", "Users"], locale)} value={k.users} hint={hint(`+${k.usersNew} ${tr(["ce mois", "هذا الشهر", "this month"], locale)}`)} />
              <Kpi icon={Phone} label={tr(["Clics de contact", "نقرات الاتصال", "Contact clicks"], locale)} value={k.calls + k.whatsapp} hint={hint(`${tr(["Appel", "هاتف", "Call"], locale)} ${k.calls} · WhatsApp ${k.whatsapp}`)} />
              <Kpi icon={Flag} label={tr(["Signalements ouverts", "البلاغات المفتوحة", "Open reports"], locale)} value={k.reports} hint={hint(tr([`${k.reportsToday} nouveaux aujourd'hui`, `${k.reportsToday} جديد اليوم`, `${k.reportsToday} new today`], locale), k.reportsToday > 0)} />
            </section>
            <div className="mb-6 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
              <section className="nd-card p-5"><h2 className="mb-4 text-[19px] font-bold">{tr(["Visites et contacts · 30 derniers jours", "الزيارات ونقرات الاتصال · آخر 30 يومًا", "Visits and contacts · last 30 days"], locale)}</h2>
                <Bars locale={locale} label={tr(["Visites des pages commerces", "زيارات صفحات المحلات", "Business page visits"], locale)} series={d.series.map(s => ({ from: s.from, value: s.views + s.contacts }))} />
                <p className="mt-2 text-[12.5px] text-[var(--nd-muted)]">{tr([`Total : ${d.series.reduce((n, s) => n + s.views, 0)} visites, ${d.series.reduce((n, s) => n + s.contacts, 0)} contacts`, `المجموع: ${d.series.reduce((n, s) => n + s.views, 0)} زيارة، ${d.series.reduce((n, s) => n + s.contacts, 0)} اتصال`, `Total: ${d.series.reduce((n, s) => n + s.views, 0)} visits, ${d.series.reduce((n, s) => n + s.contacts, 0)} contacts`], locale)}</p>
              </section>
              <section className="nd-card p-5"><h2 className="mb-2 text-[19px] font-bold">{tr(["Tâches du jour", "مهام اليوم", "Today's tasks"], locale)}</h2>
                <ul className="divide-y divide-[var(--nd-line-soft)]">{tasks.map(([href, Icon, title, sub, warn]) => <li key={href}><Link href={href} className="flex items-center gap-3 py-3 hover:text-[var(--nd-brand)]"><span className={`grid size-10 shrink-0 place-items-center rounded-[10px] ${warn ? "bg-[#fff1e6] text-[var(--nd-promo)]" : "bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"}`}>{warn ? <AlertTriangle size={18} aria-hidden /> : <Icon size={18} aria-hidden />}</span><span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span>{sub && <span className="block truncate text-[12.5px] text-[var(--nd-muted)]"><bdi>{sub}</bdi></span>}</span><span aria-hidden className="rtl:rotate-180">→</span></Link></li>)}</ul>
              </section>
            </div>
            <section className="nd-card overflow-hidden"><h2 className="p-5 text-[19px] font-bold">{tr(["Activité récente", "آخر النشاطات", "Recent activity"], locale)}</h2>
              <div className="overflow-x-auto"><table className="w-full text-[14px]"><thead className="bg-[var(--nd-bg)] text-[var(--nd-muted)]"><tr>{[["Activité", "النشاط", "Activity"], ["Élément", "الكيان", "Item"], ["Date", "التاريخ", "Date"], ["État", "الحالة", "Status"]].map(h => <th key={h[0]} scope="col" className="p-3 text-start font-semibold">{tr(h as T3, locale)}</th>)}</tr></thead>
                <tbody>{d.activity.length ? d.activity.map((a, i) => { const st = STATUS[a.status] ?? [[a.status, a.status, a.status] as T3, "off" as const]; return <tr key={i} className="border-t border-[var(--nd-line-soft)]"><td className="p-3">{tr(({ registration: ["Nouvelle inscription", "طلب تسجيل جديد", "New sign-up"], entry: ["Fiche publiée ou proposée", "بطاقة منشورة أو مقترحة", "Listing submitted"], report: ["Signalement", "بلاغ", "Report"] } as Record<string, T3>)[a.kind], locale)}</td><td className="p-3 font-semibold"><bdi>{a.name}</bdi></td><td className="p-3 text-[var(--nd-muted)]">{formatDate(a.at, locale)}</td><td className="p-3"><Badge tone={st[1]}>{tr(st[0], locale)}</Badge></td></tr>; }) : <tr><td colSpan={4} className="p-5 text-center text-[var(--nd-muted)]">{tr(["Aucune activité récente.", "لا يوجد نشاط حديث.", "No recent activity."], locale)}</td></tr>}</tbody>
              </table></div>
            </section>
          </>
        );
      }}
    </AdminShell>
  );
}

/* ------------------------------ Modération (08.11) ------------------------------ */
const askReason = (locale: Locale) => prompt(tr(["Motif du refus (envoyé à l'auteur) :", "سبب الرفض (يُرسل إلى صاحب الإعلان):", "Reason for refusal (sent to the author):"], locale))?.trim();
export function NdAdminModeration() {
  const utils = trpc.useUtils();
  const entries = trpc.directory.adminList.useQuery({ status: "pending" });
  const reviews = trpc.reviews.pending.useQuery();
  const properties = trpc.immobilier.pending.useQuery();
  const done = () => { void utils.directory.adminList.invalidate(); void utils.reviews.pending.invalidate(); void utils.immobilier.pending.invalidate(); void utils.immobilier.listings.invalidate(); void utils.admin.overview.invalidate(); };
  const moderate = trpc.directory.moderate.useMutation({ onSuccess: done, onError: showError });
  const moderateReview = trpc.reviews.moderate.useMutation({ onSuccess: done, onError: showError });
  // onSettled : si un autre modérateur a déjà traité l'annonce, la liste se met à jour aussi.
  const moderateProperty = trpc.immobilier.moderate.useMutation({ onSettled: done, onError: showError });
  const [tab, setTab] = useState<"all" | "entries" | "properties" | "reviews">("all");
  return (
    <AdminShell title={["Modération", "الإشراف", "Moderation"]} intro={["Chaque fiche, annonce immobilière et avis passe ici avant publication.", "كل بطاقة وإعلان عقاري وتقييم يمرّ من هنا قبل النشر.", "Every listing, property ad and review goes through here before publication."]} action={l => <Link href="/admin/revue" className="nd-btn nd-btn--m"><Eye size={17} aria-hidden />{tr(["Revoir un par un", "مراجعة واحدًا واحدًا", "Review one by one"], l)}</Link>}>
      {locale => {
        const e = (entries.data?.items ?? []) as { id: number; title: string; vertical: string; summary: string | null; description: string | null; contactPhone: string | null; createdAt: string | Date; images: string[] }[];
        const r = (reviews.data?.items ?? []) as { review: { id: number; rating: number; comment: string | null; authorName: string | null; createdAt: string | Date }; entryTitle: string | null }[];
        const p = properties.data?.items ?? [];
        const refuse = (id: number) => { const reason = askReason(locale); if (reason) moderate.mutate({ id, action: "rejected", reason }); };
        const tabs: ["all" | "entries" | "properties" | "reviews", T3, number][] = [["all", ["Tout", "الكل", "All"], e.length + p.length + r.length], ["entries", ["Fiches et annonces", "البطاقات والإعلانات", "Listings"], e.length], ["properties", ["Immobilier", "العقارات", "Property"], p.length], ["reviews", ["Avis", "التقييمات", "Reviews"], r.length]];
        const actions = (ok: () => void, no: () => void, pending: boolean) => <div className="flex gap-2"><button type="button" className="nd-btn nd-btn--m !h-9" disabled={pending} onClick={ok}><Check size={16} aria-hidden />{tr(["Accepter", "قبول", "Approve"], locale)}</button><button type="button" className="nd-btn nd-btn--m nd-btn--outline !h-9 !border-[var(--nd-danger)] !text-[var(--nd-danger)]" disabled={pending} onClick={no}><X size={16} aria-hidden />{tr(["Refuser", "رفض", "Reject"], locale)}</button></div>;
        return (
          <>
            <div role="tablist" className="mb-5 flex gap-6 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">{tabs.map(([key, label, n]) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 text-[15px] font-semibold ${tab === key ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)]"}`}>{tr(label, locale)}<span className={`rounded-full px-2 text-[12px] font-bold ${tab === key ? "bg-[var(--nd-brand)] text-white" : "bg-[var(--nd-line)]"}`}>{n}</span></button>)}</div>
            <div className="flex flex-col gap-4">
              {(tab === "all" || tab === "properties") && p.map(x => <article key={`p${x.id}`} className="nd-card flex flex-col gap-3 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-[12px] font-bold text-[var(--nd-promo)]">{tr(["Immobilier", "عقارات", "Property"], locale)} · {x.transactionType === "rent" ? tr(["À louer", "للكراء", "For rent"], locale) : tr(["À vendre", "للبيع", "For sale"], locale)} · {x.propertyType}</p><h2 className="text-[17px] font-bold" dir="auto">{x.title}</h2><p className="text-[15px] font-bold text-[var(--nd-brand)]"><bdi>{x.price ? `${Number(x.price).toLocaleString("fr-FR")} DT` : tr(["Prix sur demande", "السعر عند الطلب", "Price on request"], locale)}</bdi></p><p className="text-[12.5px] text-[var(--nd-muted)]"><bdi>{x.contactName}</bdi> ({x.sellerType === "agency" ? tr(["agence", "وكالة", "agency"], locale) : tr(["particulier", "مالك", "owner"], locale)}) · <span dir="ltr">{x.contactPhone}</span> · {formatDate(x.createdAt, locale)}</p></div>{actions(() => moderateProperty.mutate({ id: x.id, action: "approved" }), () => { const reason = askReason(locale); if (reason) moderateProperty.mutate({ id: x.id, action: "rejected", reason }); }, moderateProperty.isPending)}</div>{x.description && <p className="whitespace-pre-line rounded-[10px] bg-[var(--nd-bg)] p-3 text-[14px]" dir="auto">{x.description}</p>}<p className="text-[13px] text-[var(--nd-ink-2)]">{[x.surfaceArea && `${Number(x.surfaceArea)} m²`, x.landArea && `${tr(["terrain", "أرض", "land"], locale)} ${Number(x.landArea)} m²`, x.bedrooms !== null && `${tr(["chambres", "غرف النوم", "bedrooms"], locale)} ${x.bedrooms}`, x.bathrooms !== null && `${tr(["salles de bain", "الحمامات", "bathrooms"], locale)} ${x.bathrooms}`].filter(Boolean).join(" · ")}</p><p className="text-[13px] text-[var(--nd-muted)]"><bdi>{[x.neighborhood, x.city].filter(Boolean).join(", ")}</bdi> · {tr(["adresse exacte (non publiée)", "العنوان الدقيق (لا يُنشر)", "exact address (not published)"], locale)} : <bdi>{x.address}</bdi></p>{x.images.length > 0 && <div className="flex gap-2 overflow-x-auto">{x.images.map((src, i) => <a key={src} href={src} target="_blank" rel="noreferrer" aria-label={`Photo ${i + 1}`} className="shrink-0"><img src={src} alt="" loading="lazy" className="h-24 w-32 rounded-lg object-cover" /></a>)}</div>}</article>)}
              {(tab === "all" || tab === "entries") && e.map(x => <article key={`e${x.id}`} className="nd-card flex flex-col gap-3 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[12px] font-bold uppercase text-[var(--nd-promo)]">{x.vertical}</p><h2 className="text-[17px] font-bold" dir="auto">{x.title}</h2><p className="text-[12.5px] text-[var(--nd-muted)]">{x.contactPhone} · {formatDate(x.createdAt, locale)}</p></div>{actions(() => moderate.mutate({ id: x.id, action: "approved" }), () => refuse(x.id), moderate.isPending)}</div>{(x.summary || x.description) && <p className="rounded-[10px] bg-[var(--nd-bg)] p-3 text-[14px]" dir="auto">{x.summary ?? x.description}</p>}{x.images.length > 0 && <div className="flex gap-2 overflow-x-auto">{x.images.slice(0, 5).map(src => <img key={src} src={src} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />)}</div>}</article>)}
              {(tab === "all" || tab === "reviews") && r.map(x => <article key={`r${x.review.id}`} className="nd-card flex flex-wrap items-start justify-between gap-3 p-5"><div className="min-w-0"><h2 className="font-bold"><bdi>{x.entryTitle ?? "—"}</bdi> · <span className="text-[var(--nd-promo)]" aria-label={`${x.review.rating}/5`}>{"★".repeat(x.review.rating)}{"☆".repeat(5 - x.review.rating)}</span></h2><p className="text-[12.5px] text-[var(--nd-muted)]">{x.review.authorName} · {formatDate(x.review.createdAt, locale)}</p>{x.review.comment && <p className="mt-2 text-[14px]" dir="auto">{x.review.comment}</p>}</div>{actions(() => moderateReview.mutate({ id: x.review.id, action: "approved" }), () => moderateReview.mutate({ id: x.review.id, action: "rejected" }), moderateReview.isPending)}</article>)}
              {entries.data && reviews.data && properties.data && !tabs.find(([k]) => k === tab)![2] && <p className="nd-card p-8 text-center text-[var(--nd-muted)]">{tr(["Rien à modérer. Bravo !", "لا شيء للإشراف. أحسنت!", "Nothing to moderate. Well done!"], locale)}</p>}
            </div>
          </>
        );
      }}
    </AdminShell>
  );
}

/* -------------------- Signalements (08.10), demandes et chauffeurs -------------------- */
export function NdAdminReports() {
  const utils = trpc.useUtils();
  const reports = trpc.directory.reports.useQuery();
  const property = trpc.immobilier.reports.useQuery();
  const done = () => { void utils.directory.reports.invalidate(); void utils.immobilier.invalidate(); void utils.admin.overview.invalidate(); };
  const resolve = trpc.directory.resolveReport.useMutation({ onSuccess: done, onError: showError });
  const resolveProperty = trpc.immobilier.resolveReport.useMutation({ onSuccess: done, onError: showError });
  const withdraw = trpc.immobilier.withdraw.useMutation({ onSuccess: done, onError: showError });
  const moderate = trpc.directory.moderate.useMutation({ onSuccess: done, onError: showError });
  return (
    <AdminShell title={["Signalements", "البلاغات", "Reports"]} intro={["Problèmes signalés par les visiteurs sur des fiches ou des annonces immobilières.", "مشاكل أبلغ عنها الزوّار في البطاقات أو الإعلانات العقارية.", "Problems reported by visitors on listings or property ads."]}>
      {locale => {
        const items = [
          ...(property.data?.items ?? []).map(x => ({ key: `p${x.report.id}`, kind: tr(["Immobilier", "عقارات", "Property"], locale), at: x.report.createdAt, reason: x.report.reason, title: x.title, email: x.report.reporterEmail, ref: x.report.listingId, href: x.title && ["approved", "sold", "rented"].includes(x.status ?? "") ? `/immobilier/${x.report.listingId}` : null, close: () => resolveProperty.mutate({ id: x.report.id }), remove: () => withdraw.mutate({ id: x.report.listingId }) })),
          ...(reports.data?.items ?? []).map((x: any) => ({ key: `e${x.report.id}`, kind: tr(["Fiche", "بطاقة", "Listing"], locale), at: x.report.createdAt, reason: x.report.reason, title: x.title, email: null, ref: x.report.entryId, href: x.slug ? `/annonces/${x.slug}` : null, close: () => resolve.mutate({ id: x.report.id }), remove: () => moderate.mutate({ id: x.report.entryId, action: "unavailable" }) })),
        ].sort((a, b) => +new Date(b.at) - +new Date(a.at));
        const busy = resolve.isPending || resolveProperty.isPending || moderate.isPending || withdraw.isPending;
        if (reports.isError || property.isError) return <p role="alert" className="nd-card p-8 text-center text-[var(--nd-danger)]">{tr(["Les signalements n'ont pas pu être chargés.", "تعذّر تحميل البلاغات.", "Reports could not be loaded."], locale)}</p>;
        return <List loading={reports.isLoading || property.isLoading} empty={tr(["Aucun signalement ouvert.", "لا توجد بلاغات مفتوحة.", "No open reports."], locale)}>{items.map(x => <article key={x.key} className="nd-card flex flex-wrap items-start justify-between gap-3 p-5"><div className="min-w-0"><p className="text-[12px] font-bold text-[var(--nd-promo)]">{x.kind}</p><h2 className="font-bold">{x.href ? <Link href={x.href} className="hover:underline"><bdi>{x.title}</bdi></Link> : <bdi>{x.title ?? `#${x.ref}`}</bdi>}</h2><p className="mt-1 text-[14px]" dir="auto">{x.reason}</p><p className="text-[12.5px] text-[var(--nd-muted)]">{formatDate(x.at, locale)}{x.email && <> · <bdi>{x.email}</bdi></>}</p></div><div className="flex gap-2">{x.href && <button type="button" disabled={busy} className="nd-btn nd-btn--m nd-btn--outline !h-9 !border-[var(--nd-danger)] !text-[var(--nd-danger)]" onClick={() => { if (confirm(tr(["Retirer cette annonce du site ?", "سحب هذا الإعلان من الموقع؟", "Take this listing off the site?"], locale))) x.remove(); }}>{tr(["Retirer du site", "سحب من الموقع", "Take down"], locale)}</button>}<button type="button" disabled={busy} className="nd-btn nd-btn--m !h-9" onClick={x.close}>{tr(["Classer", "إغلاق", "Close"], locale)}</button></div></article>)}</List>;
      }}
    </AdminShell>
  );
}

export function NdAdminRequests() {
  const utils = trpc.useUtils();
  const list = trpc.requests.adminList.useQuery();
  const setStatus = trpc.requests.setStatus.useMutation({ onSuccess: () => { void utils.requests.adminList.invalidate(); void utils.admin.overview.invalidate(); }, onError: showError });
  return (
    <AdminShell title={["Demandes", "الطلبات", "Requests"]} intro={["Propositions d'offres des pros, devis et demandes adressées à la plateforme.", "اقتراحات العروض وطلبات الأسعار الموجّهة إلى المنصة.", "Offer proposals, quotes and requests sent to the platform."]}>
      {locale => <List loading={list.isLoading} empty={tr(["Aucune demande.", "لا توجد طلبات.", "No requests."], locale)}>{(list.data?.items ?? []).map((r: any) => <article key={r.id} className="nd-card p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[12px] font-bold uppercase text-[var(--nd-promo)]">{r.kind === "offer_publication" ? tr(["Offre à publier", "عرض للنشر", "Offer to publish"], locale) : r.kind === "account_deletion" ? tr(["Suppression de compte", "حذف حساب", "Account deletion"], locale) : r.kind}</p><h2 className="font-bold"><bdi>{r.name}</bdi> · <a href={`tel:${r.phone}`} className="nd-link" dir="ltr">{r.phone}</a></h2></div><Badge tone={r.status === "pending" ? "wait" : r.status === "closed" ? "off" : "ok"}>{r.status}</Badge></div>{r.message && <p className="mt-2 whitespace-pre-line text-[14px]" dir="auto">{r.message}</p>}<p className="mt-1 text-[12px] text-[var(--nd-placeholder)]" dir="ltr">{r.reference} · {formatDate(r.createdAt, locale)}</p><div className="mt-3 flex flex-wrap gap-2">{(["contacted", "confirmed", "closed"] as const).filter(s => s !== r.status).map(s => <button key={s} type="button" className="nd-btn nd-btn--m nd-btn--outline !h-9" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: r.id, status: s })}>{tr(({ contacted: ["Contacté", "تم الاتصال", "Contacted"], confirmed: ["Confirmé", "مؤكد", "Confirmed"], closed: ["Clôturé", "مغلق", "Closed"] } as Record<string, T3>)[s], locale)}</button>)}</div></article>)}</List>}
    </AdminShell>
  );
}

export function NdAdminDrivers() {
  const utils = trpc.useUtils();
  const drivers = trpc.transport.adminDrivers.useQuery();
  const setDriver = trpc.transport.setDriverStatus.useMutation({ onSuccess: () => utils.transport.adminDrivers.invalidate(), onError: showError });
  return (
    <AdminShell title={["Chauffeurs", "السائقون", "Drivers"]} intro={["Taxis et louages inscrits sur la plateforme.", "سيارات الأجرة واللواجات المسجّلة.", "Taxis and louages registered on the platform."]}>
      {locale => <List loading={drivers.isLoading} empty={tr(["Aucun chauffeur inscrit.", "لا يوجد سائقون.", "No drivers yet."], locale)}>{(drivers.data?.items ?? []).map((d: any) => <article key={d.id} className="nd-card flex flex-wrap items-center justify-between gap-3 p-5 text-[14px]"><span><strong><bdi>{d.name}</bdi></strong> · {d.kind} · <span dir="ltr">{d.phone}</span> · {d.plate ?? "—"}{d.line ? ` · ${d.line}` : ""}</span><span className="flex items-center gap-2"><Badge tone={d.status === "approved" ? "ok" : d.status === "suspended" ? "bad" : "wait"}>{d.status}</Badge>{d.status !== "approved" && <button type="button" className="nd-btn nd-btn--m !h-9" onClick={() => setDriver.mutate({ id: d.id, status: "approved" })}>{tr(["Valider", "قبول", "Approve"], locale)}</button>}{d.status !== "suspended" && <button type="button" className="nd-btn nd-btn--m nd-btn--outline !h-9" onClick={() => setDriver.mutate({ id: d.id, status: "suspended" })}>{tr(["Suspendre", "إيقاف", "Suspend"], locale)}</button>}</span></article>)}</List>}
    </AdminShell>
  );
}

function List({ loading, empty, children }: { loading: boolean; empty: string; children: ReactNode[] }) {
  if (loading) return <div className="h-40 animate-pulse rounded-2xl bg-[var(--nd-line)]" />;
  return children.length ? <div className="flex flex-col gap-3">{children}</div> : <p className="nd-card p-8 text-center text-[var(--nd-muted)]">{empty}</p>;
}

/* ------------------------------ Utilisateurs (08.04) ------------------------------ */
export function NdAdminUsers() {
  const auth = useAuth();
  const [q, setQ] = useState(""); const [role, setRole] = useState<Role | "">(""); const [page, setPage] = useState(1);
  const utils = trpc.useUtils();
  const list = trpc.users.list.useQuery({ q: q.trim() || undefined, role: role || undefined, page, pageSize: 20 }, { enabled: auth.user?.role === "admin" });
  const setRoleMutation = trpc.users.setRole.useMutation({ onSuccess: r => { toast.success(r.changed ? `${ROLE_LABELS[r.role]}` : "—"); void utils.users.list.invalidate(); }, onError: showError });
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / 20));
  return (
    <AdminShell title={["Utilisateurs et rôles", "المستخدمون", "Users and roles"]} intro={["Le super administrateur attribue les rôles. On ne peut pas changer son propre rôle, ni retirer le dernier super administrateur.", "المدير العام يحدّد الأدوار. لا يمكن تغيير دورك ولا سحب آخر مدير عام.", "The super admin assigns roles. You cannot change your own role or remove the last super admin."]}>
      {locale => auth.user?.role !== "admin" ? <p className="nd-card p-8 text-center">{tr(["Réservé au super administrateur.", "مخصّص للمدير العام.", "Super admin only."], locale)}</p> : (
        <>
          <div className="mb-4 flex flex-wrap gap-3"><label className="flex min-w-60 flex-1 items-center gap-2 rounded-[10px] border-[1.5px] border-[var(--nd-field)] bg-white px-3"><Search size={16} aria-hidden /><input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder={tr(["Nom ou e-mail", "الاسم أو البريد", "Name or email"], locale)} aria-label={tr(["Rechercher", "بحث", "Search"], locale)} className="h-11 min-w-0 flex-1 bg-transparent outline-none" /></label><select value={role} onChange={e => { setRole(e.target.value as Role | ""); setPage(1); }} aria-label={tr(["Filtrer par rôle", "تصفية حسب الدور", "Filter by role"], locale)} className="nd-input !w-auto"><option value="">{tr(["Tous les rôles", "كل الأدوار", "All roles"], locale)}</option>{ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></div>
          <section className="nd-card overflow-x-auto"><table className="w-full text-[14px]"><thead className="bg-[var(--nd-bg)] text-[var(--nd-muted)]"><tr>{[["Nom", "الاسم", "Name"], ["E-mail", "البريد", "Email"], ["Dernière connexion", "آخر دخول", "Last sign-in"], ["Rôle", "الدور", "Role"]].map(h => <th key={h[0]} scope="col" className="p-3 text-start font-semibold">{tr(h as T3, locale)}</th>)}</tr></thead>
            <tbody>{(list.data?.items ?? []).map((u: any) => <tr key={u.id} className="border-t border-[var(--nd-line-soft)]"><td className="p-3 font-semibold"><bdi>{u.name || "—"}</bdi></td><td className="p-3" dir="ltr">{u.email ?? "—"}</td><td className="p-3 text-[var(--nd-muted)]">{formatDate(u.lastSignedIn, locale)}</td><td className="p-3"><select value={u.role} disabled={u.id === auth.user?.id || setRoleMutation.isPending} aria-label={tr([`Rôle de ${u.name ?? u.email}`, `دور ${u.name ?? u.email}`, `Role of ${u.name ?? u.email}`], locale)} className="nd-input !h-9 !w-auto" onChange={e => { const next = e.target.value as Role; if (confirm(`${ROLE_LABELS[next]} → ${u.name || u.email} ?`)) setRoleMutation.mutate({ userId: u.id, role: next }); else e.target.value = u.role; }}>{ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>{u.id === auth.user?.id && <span className="ms-2 text-[12px] text-[var(--nd-muted)]">({tr(["vous", "أنت", "you"], locale)})</span>}</td></tr>)}</tbody></table>
            {list.data && !list.data.items.length && <p className="p-6 text-center text-[var(--nd-muted)]">{tr(["Aucun compte trouvé.", "لا يوجد حساب.", "No account found."], locale)}</p>}
          </section>
          {pages > 1 && <div className="mt-4 flex items-center justify-center gap-3"><button type="button" className="nd-btn nd-btn--m nd-btn--outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button><span className="font-bold">{page} / {pages}</span><button type="button" className="nd-btn nd-btn--m nd-btn--outline" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>›</button></div>}
        </>
      )}
    </AdminShell>
  );
}
