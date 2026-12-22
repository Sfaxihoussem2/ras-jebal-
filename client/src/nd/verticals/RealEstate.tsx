import { FormEvent, ReactNode, useEffect, useState } from "react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { Building2, Camera, Check, ImagePlus, Info, MapPin, ShieldAlert, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { useSiteSettings } from "@/lib/siteSettings";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { Icon, NdShell } from "../Layout";
import { Breadcrumb, EmptyState, FavoriteButton, InfoRow, PageHead, Pagination, SectionTitle, Skeleton, SortSelect, ViewToggle, whatsappLink, type View } from "../listing";

/* Immobilier (maquettes 05.08) : liste, fiche, publication en 4 étapes. */

const HOME: T3 = ["Accueil", "الرئيسية", "Home"];
const ESTATE: T3 = ["Immobilier", "العقارات", "Real estate"];
const TYPES = ["Appartement", "Maison", "Villa", "Terrain", "Studio", "Local commercial", "Bureau"] as const;
type PType = (typeof TYPES)[number];
const TYPE_LABEL: Record<PType, T3> = { Appartement: ["Appartement", "شقة", "Apartment"], Maison: ["Maison", "منزل", "House"], Villa: ["Villa", "فيلا", "Villa"], Terrain: ["Terrain", "أرض", "Land"], Studio: ["Studio", "ستوديو", "Studio"], "Local commercial": ["Local commercial", "محل تجاري", "Shop"], Bureau: ["Bureau", "مكتب", "Office"] };
const typeLabel = (t: string | null, locale: Locale) => (t ? (TYPE_LABEL[t as PType] ? tr(TYPE_LABEL[t as PType], locale) : t) : "");
const SALE: T3 = ["À vendre", "للبيع", "For sale"]; const RENT: T3 = ["À louer", "للكراء", "For rent"];

type Property = { id: number; title: string; description?: string; status: string; transactionType: "sale" | "rent" | null; propertyType: string | null; price: string | null; city: string | null; neighborhood: string | null; surfaceArea: string | null; landArea: string | null; bedrooms: number | null; bathrooms: number | null; sellerType: string | null; contactName: string | null; contactPhone: string | null; contactWhatsapp: string | null; mainImageUrl: string | null; images: string[]; createdAt: string | Date };

const priceOf = (p: Pick<Property, "price" | "transactionType">, locale: Locale) => {
  if (!p.price) return tr(["Prix sur demande", "السعر عند الطلب", "Price on request"], locale);
  const n = Number(p.price).toLocaleString("fr-FR", { maximumFractionDigits: 3 });
  return `${n} ${locale === "ar" ? "د.ت" : "DT"}${p.transactionType === "rent" ? tr([" / mois", " / شهر", " / month"], locale) : ""}`;
};
const m2 = (v: string, locale: Locale) => `${Number(v).toLocaleString("fr-FR")} ${locale === "ar" ? "م²" : "m²"}`;
const rooms = (n: number, locale: Locale) => tr([`${n} chambre${n > 1 ? "s" : ""}`, n === 1 ? "غرفة نوم" : `${n} غرف نوم`, `${n} bedroom${n > 1 ? "s" : ""}`], locale);
const pill = (on: boolean) => `h-9 shrink-0 rounded-full border px-4 text-[14px] font-semibold ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white hover:border-[var(--nd-brand)]"}`;

function DealBadge({ p, locale }: { p: Property; locale: Locale }) {
  const closed = p.status === "sold" || p.status === "rented";
  const label: T3 = p.status === "sold" ? ["Vendu", "بيع", "Sold"] : p.status === "rented" ? ["Loué", "مكترى", "Rented"] : p.transactionType === "rent" ? RENT : SALE;
  return <span className={`rounded-md px-2.5 py-0.5 text-[13px] font-bold text-white ${closed ? "bg-[var(--nd-muted)]" : p.transactionType === "rent" ? "bg-[var(--nd-brand)]" : "bg-[#123f4a]"}`}>{tr(label, locale)}</span>;
}

function PropertyCard({ p, view = "grid", locale }: { p: Property; view?: View; locale: Locale }) {
  const [broken, setBroken] = useState(0); const href = `/immobilier/${p.id}`; const image = Array.from(new Set([p.mainImageUrl, ...p.images])).filter(Boolean)[broken]; const wa = whatsappLink(p.contactWhatsapp || p.contactPhone);
  const facts = [typeLabel(p.propertyType, locale), p.surfaceArea && m2(p.surfaceArea, locale), !p.surfaceArea && p.landArea && m2(p.landArea, locale), p.bedrooms ? rooms(p.bedrooms, locale) : null].filter(Boolean).join(" · ");
  return (
    <article className={`nd-card flex overflow-hidden !rounded-xl ${view === "list" ? "flex-col sm:flex-row" : "flex-col"}`}>
      <div className={`relative grid h-[180px] place-items-center overflow-hidden bg-[var(--nd-field)] ${view === "list" ? "sm:h-auto sm:min-h-[180px] sm:w-60 sm:shrink-0" : ""}`}>
        {image ? <img key={image} src={image} alt="" loading="lazy" onError={() => setBroken(n => n + 1)} className="absolute inset-0 size-full object-cover" /> : <Icon name="image" />}
        <span className="absolute start-2.5 top-2.5"><DealBadge p={p} locale={locale} /></span>
        <span className="absolute end-2.5 top-2.5"><FavoriteButton type="property" slug={String(p.id)} label={p.title} locale={locale} /></span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-3.5 pb-3.5 pt-3">
        <p className="text-[19px] font-extrabold text-[var(--nd-brand)]"><bdi>{priceOf(p, locale)}</bdi></p>
        <h3 className="text-[16px] font-bold leading-snug"><Link href={href} className="hover:text-[var(--nd-brand)]"><bdi>{p.title}</bdi></Link></h3>
        <p className="text-[13px] text-[var(--nd-muted)]">{facts}</p>
        {(p.neighborhood || p.city) && <p className="flex items-center gap-1.5 text-[13px] text-[var(--nd-muted)]"><Icon name="pin" /><bdi className="truncate">{[p.neighborhood, p.city].filter(Boolean).join(" · ")}</bdi></p>}
        <div className="mt-auto flex gap-2 pt-1.5">
          {p.contactPhone ? <a href={`tel:${p.contactPhone}`} className="nd-btn nd-btn--m nd-btn--outline !h-8 flex-1 !px-3 !text-[13px]"><Icon name="phone" />{tr(["Appeler", "اتصل", "Call"], locale)}</a> : <Link href={href} className="nd-btn nd-btn--m !h-8 flex-1 !px-3 !text-[13px]">{tr(["Voir l'annonce", "عرض الإعلان", "View listing"], locale)}</Link>}
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="nd-btn nd-btn--soft nd-btn--m !h-8 flex-1 !px-3 !text-[13px]"><Icon name="whatsapp-sm" />{tr(["WhatsApp", "واتساب", "WhatsApp"], locale)}</a>}
        </div>
      </div>
    </article>
  );
}

/* ---------------------------------- Liste ---------------------------------- */
type Sort = "newest" | "priceAsc" | "priceDesc" | "surfaceDesc";
const SORTS: [Sort, T3][] = [["newest", ["Plus récentes", "الأحدث", "Newest"]], ["priceAsc", ["Prix croissant", "السعر تصاعديًا", "Price: low to high"]], ["priceDesc", ["Prix décroissant", "السعر تنازليًا", "Price: high to low"]], ["surfaceDesc", ["Plus grande surface", "الأكبر مساحة", "Largest first"]]];
const positive = (v: string | null) => { const n = Number(v); return v && Number.isFinite(n) && n >= 0 ? n : undefined; };

export function NdProperties() {
  const search = useSearch(); const [path, navigate] = useLocation(); const params = new URLSearchParams(search);
  const get = (k: string) => params.get(k) ?? "";
  const deal = get("transactionType") === "sale" || get("transactionType") === "rent" ? (get("transactionType") as "sale" | "rent") : undefined;
  const seller = get("sellerType") === "individual" || get("sellerType") === "agency" ? (get("sellerType") as "individual" | "agency") : undefined;
  const sort = SORTS.find(([s]) => s === get("tri"))?.[0] ?? "newest";
  const page = Math.max(1, Math.floor(Number(get("page"))) || 1);
  const [view, setView] = useState<View>("grid");
  const go = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(search);
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k);
    if (!("page" in changes)) next.delete("page");
    navigate(`${path}${next.toString() ? `?${next}` : ""}`);
  };
  const bedrooms = positive(params.get("chambres"));
  const result = trpc.immobilier.listings.useQuery({ q: get("q") || undefined, transactionType: deal, propertyType: get("propertyType") || undefined, sellerType: seller, maxPrice: positive(params.get("budget")), minSurface: positive(params.get("surface")), bedrooms: bedrooms === undefined ? undefined : Math.min(50, Math.floor(bedrooms)), sort, page, pageSize: 12 });
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);
  const items = (result.data?.items ?? []) as unknown as Property[]; const total = result.data?.total ?? 0;
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); go(Object.fromEntries(["q", "propertyType", "budget", "surface", "chambres"].map(k => [k, String(f.get(k) ?? "").trim() || undefined]))); };
  const filtered = ["q", "transactionType", "propertyType", "sellerType", "budget", "surface", "chambres"].some(k => get(k));
  return (
    <NdShell>
      {({ locale }) => {
        const number = (name: string, label: T3, hint: string) => <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(label, locale)}</span><input name={name} type="number" min={0} inputMode="numeric" defaultValue={get(name)} placeholder={hint} className="nd-input !h-11" /></label>;
        return (
          <>
            <PageHead crumbs={[["/", tr(HOME, locale)], [null, tr(ESTATE, locale)]]} title={tr(["Immobilier à Ras Jebel", "عقارات في رأس الجبل", "Property in Ras Jebel"], locale)} count={result.data?.available ? total : undefined} locale={locale}>
              <form key={search} role="search" onSubmit={submit} className="grid items-end gap-3 rounded-xl bg-[var(--nd-line-soft)] p-4 sm:grid-cols-2 lg:grid-cols-[auto_1.3fr_1fr_1fr_1fr_1fr_auto]">
                <div role="group" aria-label={tr(["Transaction", "نوع العملية", "Deal"], locale)} className="flex h-11 items-center gap-1.5 sm:col-span-2 lg:col-span-1">{([["sale", SALE], ["rent", RENT]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={deal === k} onClick={() => go({ transactionType: deal === k ? undefined : k })} className={pill(deal === k)}>{tr(l, locale)}</button>)}</div>
                <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Quartier ou mot-clé", "الحي أو كلمة", "Area or keyword"], locale)}</span><input name="q" type="search" defaultValue={get("q")} className="nd-input !h-11" /></label>
                <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Type de bien", "نوع العقار", "Property type"], locale)}</span><select name="propertyType" defaultValue={get("propertyType")} className="nd-input !h-11"><option value="">{tr(["Tous", "الكل", "All"], locale)}</option>{TYPES.map(t => <option key={t} value={t}>{typeLabel(t, locale)}</option>)}</select></label>
                {number("budget", ["Budget max (DT)", "الميزانية القصوى (د.ت)", "Max budget (DT)"], "300000")}
                {number("surface", ["Surface min (m²)", "المساحة من (م²)", "Min area (m²)"], "80")}
                {number("chambres", ["Chambres min", "غرف النوم من", "Min bedrooms"], "2")}
                <button className="nd-btn nd-btn--m !h-11">{tr(["Chercher", "بحث", "Search"], locale)}</button>
              </form>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" aria-pressed={seller === "individual"} onClick={() => go({ sellerType: seller === "individual" ? undefined : "individual" })} className={pill(seller === "individual")}>{tr(["Direct propriétaire", "من المالك مباشرة", "Direct from owner"], locale)}</button>
                <button type="button" aria-pressed={seller === "agency"} onClick={() => go({ sellerType: seller === "agency" ? undefined : "agency" })} className={pill(seller === "agency")}>{tr(["Agences", "وكالات", "Agencies"], locale)}</button>
                {filtered && <button type="button" onClick={() => navigate(path)} className="nd-link text-[14px]">{tr(["Tout effacer", "مسح الكل", "Clear all"], locale)}</button>}
                <span className="ms-auto flex flex-wrap gap-2"><SortSelect value={sort} options={SORTS} onChange={s => go({ tri: s === "newest" ? undefined : s })} locale={locale} /><ViewToggle value={view} onChange={setView} locale={locale} /></span>
              </div>
            </PageHead>
            <div className="nd-container pb-14">
              {result.isLoading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{[1, 2, 3, 4].map(i => <Skeleton key={i} />)}</div>
                : result.isError || result.data?.available === false ? <EmptyState text={tr(["Les annonces sont momentanément indisponibles.", "الإعلانات غير متاحة مؤقتًا.", "Listings are temporarily unavailable."], locale)} locale={locale} />
                : items.length ? <div className={view === "grid" ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "flex flex-col gap-4"}>{items.map(p => <PropertyCard key={p.id} p={p} view={view} locale={locale} />)}</div>
                : <EmptyState text={filtered ? tr(["Aucune annonce ne correspond à votre recherche.", "لا يوجد إعلان يطابق بحثك.", "No listing matches your search."], locale) : tr(["Aucune annonce publiée pour le moment.", "لا توجد إعلانات منشورة حاليًا.", "No listings published yet."], locale)} locale={locale} />}
              <Pagination page={page} pages={Math.max(1, Math.ceil(total / 12))} onPage={p => go({ page: p > 1 ? String(p) : undefined })} locale={locale} />
              <aside className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[var(--nd-brand-soft)] p-5"><p className="font-semibold">{tr(["Un bien à vendre ou à louer ? Propriétaires et agences publient leurs annonces, après vérification.", "عندك عقار للبيع أو للكراء؟ يمكن للوكالات والمالكين نشر إعلاناتهم بعد التحقق.", "Property to sell or rent? Owners and agencies can post listings, after review."], locale)}</p><Link href="/immobilier/ajouter" className="nd-btn nd-btn--m"><Upload size={16} aria-hidden />{tr(["Publier une annonce", "انشر إعلانك", "Post a listing"], locale)}</Link></aside>
            </div>
          </>
        );
      }}
    </NdShell>
  );
}

/* ---------------------------------- Fiche ---------------------------------- */
const Tile = ({ value, label }: { value: string; label: string }) => <div className="flex flex-col items-center gap-1 rounded-xl bg-[var(--nd-brand-soft)] px-3 py-4 text-center"><bdi className="text-[20px] font-extrabold text-[var(--nd-brand)]">{value}</bdi><span className="text-[12.5px] text-[var(--nd-ink-2)]">{label}</span></div>;

export function NdPropertyDetail() {
  const [, params] = useRoute("/immobilier/:id"); const id = Number(params?.id); const valid = Number.isInteger(id) && id > 0;
  const query = trpc.immobilier.detail.useQuery({ id }, { enabled: valid });
  const report = trpc.immobilier.report.useMutation({ onError: e => { toast.error(e.message); } });
  const [all, setAll] = useState(false); const [reporting, setReporting] = useState(false);
  const [broken, setBroken] = useState<string[]>([]);
  useEffect(() => { window.scrollTo({ top: 0 }); setBroken([]); setAll(false); setReporting(false); }, [id]);
  return (
    <NdShell>
      {({ locale }) => {
        const back = { href: "/immobilier", label: ["Voir les annonces", "كل الإعلانات", "See listings"] as T3 };
        if (valid && query.isLoading) return <div className="nd-container py-8"><Skeleton h="h-96" /></div>;
        if (query.isError || query.data?.available === false) return <div className="nd-container py-10"><EmptyState text={tr(["Cette annonce est momentanément indisponible.", "هذا الإعلان غير متاح مؤقتًا.", "This listing is temporarily unavailable."], locale)} action={back} locale={locale} /></div>;
        const p = query.data?.item as unknown as Property | null | undefined;
        if (!p) return <div className="nd-container py-10"><EmptyState text={tr(["Annonce introuvable ou non publiée.", "الإعلان غير موجود أو غير منشور.", "Listing not found or not published."], locale)} action={back} locale={locale} /></div>;
        const images = (p.images.length ? p.images : p.mainImageUrl ? [p.mainImageUrl] : []).filter(src => !broken.includes(src));
        const ordered = p.mainImageUrl && images.includes(p.mainImageUrl) ? [p.mainImageUrl, ...images.filter(i => i !== p.mainImageUrl)] : images;
        const place = [p.neighborhood, p.city].filter(Boolean).join(", "); const wa = whatsappLink(p.contactWhatsapp || p.contactPhone);
        const related = ((query.data && "related" in query.data ? query.data.related : []) ?? []) as unknown as Property[];
        const contact = <>{p.contactPhone && <a href={`tel:${p.contactPhone}`} className="nd-btn flex-1"><Icon name="call" />{tr(["Appeler l'annonceur", "اتصل بالمعلن", "Call the advertiser"], locale)}</a>}{wa && <a href={`${wa}?text=${encodeURIComponent(`${p.title} — ${location.href}`)}`} target="_blank" rel="noreferrer" className="nd-btn nd-btn--soft flex-1"><Icon name="whatsapp" />{tr(["WhatsApp", "واتساب", "WhatsApp"], locale)}</a>}</>;
        return (
          <div className="nd-container flex flex-col gap-6 pb-14 pt-5">
            <Breadcrumb items={[["/", tr(HOME, locale)], ["/immobilier", tr(ESTATE, locale)], [null, p.title]]} locale={locale} />
            {ordered.length > 0 ? (
              <div className={`grid gap-3 ${ordered.length > 1 ? "sm:grid-cols-4" : ""}`}>
                {(all ? ordered : ordered.slice(0, 5)).map((src, i) => <img key={src} src={src} onError={() => setBroken(b => [...b, src])} alt={i === 0 ? p.title : ""} loading={i ? "lazy" : undefined} className={`w-full rounded-xl object-cover ${i === 0 ? `h-64 sm:h-[372px] ${ordered.length > 1 ? "sm:col-span-2 sm:row-span-2" : ""}` : "h-44 sm:h-[180px]"}`} />)}
                {!all && ordered.length > 5 && <button type="button" onClick={() => setAll(true)} className="nd-btn nd-btn--m !border-[var(--nd-line)] !bg-white !text-[var(--nd-ink)] sm:col-span-4 sm:justify-self-end"><Camera size={16} aria-hidden />{tr([`Voir toutes les photos (${ordered.length})`, `عرض كل الصور (${ordered.length})`, `See all photos (${ordered.length})`], locale)}</button>}
              </div>
            ) : <div className="grid h-56 place-items-center rounded-xl bg-[var(--nd-field)]"><Icon name="image" /></div>}
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
              <div className="flex min-w-0 flex-col gap-6">
                <div><p className="mb-2"><DealBadge p={p} locale={locale} /></p><p className="text-[30px] font-extrabold text-[var(--nd-brand)]"><bdi>{priceOf(p, locale)}</bdi></p><h1 className="text-[22px] font-bold sm:text-[26px]" dir="auto">{p.title}</h1></div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {p.surfaceArea && <Tile value={m2(p.surfaceArea, locale)} label={tr(["Surface", "المساحة", "Area"], locale)} />}
                  {p.landArea && <Tile value={m2(p.landArea, locale)} label={tr(["Terrain", "مساحة الأرض", "Land"], locale)} />}
                  {p.bedrooms !== null && <Tile value={String(p.bedrooms)} label={tr(["Chambres", "غرف النوم", "Bedrooms"], locale)} />}
                  {p.bathrooms !== null && <Tile value={String(p.bathrooms)} label={tr(["Salles de bain", "الحمامات", "Bathrooms"], locale)} />}
                </div>
                {p.description && <section><h2 className="mb-2 text-[20px] font-bold">{tr(["Description", "الوصف", "Description"], locale)}</h2><p className="whitespace-pre-line text-[15px] leading-7" dir="auto">{p.description}</p></section>}
                {place && <section><h2 className="mb-2 text-[20px] font-bold">{tr(["Emplacement approximatif", "الموقع التقريبي", "Approximate location"], locale)}</h2><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place}, Tunisie`)}`} target="_blank" rel="noreferrer" className="nd-map"><span className="grid size-11 place-items-center rounded-full bg-[var(--nd-brand)] text-white"><MapPin size={20} aria-hidden /></span><span className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold"><bdi>{place}</bdi> · {tr(["Ouvrir la carte", "افتح الخريطة", "Open map"], locale)}</span></a></section>}
              </div>
              <aside className="nd-card flex flex-col gap-2 p-5 lg:sticky lg:top-4">
                <div className="hidden gap-2 lg:grid">{contact}</div>
                <InfoRow icon="building" label={tr(["Annonceur", "المعلن", "Advertiser"], locale)} value={<><bdi>{p.contactName || "—"}</bdi> · {p.sellerType === "agency" ? tr(["Agence", "وكالة", "Agency"], locale) : tr(["Particulier", "مالك", "Private owner"], locale)}</>} />
                <InfoRow icon="tag" label={tr(["Type de bien", "نوع العقار", "Property type"], locale)} value={typeLabel(p.propertyType, locale) || "—"} />
                <InfoRow icon="clock-brand" label={tr(["Publié le", "تاريخ النشر", "Published"], locale)} value={<>{formatDate(p.createdAt, locale)} · <span dir="ltr">N° {p.id}</span></>} />
                <div className="flex items-center gap-2"><FavoriteButton type="property" slug={String(p.id)} label={p.title} locale={locale} className="border border-[var(--nd-line)]" /><button type="button" aria-expanded={reporting} onClick={() => setReporting(o => !o)} className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--nd-danger)]"><ShieldAlert size={16} aria-hidden />{tr(["Signaler l'annonce", "الإبلاغ عن الإعلان", "Report listing"], locale)}</button></div>
                {reporting && <form className="flex flex-col gap-2" onSubmit={async e => { e.preventDefault(); const reason = String(new FormData(e.currentTarget).get("reason")).trim(); const r = await report.mutateAsync({ listingId: p.id, reason }).catch(() => null); if (r?.saved) { setReporting(false); toast.success(tr(["Merci, le signalement est envoyé.", "شكرًا، تم إرسال البلاغ.", "Thanks, your report was sent."], locale)); } else if (r) toast.error(tr(["Envoi impossible pour le moment.", "تعذّر الإرسال حاليًا.", "Could not send right now."], locale)); }}><textarea name="reason" required minLength={10} aria-label={tr(["Motif", "السبب", "Reason"], locale)} placeholder={tr(["Motif (10 caractères minimum)", "السبب (10 أحرف على الأقل)", "Reason (min. 10 characters)"], locale)} className="nd-input !h-24 py-2" /><button disabled={report.isPending} className="nd-btn nd-btn--m self-start !bg-[var(--nd-danger)]">{tr(["Envoyer", "إرسال", "Send"], locale)}</button></form>}
                <p className="flex items-start gap-2 text-[12.5px] text-[var(--nd-muted)]"><Info size={15} className="mt-0.5 shrink-0" aria-hidden />{tr(["Visitez le bien et vérifiez les papiers avant tout versement.", "عاين العقار وتحقق من الوثائق قبل أي دفع.", "Visit and check the documents before paying anything."], locale)}</p>
              </aside>
            </div>
            {related.length > 0 && <section className="border-t border-[var(--nd-line)] pt-8"><SectionTitle title={tr(["Biens similaires", "عقارات مشابهة", "Similar properties"], locale)} href="/immobilier" locale={locale} /><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{related.slice(0, 4).map(x => <PropertyCard key={x.id} p={x} locale={locale} />)}</div></section>}
            {(p.contactPhone || wa) && <div className="sticky bottom-0 z-10 -mx-4 flex gap-2 border-t border-[var(--nd-line)] bg-white p-3 lg:hidden">{contact}</div>}
          </div>
        );
      }}
    </NdShell>
  );
}

/* ------------------------------- Publication ------------------------------- */
type Photo = { url: string; type: "image/jpeg" | "image/png" | "image/webp"; sent?: string };
const EMPTY = { title: "", description: "", propertyType: "Appartement" as PType, transactionType: "sale" as "sale" | "rent", price: "", city: "Ras Jebel", neighborhood: "", address: "", surfaceArea: "", landArea: "", bedrooms: "", bathrooms: "", sellerType: "individual" as "individual" | "agency", contactName: "", contactPhone: "", contactWhatsapp: "" };
const STEPS: T3[] = [["Type de bien", "نوع العقار", "Property type"], ["Détails et prix", "المواصفات والسعر", "Details and price"], ["Photos", "الصور", "Photos"], ["Contact et envoi", "الاتصال والمراجعة", "Contact and review"]];
/* Lu en data: et non en blob:, que la politique de sécurité du site (img-src) refuse. */
const readFile = (file: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(file); });

export function NdPropertyAdd() {
  const { settings } = useSiteSettings();
  const auth = useAuth(); const [step, setStep] = useState(0); const [form, setForm] = useState(EMPTY); const [photos, setPhotos] = useState<Photo[]>([]); const [main, setMain] = useState(0); const [state, setState] = useState<"edit" | "sending" | "done">("edit"); const [error, setError] = useState<T3 | null>(null);
  const upload = trpc.immobilier.uploadImage.useMutation(); const create = trpc.immobilier.create.useMutation();
  const set = (k: keyof typeof EMPTY, v: string) => setForm(f => ({ ...f, [k]: v }));
  const land = form.propertyType === "Terrain"; const noBedrooms = land || form.propertyType === "Local commercial" || form.propertyType === "Bureau";
  const addPhotos = async (files: FileList | null) => {
    if (!files) return; const list = Array.from(files);
    const ok = list.filter(f => ["image/jpeg", "image/png", "image/webp"].includes(f.type) && f.size <= 5 * 1024 * 1024).slice(0, 12 - photos.length);
    setError(ok.length < list.length ? ["Certaines photos sont ignorées : JPEG, PNG ou WebP, 5 Mo maximum, 12 photos au plus.", "تم تجاهل بعض الصور: JPEG أو PNG أو WebP، 5 ميغا كحد أقصى، 12 صورة على الأكثر.", "Some photos were skipped: JPEG, PNG or WebP, 5 MB max, up to 12 photos."] : null);
    const read = await Promise.all(ok.map(async f => ({ url: await readFile(f), type: f.type as Photo["type"] })));
    setPhotos(p => [...p, ...read].slice(0, 12));
  };
  const removePhoto = (i: number) => { setPhotos(p => p.filter((_, x) => x !== i)); setMain(m => (i < m ? m - 1 : i === m ? 0 : m)); };
  const send = async () => {
    setState("sending"); setError(null);
    const sent = [...photos];
    try { for (let i = 0; i < sent.length; i++) if (!sent[i].sent) sent[i] = { ...sent[i], sent: (await upload.mutateAsync({ data: sent[i].url.split(",")[1] ?? "", contentType: sent[i].type })).url }; }
    catch { setPhotos(sent); setState("edit"); setError(["L'envoi des photos a échoué. Réessayez, ou retirez les photos pour publier sans elles.", "فشل إرسال الصور. أعد المحاولة أو احذف الصور للنشر بدونها.", "Photo upload failed. Try again, or remove the photos to post without them."]); return; }
    setPhotos(sent);
    try {
      const r = await create.mutateAsync({ ...form, category: "immobilier", currency: "TND", surfaceArea: land ? "" : form.surfaceArea, bedrooms: !noBedrooms && form.bedrooms ? Number(form.bedrooms) : undefined, bathrooms: !land && form.bathrooms ? Number(form.bathrooms) : undefined, images: sent.map(p => p.sent!), mainImageIndex: main });
      if (!r.saved) throw new Error("unavailable");
      setState("done"); window.scrollTo({ top: 0 });
    } catch { setState("edit"); setError(["L'annonce n'a pas pu être envoyée. Vérifiez les champs puis réessayez.", "تعذّر إرسال الإعلان. تحقق من الحقول ثم أعد المحاولة.", "The listing could not be sent. Check the fields and try again."]); }
  };
  return (
    <NdShell>
      {({ locale }) => {
        const field = (k: keyof typeof EMPTY, label: T3, props: Record<string, unknown> = {}) => <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(label, locale)}</span><input value={form[k]} onChange={e => set(k, e.target.value)} className="nd-input !h-11" {...props} /></label>;
        const num = (k: keyof typeof EMPTY, label: T3, props: Record<string, unknown> = {}) => field(k, label, { type: "number", min: 0, inputMode: "decimal", ...props });
        const next = (e: FormEvent) => { e.preventDefault(); if (step < 3) { setError(null); setStep(step + 1); window.scrollTo({ top: 0 }); } else void send(); };
        const row = (label: T3, value: ReactNode) => <div className="flex justify-between gap-4 border-b border-[var(--nd-line-soft)] py-2 text-[14px]"><dt className="text-[var(--nd-muted)]">{tr(label, locale)}</dt><dd className="text-end font-semibold"><bdi>{value}</bdi></dd></div>;
        return (
          <div className="nd-container flex flex-col gap-5 pb-14 pt-5">
            <Breadcrumb items={[["/", tr(HOME, locale)], ["/immobilier", tr(ESTATE, locale)], [null, tr(["Publier", "نشر إعلان", "Post"], locale)]]} locale={locale} />
            <h1 className="text-[30px] font-extrabold sm:text-[36px]">{tr(["Publier une annonce immobilière", "نشر إعلان عقاري", "Post a property listing"], locale)}</h1>
            {auth.loading ? <Skeleton /> : !auth.isAuthenticated ? <div className="nd-card flex flex-col items-center gap-4 p-10 text-center"><Building2 size={32} className="text-[var(--nd-brand)]" aria-hidden /><p className="font-bold">{tr(["Connectez-vous pour publier et suivre votre annonce.", "سجّل الدخول لنشر إعلانك ومتابعته.", "Sign in to post and follow your listing."], locale)}</p><Link href="/connexion?next=/immobilier/ajouter" className="nd-btn">{tr(["Se connecter", "تسجيل الدخول", "Sign in"], locale)}</Link></div>
              : state === "done" ? <div role="status" className="nd-card flex flex-col items-center gap-4 p-10 text-center"><span className="grid size-14 place-items-center rounded-full bg-[#ecfdf3] text-[#067647]"><Check size={28} aria-hidden /></span><h2 className="text-[22px] font-bold">{tr(["Annonce envoyée", "تم إرسال الإعلان", "Listing sent"], locale)}</h2><p className="text-[var(--nd-muted)]">{tr(["Elle sera visible après la vérification d'un modérateur.", "سيظهر الإعلان بعد مراجعة المشرف.", "It will be visible once a moderator has reviewed it."], locale)}</p><Link href="/immobilier" className="nd-btn">{tr(["Voir les annonces", "كل الإعلانات", "See listings"], locale)}</Link></div>
              : (
                <>
                  <ol className="flex flex-wrap gap-2">{STEPS.map((s, i) => <li key={s[0]} aria-current={i === step ? "step" : undefined}><button type="button" disabled={i >= step || state === "sending"} onClick={() => setStep(i)} className={`flex h-9 items-center gap-2 rounded-full px-3.5 text-[14px] font-semibold ${i === step ? "bg-[var(--nd-brand)] text-white" : i < step ? "bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]" : "bg-[var(--nd-line-soft)] text-[var(--nd-muted)]"}`}><span className={`grid size-5 place-items-center rounded-full text-[12px] ${i === step ? "bg-white text-[var(--nd-brand)]" : "bg-white/70"}`}>{i < step ? <Check size={12} aria-hidden /> : i + 1}</span>{tr(s, locale)}</button></li>)}</ol>
                  <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
                    <form key={step} onSubmit={next} className="nd-card flex min-w-0 flex-col gap-4 p-5 sm:p-6">
                      <h2 className="text-[20px] font-bold">{tr(STEPS[step], locale)}</h2>
                      {step === 0 && <>
                        <div role="group" aria-label={tr(["Transaction", "نوع العملية", "Deal"], locale)} className="flex gap-2">{([["sale", SALE], ["rent", RENT]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={form.transactionType === k} onClick={() => set("transactionType", k)} className={pill(form.transactionType === k)}>{tr(l, locale)}</button>)}</div>
                        <fieldset><legend className="nd-label mb-2">{tr(["Type de bien", "نوع العقار", "Property type"], locale)}</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{TYPES.map(t => <label key={t} className={`flex cursor-pointer items-center gap-2 rounded-[10px] border-[1.5px] p-3 text-[14px] font-semibold ${form.propertyType === t ? "border-[var(--nd-brand)] bg-[var(--nd-brand-soft)]" : "border-[var(--nd-line)]"}`}><input type="radio" name="ptype" checked={form.propertyType === t} onChange={() => set("propertyType", t)} className="accent-[var(--nd-brand)]" />{typeLabel(t, locale)}</label>)}</div></fieldset>
                        {field("title", ["Titre de l'annonce", "عنوان الإعلان", "Listing title"], { required: true, minLength: 5, maxLength: 255 })}
                      </>}
                      {step === 1 && <>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {num("price", form.transactionType === "rent" ? ["Loyer par mois (DT)", "الكراء الشهري (د.ت)", "Monthly rent (DT)"] : ["Prix (DT)", "السعر (د.ت)", "Price (DT)"], { step: "0.001", placeholder: tr(["Vide = sur demande", "فارغ = عند الطلب", "Blank = on request"], locale) })}
                          {!land && num("surfaceArea", ["Surface (m²)", "المساحة (م²)", "Area (m²)"], { step: "0.01" })}
                          {["Terrain", "Maison", "Villa"].includes(form.propertyType) && num("landArea", ["Surface du terrain (m²)", "مساحة الأرض (م²)", "Land area (m²)"], { step: "0.01" })}
                          {!noBedrooms && num("bedrooms", ["Chambres", "غرف النوم", "Bedrooms"], { max: 50, step: 1 })}
                          {!land && num("bathrooms", ["Salles de bain", "الحمامات", "Bathrooms"], { max: 50, step: 1 })}
                          {field("city", ["Ville", "المدينة", "Town"], { list: "nd-towns", required: true, minLength: 2, maxLength: 120 })}
                          <datalist id="nd-towns">{(settings?.towns ?? []).map(t => <option key={t.fr} value={t.fr} />)}</datalist><datalist id="nd-areas">{(settings?.towns.find(t => t.fr.toLowerCase() === form.city.trim().toLowerCase())?.areas ?? []).map(a => <option key={a} value={a} />)}</datalist>
                          {field("neighborhood", ["Quartier (affiché)", "الحي (يظهر للعموم)", "Area (shown)"], { list: "nd-areas", required: true, minLength: 2, maxLength: 160 })}
                          {field("address", ["Adresse exacte (non affichée)", "العنوان الدقيق (لا يظهر)", "Exact address (not shown)"], { required: true, minLength: 3, maxLength: 1000 })}
                        </div>
                        <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Description", "الوصف", "Description"], locale)}</span><textarea value={form.description} onChange={e => set("description", e.target.value)} required minLength={20} maxLength={10000} rows={6} placeholder={tr(["Étage, balcon, chauffage, garage, proximité de la mer…", "الطابق، الشرفة، التدفئة، مأوى سيارة، القرب من البحر…", "Floor, balcony, heating, garage, distance to the sea…"], locale)} className="nd-input !h-auto py-2" /></label>
                      </>}
                      {step === 2 && <>
                        <p className="text-[14px] text-[var(--nd-muted)]">{tr(["Jusqu'à 12 photos, 5 Mo chacune. Facultatif, mais une annonce avec photos inspire confiance.", "حتى 12 صورة، 5 ميغا لكل صورة. اختياري، لكن الصور تعطي ثقة أكبر.", "Up to 12 photos, 5 MB each. Optional, but photos build trust."], locale)}</p>
                        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[var(--nd-field)] p-8 font-semibold text-[var(--nd-brand)] focus-within:border-[var(--nd-brand)]"><ImagePlus size={26} aria-hidden />{tr(["Ajouter des photos", "إضافة صور", "Add photos"], locale)}<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e => { void addPhotos(e.target.files); e.target.value = ""; }} className="sr-only" /></label>
                        {photos.length > 0 && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{photos.map((ph, i) => <li key={`${i}-${ph.url.length}`} className={`relative overflow-hidden rounded-xl border-2 ${main === i ? "border-[var(--nd-brand)]" : "border-transparent"}`}><img src={ph.url} alt={tr([`Photo ${i + 1}`, `صورة ${i + 1}`, `Photo ${i + 1}`], locale)} className="aspect-square w-full object-cover" /><button type="button" onClick={() => removePhoto(i)} aria-label={tr([`Retirer la photo ${i + 1}`, `حذف الصورة ${i + 1}`, `Remove photo ${i + 1}`], locale)} className="absolute end-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-white text-[var(--nd-danger)]"><Trash2 size={15} /></button><button type="button" aria-pressed={main === i} onClick={() => setMain(i)} className="absolute inset-x-0 bottom-0 bg-[#1c2228cc] py-1 text-[12px] font-semibold text-white">{main === i ? tr(["Photo principale", "الصورة الرئيسية", "Main photo"], locale) : tr(["Mettre en premier", "اجعلها الرئيسية", "Set as main"], locale)}</button></li>)}</ul>}
                      </>}
                      {step === 3 && <>
                        <div role="group" aria-label={tr(["Annonceur", "المعلن", "Advertiser"], locale)} className="flex gap-2">{([["individual", ["Particulier", "مالك", "Private owner"]], ["agency", ["Agence", "وكالة", "Agency"]]] as ["individual" | "agency", T3][]).map(([k, l]) => <button key={k} type="button" aria-pressed={form.sellerType === k} onClick={() => set("sellerType", k)} className={pill(form.sellerType === k)}>{tr(l, locale)}</button>)}</div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {field("contactName", ["Nom ou agence", "الاسم أو الوكالة", "Name or agency"], { required: true, minLength: 2, maxLength: 160, autoComplete: "name" })}
                          {field("contactPhone", ["Téléphone", "رقم الهاتف", "Phone"], { required: true, minLength: 6, maxLength: 80, inputMode: "tel", autoComplete: "tel", dir: "ltr" })}
                          {field("contactWhatsapp", ["WhatsApp (facultatif)", "واتساب (اختياري)", "WhatsApp (optional)"], { maxLength: 80, inputMode: "tel", dir: "ltr" })}
                        </div>
                        <dl className="rounded-xl bg-[var(--nd-bg)] px-4 py-2">{row(["Annonce", "الإعلان", "Listing"], form.title)}{row(["Bien", "العقار", "Property"], `${typeLabel(form.propertyType, locale)} · ${tr(form.transactionType === "rent" ? RENT : SALE, locale)}`)}{row(["Prix", "السعر", "Price"], priceOf(form, locale))}{row(["Quartier", "الحي", "Area"], `${form.neighborhood}, ${form.city}`)}{row(["Photos", "الصور", "Photos"], photos.length)}</dl>
                      </>}
                      {error && <p role="alert" className="rounded-lg bg-[#fef3f2] p-3 text-[14px] text-[var(--nd-danger)]">{tr(error, locale)}</p>}
                      <div className="flex justify-between gap-2 pt-2">{step > 0 ? <button type="button" disabled={state === "sending"} onClick={() => setStep(step - 1)} className="nd-btn nd-btn--outline">{tr(["Retour", "رجوع", "Back"], locale)}</button> : <span />}<button disabled={state === "sending"} className="nd-btn">{state === "sending" ? tr(["Envoi…", "جارٍ الإرسال…", "Sending…"], locale) : step < 3 ? `${tr(["Suivant :", "التالي:", "Next:"], locale)} ${tr(STEPS[step + 1], locale)}` : tr(["Envoyer pour vérification", "إرسال للمراجعة", "Send for review"], locale)}</button></div>
                    </form>
                    <aside className="nd-card p-5"><h2 className="mb-3 text-[17px] font-bold">{tr(["Avant de publier", "قبل النشر", "Before posting"], locale)}</h2><ul className="flex flex-col gap-3 text-[14px]">{([["Un modérateur vérifie l'annonce avant sa publication", "الإعلان يخضع لمراجعة المشرف قبل نشره", "A moderator reviews the listing before it goes live"], ["L'adresse exacte n'est pas montrée au public", "العنوان الدقيق لا يظهر للعموم", "The exact address is not shown publicly"], ["Indiquez un prix réel, pas d'annonce fictive", "ضع سعرًا حقيقيًا، لا إعلانات وهمية", "Give a real price, no fake listings"], ["Votre téléphone sera visible sur l'annonce", "سيظهر رقم هاتفك في الإعلان", "Your phone number will be visible on the listing"]] as T3[]).map(t => <li key={t[0]} className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><Check size={16} aria-hidden /></span>{tr(t, locale)}</li>)}</ul></aside>
                  </div>
                </>
              )}
          </div>
        );
      }}
    </NdShell>
  );
}
