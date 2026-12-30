import { useAuth } from "@/_core/hooks/useAuth";
import { ServiceCards } from "@/nd/services/ServiceCards";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { useBusinessName } from "@/lib/businessName";
import { localizeCategory } from "@/lib/i18n";
import { getRestaurantMedia } from "@/lib/restaurantMedia";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../../server/routers";
import { tr } from "@/lib/verticals";
import { BusinessQueue } from "@/pages/salon/QueueCard";
import { Icon, NdShell } from "../Layout";
import { PhotoGallery } from "../PhotoGallery";
import { TileMap } from "../TileMap";
import { businessCard, shortCategory, type Business } from "./shared";
import { ActiveFilters, CheckOption, Chips, ContactPanel, EmptyState, FilterGroup, FilterPanel, InfoRow, PageHead, Pagination, ProCard, ProductCard, SearchBox, SectionTitle, Skeleton, SortSelect, ViewToggle, known, type ProCardData, type View } from "../listing";

const PAGE = 12;
/* ------------------------------- Liste (04.03) ------------------------------- */
export function NdBusinesses() {
  const search = useSearch(); const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const q = params.get("q") ?? ""; const category = params.get("category") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const verified = params.get("verifie") === "1";
  const sort = (params.get("tri") === "category" ? "category" : "name") as "name" | "category";
  const [view, pickView] = useState<View>(params.get("vue") === "carte" ? "map" : "grid"); const setView = (v: View) => { pickView(v); go({ vue: v === "map" ? "carte" : null }); };
  const go = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(search);
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k);
    if (!("page" in changes)) next.delete("page");
    navigate(`/commerces${next.toString() ? `?${next}` : ""}`);
  };
  const categories = trpc.catalog.categories.useQuery();
  const includeFood = /restaurant|café|cafe|pâtisserie|patisserie|boulangerie|glacier|salon de thé|salon de the|fast.?food/i.test(`${q} ${category}`);
  const result = trpc.catalog.businesses.useQuery({ q: q || undefined, category: category || undefined, includeFood: includeFood || undefined, verified: verified || undefined, sort, page, pageSize: PAGE });
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);
  return (
    <NdShell>
      {({ locale }) => <BusinessesBody {...{ locale, q, category, page, verified, sort, view, setView, go, categories: categories.data?.items ?? [], result }} />}
    </NdShell>
  );
}

function BusinessesBody({ locale, q, category, page, verified, sort, view, setView, go, categories, result }: {
  locale: Locale; q: string; category: string; page: number; verified: boolean; sort: "name" | "category"; view: View; setView: (v: View) => void;
  go: (c: Record<string, string | null>) => void; categories: { id: number; name: string; slug: string; count: number }[]; result: { data?: inferRouterOutputs<AppRouter>["catalog"]["businesses"]; isError: boolean; isLoading: boolean; isFetching: boolean };
}) {
  const nameOf = useBusinessName(locale);
  const [more, setMore] = useState(false);
  const total = result.data?.total ?? 0;
  const items = (result.data?.items ?? []) as Business[];
  const title = category ? shortCategory(category, locale) : tr(["Commerces de Ras Jebel", "محلات رأس الجبل", "Ras Jebel businesses"], locale);
  const tags = [
    ...(q ? [{ label: `« ${q} »`, remove: () => go({ q: null }) }] : []),
    ...(category ? [{ label: shortCategory(category, locale), remove: () => go({ category: null }) }] : []),
    ...(verified ? [{ label: tr(["Vérifiés", "موثّقة", "Verified"], locale), remove: () => go({ verifie: null }) }] : []),
  ];
  const shownCats = more ? categories : categories.slice(0, 8);
  return (
    <>
      <PageHead locale={locale} crumbs={[["/", tr(["Accueil", "الرئيسية", "Home"], locale)], [category ? "/commerces" : null, tr(["Commerces", "المحلات", "Businesses"], locale)], ...(category ? [[null, title] as [null, string]] : [])]} title={title} count={result.data ? total : undefined}
        intro={tr(["Tous les commerces et professionnels de Ras Jebel : adresses, horaires et contacts.", "كل محلات ومهنيي رأس الجبل في مكان واحد: العناوين والأوقات ووسائل الاتصال.", "Every business and professional in Ras Jebel: addresses, hours and contacts."], locale)} />
      <div className="nd-container flex flex-col gap-4 pb-4">
        <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchBox value={q} onSearch={v => go({ q: v || null })} locale={locale} placeholder={tr(["Rechercher un commerce…", "ابحث في المحلات…", "Search businesses…"], locale)} />
          <div className="flex flex-wrap items-center gap-3"><SortSelect value={sort} onChange={v => go({ tri: v === "name" ? null : v })} locale={locale} options={[["name", ["Nom (A-Z)", "الاسم (أ-ي)", "Name (A-Z)"]], ["category", ["Catégorie", "الفئة", "Category"]]]} /><ViewToggle map value={view} onChange={setView} locale={locale} /></div>
        </div>
        <ActiveFilters tags={tags} onClear={() => go({ q: null, category: null, verifie: null })} locale={locale} />
      </div>
      {view === "map" ? <MapResults {...{ locale, q, category, verified }} /> : <div className="nd-container grid items-start gap-6 pb-12 lg:grid-cols-[1fr_302px]">
        <FilterPanel locale={locale} onReset={tags.length ? () => go({ q: null, category: null, verifie: null }) : undefined}>
          <FilterGroup title={tr(["Catégorie", "الفئة", "Category"], locale)}>
            {shownCats.map(c => <CheckOption key={c.id} label={shortCategory(c.name, locale)} count={c.count} checked={category === c.name} onChange={on => go({ category: on ? c.name : null })} />)}
            {categories.length > 8 && <button type="button" className="nd-link self-start text-[13px]" onClick={() => setMore(m => !m)}>{more ? tr(["Voir moins", "عرض أقل", "Show less"], locale) : tr(["Voir plus", "عرض المزيد", "Show more"], locale)}</button>}
          </FilterGroup>
          <FilterGroup title={tr(["Fiabilité", "الموثوقية", "Reliability"], locale)}>
            <CheckOption label={tr(["Fiches vérifiées uniquement", "البطاقات الموثّقة فقط", "Verified listings only"], locale)} checked={verified} onChange={on => go({ verifie: on ? "1" : null })} />
          </FilterGroup>
        </FilterPanel>
        <section aria-label={tr(["Résultats", "النتائج", "Results"], locale)} aria-busy={result.isFetching} className="min-w-0 lg:col-start-1 lg:row-start-1">
          {result.isError || result.data?.available === false ? <EmptyState locale={locale} text={tr(["Les commerces ne peuvent pas être chargés pour le moment.", "تعذّر تحميل المحلات حاليًا.", "Businesses cannot be loaded right now."], locale)} />
            : result.isLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} />)}</div>
            : !items.length ? <EmptyState locale={locale} text={tr(["Aucun commerce ne correspond à ces filtres.", "لا توجد محلات تطابق هذه الفلاتر.", "No business matches these filters."], locale)} />
            : <div className={view === "grid" ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" : "flex flex-col gap-4"}>{items.map(b => <ProCard key={b.id} view={view} locale={locale} data={businessCard(b, nameOf(b.name), locale)} />)}</div>}
          <Pagination page={page} pages={Math.ceil(total / PAGE)} onPage={p => go({ page: p > 1 ? String(p) : null })} locale={locale} />
        </section>
      </div>}
      {categories.length > 0 && <section className="border-t border-[var(--nd-line)] bg-white py-8"><div className="nd-container"><h2 className="mb-4 text-[20px] font-bold">{tr(["Catégories associées", "تصنيفات مرتبطة", "Related categories"], locale)}</h2><Chips items={categories.filter(c => c.name !== category).slice(0, 8).map(c => ({ href: c.slug ? `/commerces/categorie/${c.slug}` : `/commerces?category=${encodeURIComponent(c.name)}`, label: shortCategory(c.name, locale) }))} /></div></section>}
    </>
  );
}

/** Vue Carte (04.03) : seuls les commerces dont la position est connue y figurent. */
function MapResults({ locale, q, category, verified }: { locale: Locale; q: string; category: string; verified: boolean }) {
  const nameOf = useBusinessName(locale); const [chosen, setChosen] = useState<number | null>(null);
  const pins = trpc.catalog.pins.useQuery({ q: q || undefined, category: category || undefined, verified: verified || undefined }, { placeholderData: p => p }); const items = pins.data?.items ?? []; const total = pins.data?.total ?? 0;
  const pick = (id: number) => { setChosen(id); const box = document.getElementById("carte-liste"); const card = document.getElementById(`carte-${id}`); if (box && card) box.scrollTo({ top: card.offsetTop - box.offsetTop, behavior: "smooth" }); };
  const current = items.find(b => b.id === chosen);
  if (pins.isLoading) return <div className="nd-container pb-12"><Skeleton h="h-[560px]" /></div>;
  if (pins.isError) return <div className="nd-container pb-12"><EmptyState locale={locale} text={tr(["La carte ne peut pas être chargée pour le moment.", "تعذّر تحميل الخريطة حاليًا.", "The map cannot be loaded right now."], locale)} /></div>;
  return (
    <div className="nd-container flex flex-col gap-3 pb-12">
      <p role="status" className="text-[14px] text-[var(--nd-muted)]">{tr([`${items.length} commerce(s) sur ${total} ont une position connue. Les autres sont dans la grille et la liste.`, `${items.length} من ${total} لها موقع معروف. البقية في الشبكة والقائمة.`, `${items.length} of ${total} businesses have a known position. The others are in the grid and list.`], locale)}</p>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.45fr]">
        <div id="carte-liste" className="order-2 flex min-w-0 flex-col gap-3 lg:order-1 lg:max-h-[620px] lg:overflow-y-auto lg:p-1">{items.length ? items.map(b => <div key={b.id} id={`carte-${b.id}`} className={`rounded-2xl ${chosen === b.id ? "outline outline-2 outline-[var(--nd-brand)]" : ""}`}><ProCard locale={locale} data={businessCard(b as Business, nameOf(b.name), locale)} /></div>) : <EmptyState locale={locale} text={tr(["Aucun commerce localisé avec ces filtres.", "لا محلات ذات موقع معروف مع هذه الفلاتر.", "No located business with these filters."], locale)} />}</div>
        <div className="order-1 min-w-0 lg:order-2"><TileMap locale={locale} pins={items.map(b => ({ id: b.id, lat: b.lat, lng: b.lng, label: nameOf(b.name) }))} selected={chosen} onSelect={pick} className="h-[380px] lg:h-[620px]" popup={current && <div className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 shadow-lg"><span className="min-w-0"><bdi className="block truncate font-bold">{nameOf(current.name)}</bdi><bdi className="block truncate text-[12.5px] text-[var(--nd-muted)]">{known(current.address)}</bdi></span><Link href={`/commerces/${current.slug}`} className="nd-btn nd-btn--m !h-9 shrink-0">{tr(["Voir", "عرض", "View"], locale)}</Link></div>} /></div>
      </div>
    </div>
  );
}

/* ------------------------------- Fiche (04.04) ------------------------------- */
export function NdBusinessDetail() {
  const [, params] = useRoute<{ slug: string }>("/commerces/:slug");
  const slug = params?.slug ?? "";
  const result = trpc.catalog.businessBySlug.useQuery({ slug }, { enabled: Boolean(slug) });
  const track = trpc.pro.track.useMutation();
  const id = result.data?.business.id;
  useEffect(() => { if (id) track.mutate({ businessId: id, type: "view" }); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <NdShell>
      {({ locale }) => result.isLoading ? <div className="nd-container py-8"><Skeleton h="h-[420px]" /></div>
        : !result.data ? <div className="nd-container py-12"><EmptyState locale={locale} text={tr(["Ce commerce est introuvable.", "هذا المحل غير موجود.", "This business cannot be found."], locale)} action={{ href: "/commerces", label: ["Tous les commerces", "كل المحلات", "All businesses"] }} /></div>
        : <BusinessBody data={result.data} locale={locale} onContact={kind => id && track.mutate({ businessId: id, type: kind })} />}
    </NdShell>
  );
}

type Detail = NonNullable<inferRouterOutputs<AppRouter>["catalog"]["businessBySlug"]>;
function BusinessBody({ data, locale, onContact }: { data: Detail; locale: Locale; onContact: (k: "call" | "whatsapp") => void }) {
  const { business: b, products, services, catalogues } = data;
  const isAdmin = useAuth().user?.role === "admin";
  const name = useBusinessName(locale)(b.name);
  const media = getRestaurantMedia(b.name);
  const photos = [media?.cover, ...(media?.photos ?? [])].filter(Boolean) as string[];
  const similar = trpc.catalog.businesses.useQuery({ category: b.category, page: 1, pageSize: 5 });
  const nameOf = useBusinessName(locale);
  const category = known(b.subcategory) ?? shortCategory(b.category, locale);
  const description = known(b.description);
  const address = known(b.address);
  const sections: [string, string, number?][] = [["apercu", tr(["Aperçu", "نظرة عامة", "Overview"], locale)], ...(products.length ? [["produits", tr(["Produits", "المنتجات", "Products"], locale), products.length] as [string, string, number]] : []), ...(services.length ? [["services", tr(["Services", "الخدمات", "Services"], locale), services.length] as [string, string, number]] : []), ...(catalogues.length ? [["catalogues", tr(["Catalogues", "الكتالوجات", "Catalogues"], locale), catalogues.length] as [string, string, number]] : []), ["infos", tr(["Infos pratiques", "معلومات عملية", "Practical info"], locale)]];
  const verified = b.verification?.toLowerCase().includes("confirm");
  const website = known(b.website);
  return (
    <>
      <div className="nd-container flex flex-col gap-3 pb-6 pt-5">
        <Breadcrumbs locale={locale} category={b.category} name={name} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {known(b.logoUrl) && <img src={b.logoUrl!} alt="" className="size-16 rounded-xl border border-[var(--nd-line)] bg-white object-contain p-1.5" />}
            <div><h1 className="text-[30px] font-extrabold leading-tight sm:text-[36px]"><bdi>{name}</bdi></h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px]"><span className="font-semibold text-[var(--nd-brand)]"><bdi>{category}</bdi></span>{address && <span className="flex items-center gap-1 text-[var(--nd-muted)]"><Icon name="pin" /><bdi>{address}</bdi></span>}{verified && <span className="font-semibold text-[#067647]">✓ {tr(["Fiche vérifiée", "صفحة مصادق عليها", "Verified listing"], locale)}</span>}</p></div>
          </div>
          <div className="flex gap-2">{website && <a href={website} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--outline">{tr(["Site web", "الموقع الإلكتروني", "Website"], locale)}</a>}</div>
        </div>
        <PhotoGallery key={b.id} photos={photos} title={name} locale={locale} />
      </div>
      <div className="nd-container"><ServiceCards slug={b.slug} locale={locale} />{isAdmin && <Link href={`/pro/services?business=${b.id}`} className="nd-link mb-4 inline-block">{tr(["Gérer les services", "إدارة الخدمات", "Manage services"], locale)}</Link>}</div>
      <div className="nd-container grid items-start gap-6 pb-12 lg:grid-cols-[1fr_408px]">
        <div className="flex min-w-0 flex-col gap-8">
          <nav aria-label={tr(["Sections", "الأقسام", "Sections"], locale)} className="sticky top-0 z-10 -mx-4 flex gap-6 overflow-x-auto border-b border-[var(--nd-line)] bg-[var(--nd-bg)] px-4 lg:mx-0 lg:px-0">{sections.map(([id, label, n]) => <a key={id} href={`#${id}`} className="flex shrink-0 items-center gap-2 border-b-[3px] border-transparent py-3 text-[15px] font-semibold text-[var(--nd-ink-2)] hover:border-[var(--nd-brand)] hover:text-[var(--nd-brand)]">{label}{n !== undefined && <span className="rounded-full bg-[var(--nd-line)] px-2 text-[12px]">{n}</span>}</a>)}</nav>
          <section id="apercu" className="scroll-mt-16"><h2 className="mb-3 text-[24px] font-bold">{tr(["Aperçu", "نظرة عامة", "Overview"], locale)}</h2>{description ? <p className="whitespace-pre-line leading-8 text-[var(--nd-ink-2)]" dir="auto">{description}</p> : <p className="text-[var(--nd-muted)]">{tr(["Pas encore de description.", "لا يوجد وصف بعد.", "No description yet."], locale)}</p>}{known(b.services) && <><h3 className="mb-2 mt-5 text-[16px] font-bold">{tr(["Spécialités", "التخصصات", "Specialities"], locale)}</h3><p className="text-[var(--nd-ink-2)]" dir="auto">{b.services}</p></>}</section>
          {products.length > 0 && <section id="produits" className="scroll-mt-16"><SectionTitle locale={locale} title={tr(["Produits", "المنتجات", "Products"], locale)} /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{products.slice(0, 6).map(p => <ProductCard key={p.id} locale={locale} data={{ href: `/produits/${p.slug}`, slug: p.slug, title: p.name, price: known(p.price), oldPrice: known(p.oldPrice), image: p.image }} />)}</div></section>}
          {services.length > 0 && <section id="services" className="scroll-mt-16"><SectionTitle locale={locale} title={tr(["Services et tarifs", "الخدمات والأسعار", "Services and prices"], locale)} /><ul className="nd-card divide-y divide-[var(--nd-line-soft)] px-5">{services.map(s => <li key={s.id} className="flex items-center justify-between gap-4 py-3"><span><strong className="block" dir="auto">{s.name}</strong>{known(s.duration) && <span className="text-[13px] text-[var(--nd-muted)]" dir="auto">{s.duration}</span>}</span>{known(s.price) && <bdi className="font-bold text-[var(--nd-brand)]">{s.price}</bdi>}</li>)}</ul></section>}
          {catalogues.length > 0 && <section id="catalogues" className="scroll-mt-16"><SectionTitle locale={locale} title={tr(["Catalogues et publications", "الكتالوجات والمنشورات", "Catalogues and posts"], locale)} /><div className="grid gap-3">{catalogues.map(c => <article key={c.id} className="nd-card p-5"><p className="text-[12px] font-bold uppercase text-[var(--nd-promo)]">{c.type}</p><p className="mt-1 font-semibold" dir="auto">{c.description}</p>{known(c.source) && <a href={c.source!.split("; ")[0]} target="_blank" rel="noreferrer" className="nd-link mt-2 inline-block text-[13px]">{tr(["Voir la source", "عرض المصدر", "View source"], locale)}</a>}</article>)}</div></section>}
          <section id="infos" className="scroll-mt-16"><h2 className="mb-3 text-[24px] font-bold">{tr(["Infos pratiques", "معلومات عملية", "Practical info"], locale)}</h2>
            <div className="nd-card grid gap-x-6 p-5 sm:grid-cols-2">
              <InfoRow icon="clock-brand" label={tr(["Horaires", "أوقات العمل", "Opening hours"], locale)} value={<bdi>{known(b.hours) ?? tr(["Non communiqués", "غير متوفرة", "Not provided"], locale)}</bdi>} />
              <InfoRow icon="pin-brand" label={tr(["Adresse", "العنوان", "Address"], locale)} value={<bdi>{address ?? tr(["Non communiquée", "غير متوفر", "Not provided"], locale)}</bdi>} />
              {known(b.deliveryPayment) && <InfoRow icon="tag" label={tr(["Livraison et paiement", "التوصيل والدفع", "Delivery and payment"], locale)} value={<bdi>{b.deliveryPayment}</bdi>} />}
              {known(b.verifiedAt) && <InfoRow icon="clock" label={tr(["Vérifié le", "تاريخ التحقق", "Checked on"], locale)} value={<bdi>{b.verifiedAt}</bdi>} />}
            </div>
            <p className="mt-3 text-[12.5px] text-[var(--nd-muted)]">{tr(["Informations déclarées ou relevées sur les pages publiques du commerce. Une erreur ? Signalez-la via le formulaire de contact.", "معلومات مصرّح بها أو مأخوذة من الصفحات العامة للمحل. هناك خطأ؟ أبلغنا عبر نموذج الاتصال.", "Information declared or collected from the business's public pages. Spotted a mistake? Tell us through the contact form."], locale)}</p>
          </section>
        </div>
        <div className="flex flex-col gap-5 lg:col-start-2 lg:row-start-1">
          <ContactPanel name={name} phone={known(b.phone)} whatsapp={known(b.whatsapp)} mapsQuery={[b.name, address ?? "Ras Jebel"].join(" ")} onContact={onContact} locale={locale}
            rows={<><InfoRow icon="clock-brand" label={tr(["Horaires", "أوقات العمل", "Hours"], locale)} value={<bdi>{known(b.hours) ?? "—"}</bdi>} /><InfoRow icon="pin-brand" label={tr(["Adresse", "العنوان", "Address"], locale)} value={<bdi>{address ?? "—"}</bdi>} /></>} />
          <BusinessQueue slug={b.slug} locale={locale} />
        </div>
      </div>
      {(similar.data?.items.length ?? 0) > 1 && <section className="border-t border-[var(--nd-line)] bg-white py-10"><div className="nd-container"><SectionTitle locale={locale} title={tr(["Dans la même catégorie", "محلات مشابهة في رأس الجبل", "Similar places"], locale)} href={`/commerces?category=${encodeURIComponent(b.category)}`} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{(similar.data!.items as Business[]).filter(x => x.id !== b.id).slice(0, 4).map(x => <ProCard key={x.id} locale={locale} data={businessCard(x, nameOf(x.name), locale)} />)}</div></div></section>}
    </>
  );
}

function Breadcrumbs({ locale, category, name }: { locale: Locale; category: string; name: string }) {
  return <PageHeadCrumbs locale={locale} items={[["/", tr(["Accueil", "الرئيسية", "Home"], locale)], ["/commerces", tr(["Commerces", "المحلات", "Businesses"], locale)], [`/commerces?category=${encodeURIComponent(category)}`, shortCategory(category, locale)], [null, name]]} />;
}
function PageHeadCrumbs({ items, locale }: { items: [string | null, string][]; locale: Locale }) {
  return <nav aria-label={tr(["Fil d'Ariane", "مسار التصفّح", "Breadcrumb"], locale)} className="text-[13px] text-[var(--nd-muted)]"><ol className="flex flex-wrap items-center gap-1.5">{items.map(([href, label], i) => <li key={i} className="flex items-center gap-1.5">{i > 0 && <span aria-hidden>›</span>}{href ? <Link href={href} className="hover:text-[var(--nd-brand)] hover:underline"><bdi>{label}</bdi></Link> : <span aria-current="page" className="font-semibold text-[var(--nd-ink)]"><bdi>{label}</bdi></span>}</li>)}</ol></nav>;
}
