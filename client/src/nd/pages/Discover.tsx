import { useMemo } from "react";
import { Activity, Baby, Camera, Car, Dumbbell, Factory, FlaskConical, Gem, Glasses, GraduationCap, PartyPopper, PawPrint, Pill, School, Scissors, Shirt, ShoppingBasket, Smile, Sofa, Stethoscope, Store, Wrench, type LucideIcon } from "lucide-react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { useBusinessName } from "@/lib/businessName";
import { localizeCategory } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { Icon, NdShell } from "../Layout";
import { Breadcrumb, CheckOption, Chips, EmptyState, FilterGroup, FilterPanel, OfferCard, ProCard, ProductCard, SearchBox, SectionTitle, Skeleton, known } from "../listing";
import { businessCard, offerCard, shortCategory } from "./shared";

/* Sous-types fréquents des données importées (en français) → arabe et anglais, avec l'icône de la maquette. */
const SUBTYPES: [RegExp, T3, (string | LucideIcon)?][] = [
  [/^café-restaurant/i, ["Café-restaurant", "مقهى ومطعم", "Café-restaurant"], "sub-restaurant"], [/^café|salon de thé|coffee/i, ["Cafés", "المقاهي", "Cafés"], "sub-cafe"], [/^pizzeria/i, ["Pizzerias", "البيتزا", "Pizzerias"], "sub-pizza"],
  [/^restaurant/i, ["Restaurants", "المطاعم", "Restaurants"], "sub-restaurant"], [/fast-food|sandwich/i, ["Restauration rapide", "الوجبات السريعة", "Fast food"], "sub-fastfood"], [/^pâtisserie|sucr/i, ["Pâtisseries", "المرطبات والحلويات", "Pastry shops"], "sub-pastry"],
  [/^boulangerie/i, ["Boulangeries", "المخابز", "Bakeries"], "sub-bakery"], [/glac/i, ["Glaciers", "المثلجات", "Ice cream"], "sub-icecream"], [/^supérette|^épicerie|commerce alimentaire/i, ["Épiceries", "المغازات والعطرية", "Grocery stores"], ShoppingBasket],
  [/^pharmacie/i, ["Pharmacies", "الصيدليات", "Pharmacies"], Pill], [/^médecin/i, ["Médecins", "الأطباء", "Doctors"], Stethoscope], [/^dentiste/i, ["Dentistes", "أطباء الأسنان", "Dentists"], Smile], [/kiné/i, ["Kinésithérapeutes", "العلاج الطبيعي", "Physiotherapists"], Activity],
  [/^laboratoire/i, ["Laboratoires", "المخابر", "Laboratories"], FlaskConical], [/^opticien/i, ["Opticiens", "النظّارات", "Opticians"], Glasses], [/^vétérinaire/i, ["Vétérinaires", "الأطباء البياطرة", "Vets"], PawPrint], [/^jardin d|^crèche/i, ["Jardins d'enfants", "رياض الأطفال", "Kindergartens"], Baby],
  [/^formation|^cours|soutien/i, ["Formation", "التكوين والدروس", "Training"], GraduationCap], [/^école/i, ["Écoles", "المدارس", "Schools"], School], [/^photographe/i, ["Photographes", "المصوّرون", "Photographers"], Camera], [/^salle des fêtes|^espace événementiel/i, ["Salles des fêtes", "قاعات الأفراح", "Event venues"], PartyPopper],
  [/^vêtements|prêt-à-porter|friperie/i, ["Vêtements", "الملابس", "Clothing"], Shirt], [/^bijou/i, ["Bijouteries", "المصوغ", "Jewellers"], Gem], [/^quincaillerie/i, ["Quincailleries", "المواد الحديدية", "Hardware stores"], Wrench], [/^mobilier|^décoration/i, ["Meubles et déco", "الأثاث والديكور", "Furniture & decor"], Sofa],
  [/^salle de sport|^fitness|arts martiaux/i, ["Sport", "الرياضة", "Sport"], Dumbbell], [/coiff|barbier/i, ["Coiffure", "الحلاقة", "Hairdressers"], Scissors], [/^industrie/i, ["Industrie", "الصناعة", "Industry"], Factory], [/^garage|^auto-école/i, ["Auto", "السيارات", "Cars"], Car],
];
const subtype = (name: string, locale: Locale) => { const m = SUBTYPES.find(([re]) => re.test(name)); return { label: m ? tr(m[1], locale) : name, icon: m?.[2] }; };

/* --------------------------- Page d'univers (04.02) --------------------------- */
export function NdCategory() {
  const [, params] = useRoute<{ slug: string }>("/commerces/categorie/:slug");
  const [, navigate] = useLocation();
  const data = trpc.catalog.landing.useQuery({ slug: params?.slug ?? "" }, { enabled: Boolean(params?.slug) });
  const includeFood = /restaurant|café|cafe|pâtisserie|patisserie|boulangerie|glacier|salon de thé|salon de the|restauration/i.test(data.data?.category.name ?? "");
  const places = trpc.catalog.businesses.useQuery({ category: data.data?.category.name, includeFood: includeFood || undefined, page: 1, pageSize: 4 }, { enabled: Boolean(data.data) });
  return (
    <NdShell>
      {({ locale }) => {
        const nameOf = useBusinessName(locale);
        if (data.isLoading) return <div className="nd-container py-8"><Skeleton h="h-[330px]" /></div>;
        if (!data.data) return <div className="nd-container py-12"><EmptyState locale={locale} text={tr(["Cette catégorie n'existe pas.", "هذه الفئة غير موجودة.", "This category does not exist."], locale)} action={{ href: "/commerces", label: ["Tous les commerces", "كل المحلات", "All businesses"] }} /></div>;
        const { category, subtypes, offers, latest } = data.data;
        const title = shortCategory(category.name, locale);
        const listHref = `/commerces?category=${encodeURIComponent(category.name)}`;
        // Deux sous-types qui se traduisent pareil (« Restaurant », « Restaurant tunisien ») ne font qu'une tuile.
        const merged = subtypes.reduce<{ name: string; label: string; icon?: string | LucideIcon; count: number }[]>((list, s) => { const st = subtype(s.name, locale); const same = list.find(x => x.label === st.label); if (same) same.count += s.count; else list.push({ name: s.name, ...st, count: s.count }); return list; }, []);
        return (
          <>
            <div className="nd-container pt-5"><Breadcrumb locale={locale} items={[["/", tr(["Accueil", "الرئيسية", "Home"], locale)], ["/commerces", tr(["Commerces", "المحلات", "Businesses"], locale)], [null, title]]} /></div>
            <section className="nd-container py-4"><div className="flex flex-col gap-3 rounded-[20px] bg-[var(--nd-brand-soft)] p-6 sm:p-10">
              <p className="text-[15px] font-bold text-[var(--nd-brand)]">{tr(["Découvrir Ras Jebel", "اكتشف رأس الجبل", "Discover Ras Jebel"], locale)}</p>
              <h1 className="text-[32px] font-extrabold leading-tight sm:text-[40px]"><bdi>{title}</bdi></h1>
              <p className="max-w-3xl text-[17px] text-[var(--nd-ink-2)]">{tr([`Tous les lieux « ${title} » de Ras Jebel au même endroit, avec leurs adresses et contacts.`, `كل أماكن «${title}» في رأس الجبل في مكان واحد، مع العناوين ووسائل الاتصال.`, `Every “${title}” place in Ras Jebel in one place, with addresses and contacts.`], locale)}</p>
              <div className="max-w-2xl"><SearchBox value="" locale={locale} placeholder={tr([`Rechercher dans ${title}…`, `ابحث في ${title}…`, `Search in ${title}…`], locale)} onSearch={q => navigate(`${listHref}${q ? `&q=${encodeURIComponent(q)}` : ""}`)} /></div>
              <p className="text-[13px] text-[var(--nd-muted)]">{tr([`${category.count} établissements · ${offers.length} offres en cours`, `${category.count} محلًا · ${offers.length} عروض متاحة`, `${category.count} places · ${offers.length} live offers`], locale)}</p>
            </div></section>
            {merged.length > 1 && <section className="nd-container py-8"><SectionTitle locale={locale} title={tr(["Parcourir par type", "تصفّح حسب النوع", "Browse by type"], locale)} />
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">{merged.map(s => { const st = s; return <li key={s.label}><Link href={`${listHref}&q=${encodeURIComponent(s.name)}`} className="flex h-[132px] flex-col items-center justify-center gap-3 rounded-xl border border-[var(--nd-line)] bg-white px-2 py-4 text-center hover:border-[var(--nd-brand)]"><span className="grid size-14 place-items-center rounded-full bg-[var(--nd-brand-soft)]">{typeof st.icon === "string" ? <Icon name={st.icon} /> : (() => { const Glyph = st.icon ?? Store; return <Glyph aria-hidden size={26} strokeWidth={2} className="text-[var(--nd-brand)]" />; })()}</span><span className="text-[15px] font-semibold leading-tight"><bdi>{st.label}</bdi> <span className="text-[12px] font-normal text-[var(--nd-muted)]">({s.count})</span></span></Link></li>; })}</ul>
            </section>}
            {offers.length > 0 && <section className="border-y border-[var(--nd-line)] bg-white py-10"><div className="nd-container"><SectionTitle locale={locale} title={tr([`Offres : ${title}`, `عروض ${title}`, `${title} offers`], locale)} href="/offres" more={["Toutes les offres", "كل العروض", "All offers"]} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{offers.map(o => <OfferCard key={o.id} locale={locale} data={offerCard(o, locale)} />)}</div></div></section>}
            <section className="nd-container py-10"><SectionTitle locale={locale} title={tr(["Lieux à découvrir", "أماكن لتكتشفها", "Places to discover"], locale)} href={listHref} />
              {places.isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} />)}</div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{(places.data?.items ?? []).map(b => <ProCard key={b.id} locale={locale} data={businessCard(b, nameOf(b.name), locale)} />)}</div>}
            </section>
            {latest.length > 0 && <section className="nd-container pb-10"><SectionTitle locale={locale} title={tr(["Nouveaux sur la plateforme", "انضمّوا حديثًا إلى المنصّة", "New on the platform"], locale)} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{latest.map(b => <ProCard key={b.id} locale={locale} data={businessCard(b, nameOf(b.name), locale)} />)}</div></section>}
            <div className="nd-container flex justify-center pb-10"><Link href={listHref} className="nd-btn nd-btn--outline">{tr([`Voir tous les lieux (${category.count})`, `عرض كل ${title} (${category.count})`, `See all places (${category.count})`], locale)} <span aria-hidden className="rtl:rotate-180">→</span></Link></div>
            <section className="nd-container pb-12"><div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-[var(--nd-brand)] p-6 text-white sm:flex-row sm:items-center sm:p-8"><div><h2 className="text-[22px] font-bold">{tr([`Vous avez une activité « ${title} » à Ras Jebel ?`, `عندك نشاط في «${title}» برأس الجبل؟`, `Run a “${title}” business in Ras Jebel?`], locale)}</h2><p className="text-white/80">{tr(["Présentez votre activité et vos offres, et recevez les appels des clients directement.", "اعرض نشاطك وعروضك، واستقبل اتصالات الحرفاء مباشرة.", "Show your business and offers, and get customer calls directly."], locale)}</p></div><Link href="/pro/inscription" className="nd-btn nd-btn--outline !border-white shrink-0">{tr(["Ajouter mon activité gratuitement", "أضف نشاطك مجانًا", "Add my business for free"], locale)}</Link></div></section>
          </>
        );
      }}
    </NdShell>
  );
}

/* ------------------------- Résultats de recherche (04.01) ------------------------- */
type Tab = "all" | "commerces" | "produits" | "offres";
export function NdSearch() {
  const search = useSearch(); const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const q = (params.get("q") ?? "").trim(); const tab = (["commerces", "produits", "offres"].includes(params.get("type") ?? "") ? params.get("type") : "all") as Tab;
  const result = trpc.catalog.searchAll.useQuery({ q }, { enabled: q.length > 0 });
  const go = (changes: Record<string, string | null>) => { const next = new URLSearchParams(search); for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k); navigate(`/recherche?${next}`); };
  return (
    <NdShell>
      {({ locale }) => {
        const nameOf = useBusinessName(locale);
        const d = result.data;
        const total = d ? d.businesses.total + d.products.total + d.offers.total : 0;
        const tabs: [Tab, T3, number][] = [["all", ["Tout", "الكل", "All"], total], ["commerces", ["Commerces et pros", "المحلات والمهنيون", "Businesses & pros"], d?.businesses.total ?? 0], ["produits", ["Produits", "المنتجات", "Products"], d?.products.total ?? 0], ["offres", ["Offres", "العروض", "Offers"], d?.offers.total ?? 0]];
        const block = (key: Tab, title: T3, count: number, href: string, body: React.ReactNode) => count > 0 && (tab === "all" || tab === key) && <section key={key} className="mb-10"><SectionTitle locale={locale} title={tr(title, locale)} href={tab === "all" ? href : undefined} more={["Tout voir", "عرض الكل", "See all"]} />{body}{tab === key && count > 6 && <div className="mt-4 flex justify-center"><Link href={href} className="nd-btn nd-btn--outline">{tr([`Voir les ${count} résultats`, `عرض النتائج الـ${count}`, `See all ${count} results`], locale)}</Link></div>}</section>;
        return (
          <>
            <div className="nd-container flex flex-col items-center gap-4 pb-2 pt-5 text-center">
              <div className="self-stretch text-start"><Breadcrumb locale={locale} items={[["/", tr(["Accueil", "الرئيسية", "Home"], locale)], [null, tr(["Recherche", "البحث", "Search"], locale)]]} /></div>
              <div className="w-full max-w-[760px]"><SearchBox value={q} locale={locale} placeholder={tr(["Que cherchez-vous ?", "عن ماذا تبحث؟", "What are you looking for?"], locale)} onSearch={v => go({ q: v || null, type: null })} /></div>
              {q && <div className="flex flex-wrap items-baseline justify-center gap-3"><h1 className="text-[28px] font-extrabold sm:text-[32px]">{tr(["Résultats pour", "نتائج البحث عن", "Results for"], locale)} «<bdi>{q}</bdi>»</h1>{d && <span className="text-[15px] text-[var(--nd-muted)]">{tr([`${total} résultats à Ras Jebel`, `${total} نتيجة في رأس الجبل`, `${total} results in Ras Jebel`], locale)}</span>}</div>}
            </div>
            {q && d && <div className="nd-container"><div role="tablist" aria-label={tr(["Type de résultat", "نوع النتائج", "Result type"], locale)} className="flex gap-6 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">{tabs.map(([key, label, n]) => <button key={key} role="tab" type="button" aria-selected={tab === key} disabled={key !== "all" && !n} onClick={() => go({ type: key === "all" ? null : key })} className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 text-[15px] font-semibold disabled:opacity-40 ${tab === key ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)]"}`}>{tr(label, locale)}<span className={`rounded-full px-2 text-[12px] font-bold ${tab === key ? "bg-[var(--nd-brand)] text-white" : "bg-[var(--nd-line)]"}`}>{n}</span></button>)}</div></div>}
            <div className="nd-container grid items-start gap-6 py-6 lg:grid-cols-[1fr_302px]">
              {q && d && d.categories.length > 0 && <FilterPanel locale={locale} title={tr(["Affiner les résultats", "تحسين النتائج", "Refine results"], locale)}><FilterGroup title={tr(["Catégorie", "الفئة", "Category"], locale)}>{d.categories.map(c => <CheckOption key={c.name} label={c.name.split(/\s+à\s+Ras Jebel/i)[0] && (locale === "ar" ? localizeCategory(c.name, locale) : c.name.split(/\s+à\s+Ras Jebel/i)[0])} count={c.count} checked={false} onChange={() => navigate(`/commerces?category=${encodeURIComponent(c.name)}&q=${encodeURIComponent(q)}`)} />)}</FilterGroup></FilterPanel>}
              <div className="min-w-0 lg:col-start-1 lg:row-start-1">
                {!q ? <EmptyState locale={locale} text={tr(["Tapez un nom de commerce, un produit ou un service.", "اكتب اسم محل أو منتج أو خدمة.", "Type a business, product or service name."], locale)} />
                  : result.isLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} />)}</div>
                  : !d || result.isError ? <EmptyState locale={locale} text={tr(["La recherche est indisponible pour le moment.", "البحث غير متاح حاليًا.", "Search is unavailable right now."], locale)} />
                  : total === 0 ? <EmptyState locale={locale} text={tr([`Aucun résultat pour « ${q} ». Vérifiez l'orthographe ou essayez un mot plus général.`, `لا توجد نتائج لـ«${q}». تأكّد من الكتابة أو جرّب كلمة أعمّ.`, `No results for “${q}”. Check the spelling or try a broader word.`], locale)} action={{ href: "/commerces", label: ["Parcourir les commerces", "تصفّح المحلات", "Browse businesses"] }} />
                  : <>
                    {block("commerces", ["Commerces et professionnels", "المحلات والمهنيون", "Businesses and professionals"], d.businesses.total, `/commerces?q=${encodeURIComponent(q)}`, <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{d.businesses.items.slice(0, tab === "all" ? 3 : 6).map(b => <ProCard key={b.id} locale={locale} data={businessCard(b, nameOf(b.name), locale)} />)}</div>)}
                    {block("offres", ["Offres", "العروض", "Offers"], d.offers.total, "/offres", <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{d.offers.items.slice(0, tab === "all" ? 3 : 6).map(o => <OfferCard key={o.id} locale={locale} data={offerCard(o, locale)} />)}</div>)}
                    {block("produits", ["Produits", "المنتجات", "Products"], d.products.total, `/marketplace?q=${encodeURIComponent(q)}`, <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{d.products.items.slice(0, tab === "all" ? 3 : 6).map(p => <ProductCard key={p.id} locale={locale} data={{ href: `/produits/${p.slug}`, slug: p.slug, title: p.name, price: known(p.price), oldPrice: known(p.oldPrice), store: nameOf(p.storeName), image: p.image && /^https?:\/\//.test(p.image) ? p.image : null }} />)}</div>)}
                  </>}
              </div>
            </div>
            <section className="border-t border-[var(--nd-line)] bg-white py-8"><div className="nd-container"><h2 className="mb-4 text-[20px] font-bold">{tr(["Recherches suggérées", "عمليات بحث مقترحة", "Suggested searches"], locale)}</h2><Chips items={[["Café", "مقهى", "Café"], ["Pizzeria", "بيتزا", "Pizzeria"], ["Pharmacie", "صيدلية", "Pharmacy"], ["Pâtisserie", "مرطبات", "Pastry"], ["Coiffure", "حلاقة", "Hairdresser"], ["Salle des fêtes", "قاعة أفراح", "Wedding hall"]].map(([fr, ar, en]) => ({ href: `/recherche?q=${encodeURIComponent(fr)}`, label: tr([fr, ar, en], locale) }))} /></div></section>
          </>
        );
      }}
    </NdShell>
  );
}
