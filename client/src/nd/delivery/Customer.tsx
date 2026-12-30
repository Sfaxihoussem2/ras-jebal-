import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { Banknote, Bike, Cake, Clock, Phone, Plus, Search, ShoppingBasket, Sparkles, Star, Store, User } from "lucide-react";
import { toast } from "sonner";
import { DELIVERY_RULES, deliveryFee, groupsFor, inZone, resolveChoices, round3, type StoreKind } from "@shared/delivery";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, card, formatDate, inputCls } from "@/pages/directory/shared";
import { Skeleton } from "../listing";
import { TileMap } from "../TileMap";
import { AddressButton, AddressDialog } from "./Address";
import { Badge, DAYS, Dish, DishPhoto, KINDS, Modal, ORDER_STATUS, Order, PART_STATUS, Route, Stepper, StoreFull, cart, clock, dt, orderTone, placeState, useDeliveryCart } from "./lib";

/* Espace client : choisir, composer, commander, suivre. */

const HOME = { href: "/restaurants-et-cafes", label: ["Restaurants & Cafés", "المطاعم والمقاهي", "Restaurants & Cafés"] as T3 };

/** Rappel du panier, collé en bas de l'écran pendant qu'on parcourt les cartes. */
function CartBar({ locale }: { locale: Locale }) {
  const c = useDeliveryCart(); if (!c.count) return null;
  return <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-[var(--nd-line)] bg-white/95 p-3 backdrop-blur lg:hidden"><Link href="/restaurants-et-cafes/panier" className="nd-btn nd-btn--neon w-full !justify-between rounded-xl"><span className="flex items-center gap-2"><ShoppingBasket size={19} aria-hidden />{tr([`Voir le panier (${c.count})`, `عرض السلة (${c.count})`, `View basket (${c.count})`], locale)}</span><bdi>{dt(c.subtotal, locale)}</bdi></Link></div>;
}

/** Panier latéral fixe sur ordinateur, aligné sur M5.DV2 dans Figma. */
function SideCart({ locale }: { locale: Locale }) {
  const c = useDeliveryCart();
  return (
    <aside className="nd-card sticky top-4 hidden flex-col gap-4 rounded-[20px] p-5 lg:flex" aria-label={tr(["Votre panier", "سلّتك", "Your basket"], locale)}>
      <div className="flex items-center justify-between gap-2 border-b border-[var(--nd-line-soft)] pb-3">
        <h2 className="text-[19px] font-extrabold">{tr(["Votre panier", "سلّتك", "Your basket"], locale)}</h2>
        <span className="rounded-full bg-[var(--rj-lime,#dcfce9)] px-2.5 py-0.5 text-[12.5px] font-extrabold text-[var(--rj-forest,#123d2f)]">{c.count}</span>
      </div>
      {!c.lines.length ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-[var(--nd-muted)]">
          <ShoppingBasket size={28} aria-hidden className="text-[var(--nd-field)]" />
          <p className="text-[14px]">{tr(["Ajoutez un plat pour commencer.", "أضف طبقًا للبدء.", "Add a dish to get started."], locale)}</p>
        </div>
      ) : (
        <>
          <ul className="flex max-h-[420px] flex-col divide-y divide-[var(--nd-line-soft)] overflow-y-auto pe-1">
            {c.lines.map(l => (
              <li key={l.key} className="flex items-center gap-3 py-3">
                <DishPhoto src={l.image} className="size-12 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <bdi className="block truncate text-[14px] font-bold">{l.name}</bdi>
                  <bdi className="text-[13px] font-extrabold text-[var(--nd-brand)]">{dt(round3(l.unit * l.quantity), locale)}</bdi>
                </div>
                <Stepper min={0} value={l.quantity} onChange={n => cart.setQuantity(l.key, n)} label={l.name} locale={locale} />
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-[var(--nd-line)] pt-3 text-[17px] font-extrabold tabular-nums">
            <span>{tr(["Sous-total", "المجموع الفرعي", "Subtotal"], locale)}</span>
            <bdi className="text-[var(--nd-brand)]">{dt(c.subtotal, locale)}</bdi>
          </div>
          <Link href="/restaurants-et-cafes/panier" className="nd-btn nd-btn--neon w-full !justify-between rounded-xl">
            <span>{tr(["Finaliser la commande", "إتمام الطلب", "Checkout"], locale)}</span>
            <bdi>{dt(c.subtotal, locale)}</bdi>
          </Link>
        </>
      )}
    </aside>
  );
}

/* Accueil livraison — Figma « 11d · M5 V3 Desktop ». */
export function DeliveryHome() {
  const [q, setQ] = useState(""); const [section, setSection] = useState<string | null>(null); const search = useSearch(); const category = new URLSearchParams(search).get("categorie") ?? "";
  const c = useDeliveryCart(); const { user } = useAuth();
  const stores = trpc.delivery.stores.useQuery(undefined, { refetchInterval: 60_000 }); const businesses = trpc.catalog.businesses.useQuery({ page: 1, pageSize: 50, includeFood: true }); const needle = q.trim().toLowerCase();
  const all = stores.data?.items ?? [];
  const sections = Array.from(new Set(all.flatMap(s => s.sections))).slice(0, 7);
  const shown = all
    .filter(s => category !== "patisserie" && (!section || s.sections.includes(section)) && (!needle || [s.name, s.tagline, ...s.sections].join(" ").toLowerCase().includes(needle)))
    .sort((a, b) => Number(b.open) - Number(a.open));
  const foodPlaces = (businesses.data?.items ?? []).filter(b => /restaurant|café|cafe|coffee|pâtisserie|patisserie|salon de thé|tea room|boulangerie|bakery|glacier|ice cream/i.test(`${b.category} ${b.name}`) && !all.some(s => s.name.trim().toLowerCase() === b.name.trim().toLowerCase()) && (!needle || `${b.name} ${b.category}`.toLowerCase().includes(needle)) && (!category || (category === "restaurant" ? /restaurant/i.test(`${b.category} ${b.name}`) : category === "patisserie" ? /pâtisserie|patisserie/i.test(`${b.category} ${b.name}`) : category === "cafe" ? /café|cafe|coffee/i.test(`${b.category} ${b.name}`) : category === "fast-food" ? /fast.?food|snack/i.test(`${b.category} ${b.name}`) : category === "salon-de-the" ? /salon de thé|tea room/i.test(`${b.category} ${b.name}`) : category === "boulangerie" ? /boulangerie|bakery/i.test(`${b.category} ${b.name}`) : category === "glacier" ? /glacier|ice cream/i.test(`${b.category} ${b.name}`) : true)));
  const chip = (on: boolean) => `flex h-12 shrink-0 items-center gap-2.5 rounded-full ps-1.5 pe-5 text-[14px] font-bold shadow-sm ${on ? "bg-[#0e5e6f] text-white" : "bg-white text-[#1c2228]"}`;
  const first = user?.name?.split(" ")[0];
  return (
    <Shell>
      {({ locale }) => (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <AddressButton locale={locale} />
            <div className="flex items-center gap-2.5">
              <Link href="/restaurants-et-cafes/commandes" className="nd-link rounded-full border border-[var(--nd-line)] bg-white px-4 py-2 text-[14px]">{tr(["Mes livraisons", "طلباتي", "My deliveries"], locale)}</Link>
              <Link href="/restaurants-et-cafes/panier" aria-label={tr([`Panier (${c.count})`, `السلة (${c.count})`, `Basket (${c.count})`], locale)} className="relative grid size-11 place-items-center rounded-full bg-[#0e5e6f] text-white"><ShoppingBasket size={20} aria-hidden />{c.count > 0 && <span className="absolute -end-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-[#2ef59a] px-1 text-[11px] font-extrabold text-[#07131f]">{c.count}</span>}</Link>
            </div>
          </div>
          <h1 className="text-[28px] font-extrabold leading-tight text-[#1c2228] sm:text-[34px]">{tr(["Restaurants & Cafés de Ras Jebel", "مطاعم ومقاهي رأس الجبل", "Ras Jebel Restaurants & Cafés"], locale)}</h1>
          <p className="mt-2 text-[15px] text-[#5b636b]">{tr(["Découvrez les restaurants et cafés : commandez en livraison ou consultez leurs fiches pour les services sur place et la réservation.", "اكتشف المطاعم والمقاهي: اطلب التوصيل أو اطّلع على صفحاتها لخدمات الحضور والحجز.", "Discover restaurants and cafés: order delivery or visit their profiles for dine-in services and reservations."], locale)}</p>
          <label className="mt-5 flex min-h-14 max-w-xl items-center gap-2.5 rounded-xl border border-[var(--nd-line)] bg-white px-4">
            <Search size={19} aria-hidden className="shrink-0 text-[var(--nd-muted)]" />
            <input type="search" value={q} onChange={e => setQ(e.target.value)} aria-label={tr(["Chercher un plat ou un restaurant", "ابحث عن طبق أو مطعم", "Search a dish or restaurant"], locale)} placeholder={tr(["Chercher un plat ou un restaurant", "ابحث عن طبق أو مطعم", "Search a dish or restaurant"], locale)} className="w-full bg-transparent text-[15px] outline-none" />
          </label>

          {sections.length > 0 && <>
            <h2 className="mb-4 mt-9 text-[20px] font-extrabold">{tr(["Toutes les catégories", "كل الأصناف", "All categories"], locale)}</h2>
            <div className="flex gap-3 overflow-x-auto pb-2">
              <button type="button" aria-pressed={!section} onClick={() => setSection(null)} className={chip(!section)}><span className="grid size-9 place-items-center rounded-full bg-white text-[#0e5e6f]"><Sparkles size={17} aria-hidden /></span>{tr(["Tout", "الكل", "All"], locale)}</button>
              {sections.map(name => <button key={name} type="button" aria-pressed={section === name} onClick={() => setSection(name)} className={chip(section === name)}><DishPhoto src={all.find(s => s.sections.includes(name))?.cover ?? null} className="size-9 rounded-full" /><bdi>{name}</bdi></button>)}
            </div>
          </>}

          <h2 className="mb-4 mt-8 text-[20px] font-extrabold">{category === "patisserie" ? tr(["Pâtisseries", "المرطبات", "Pastry shops"], locale) : category === "cafe" ? tr(["Cafés", "المقاهي", "Cafés"], locale) : category === "fast-food" ? "Fast Food & Snacks" : category === "salon-de-the" ? tr(["Salons de thé", "قاعات الشاي", "Tea rooms"], locale) : category === "boulangerie" ? tr(["Boulangeries", "المخابز", "Bakeries"], locale) : category === "glacier" ? tr(["Glaciers", "المثلجات", "Ice cream shops"], locale) : tr(["Restaurants", "المطاعم", "Restaurants"], locale)}</h2>
          {stores.isLoading ? <Skeleton h="h-64" /> : !shown.length ? <Empty text={stores.isError || !stores.data?.available ? tr(["Livraison indisponible pour le moment.", "التوصيل غير متاح حاليًا.", "Delivery is unavailable right now."], locale) : tr(["Aucun résultat.", "لا توجد نتائج.", "No results."], locale)} /> : (
            <ul className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">{shown.map(s => (
              <li key={s.id}><Link href={s.businessSlug ? `/commerces/${s.businessSlug}` : `/restaurants-et-cafes/${s.slug}`} className="group block">
                <div className="relative h-[170px] overflow-hidden rounded-2xl"><DishPhoto src={s.cover} className={`h-full w-full ${s.open ? "" : "grayscale"}`} />{!s.open && <span className="absolute end-3 top-3 rounded-full bg-[#1c2228] px-3 py-1 text-[12px] font-bold text-white">{tr(["Fermé", "مغلق", "Closed"], locale)}</span>}</div>
                <h3 className="mt-2.5 text-[17px] font-extrabold"><bdi>{s.name}</bdi></h3>
                <p className="line-clamp-1 text-[13.5px] text-[#64748b]"><bdi>{s.sections.slice(0, 3).join(" · ") || tr(KINDS[s.kind], locale)}</bdi></p>
                <p className="mt-1.5 flex gap-4 text-[13px] text-[#5b636b]"><span className="flex items-center gap-1.5"><Clock size={15} aria-hidden className="text-[#0e5e6f]" /><bdi>{s.prepMin}–{s.prepMax} min</bdi></span><span className="flex items-center gap-1.5"><Bike size={15} aria-hidden className="text-[#0e5e6f]" /><bdi>{dt(DELIVERY_RULES.baseFee, locale)}</bdi></span></p>
              </Link></li>
            ))}</ul>
          )}
          {foodPlaces.length ? <section className="mt-10 border-t border-[var(--nd-line)] pt-7"><h2 className="mb-4 text-[20px] font-extrabold">{category === "patisserie" ? tr(["Pâtisseries", "المرطبات", "Pastry shops"], locale) : tr(["Établissements sur place", "محلات للجلوس", "Dine-in places"], locale)}</h2><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{foodPlaces.map(b => <li key={b.id}><Link href={`/commerces/${b.slug}`} className="nd-card block h-full p-4 hover:border-[var(--nd-brand)]"><h3 className="font-extrabold"><bdi>{b.name}</bdi></h3><p className="mt-1 text-[13px] text-[var(--nd-muted)]"><bdi>{b.category}</bdi></p>{b.address && <p className="mt-2 line-clamp-2 text-[13px] text-[var(--nd-muted)]"><bdi>{b.address}</bdi></p>}<span className="mt-3 inline-block text-[13px] font-bold text-[var(--nd-brand)]">{tr(["Voir la fiche", "عرض الصفحة", "View profile"], locale)} →</span></Link></li>)}</ul></section> : null}
          <section className="mt-10 grid gap-4 border-t border-[var(--nd-line)] pt-7 sm:grid-cols-2"><JoinCard href="/restaurants-et-cafes/livreur" icon={Bike} title={tr(["Devenir livreur", "كن موصّلًا", "Become a courier"], locale)} text={tr(["Choisissez vos courses.", "اختر طلبات التوصيل.", "Choose your deliveries."], locale)} /><JoinCard href="/restaurants-et-cafes/etablissement" icon={Store} title={tr(["Proposer mes plats", "اعرض أطباقك", "Sell my food"], locale)} text={tr(["Restaurants et pâtisseries.", "للمطاعم ومحلات المرطبات.", "Restaurants and pastry shops."], locale)} /></section>
          <CartBar locale={locale} />
          <AskAddress locale={locale} />
        </>
      )}
    </Shell>
  );
}
const JoinCard = ({ href, icon: Icon, title, text }: { href: string; icon: typeof Store; title: string; text: string }) => <Link href={href} className="nd-card flex items-center gap-4 p-5 hover:border-[var(--nd-brand)]"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><Icon size={22} aria-hidden /></span><span><strong className="block text-[17px]">{title}</strong><span className="text-[14px] text-[var(--nd-muted)]">{text}</span></span></Link>;

/** Inscription : trois profils, un seul compte. */
export function DeliveryJoin() {
  const auth = useAuth(); const to = (path: string) => (auth.isAuthenticated ? path : `/inscription?next=${encodeURIComponent(path)}`);
  return <Shell>{({ locale }) => <><Hero title={tr(["Rejoindre la livraison", "انضم إلى التوصيل", "Join delivery"], locale)} intro={tr(["Un seul compte suffit pour commander, livrer ou vendre.", "حساب واحد يكفي للطلب أو التوصيل أو البيع.", "One account to order, deliver or sell."], locale)} back={{ href: HOME.href, label: tr(HOME.label, locale) }} /><div className="grid gap-4 lg:grid-cols-3"><JoinCard href={to("/restaurants-et-cafes?adresse=1")} icon={User} title={tr(["Je commande", "أريد الطلب", "I order"], locale)} text={tr(["Créez votre compte, puis placez votre adresse sur la carte.", "أنشئ حسابك ثم حدّد عنوانك على الخريطة.", "Create your account, then pin your address."], locale)} /><JoinCard href={to("/restaurants-et-cafes/livreur")} icon={Bike} title={tr(["Je livre", "أريد التوصيل", "I deliver"], locale)} text={tr(["Votre dossier est validé par l'administration.", "تتم الموافقة على ملفك من الإدارة.", "Your application is approved by the admin team."], locale)} /><JoinCard href={to("/restaurants-et-cafes/etablissement")} icon={Store} title={tr(["Je vends", "أريد البيع", "I sell"], locale)} text={tr(["Restaurant ou pâtisserie : proposez votre carte.", "مطعم أو مرطبات: اعرض قائمتك.", "Restaurant or pastry shop: offer your menu."], locale)} /></div></>}</Shell>;
}

/* ------------------------------------ Carte ------------------------------------ */
export function DeliveryStore() {
  const [, params] = useRoute("/restaurants-et-cafes/:slug"); const slug = params?.slug ?? "";
  const query = trpc.delivery.store.useQuery({ slug }, { enabled: Boolean(slug) }); const [dish, setDish] = useState<Dish | null>(null); const [info, setInfo] = useState(false); const [activeSec, setActiveSec] = useState<string>("top");
  const s = query.data;
  return (
    <Shell>
      {({ locale }) => {
        if (query.isLoading) return <Skeleton />;
        if (!s) return <><Hero title={tr(["Établissement introuvable", "المحل غير موجود", "Place not found"], locale)} back={{ href: HOME.href, label: tr(HOME.label, locale) }} /><Empty text={tr(["Il n'est plus proposé à la livraison.", "لم يعد متاحًا للتوصيل.", "It is no longer available for delivery."], locale)} /></>;
        const popular = s.items.filter(i => i.popular && i.available); const sections = Array.from(new Set(s.items.map(i => i.section)));
        const groups: [string, string, Dish[]][] = [...(popular.length ? [["top", tr(["Les plus demandés", "الأكثر طلبًا", "Most ordered"], locale), popular] as [string, string, Dish[]]] : []), ...sections.map((x, n) => [`s${n}`, x, s.items.filter(i => i.section === x)] as [string, string, Dish[]])];
        const credits = s.items.filter(i => i.imageCredit);
        const currentSec = groups.some(([id]) => id === activeSec) ? activeSec : groups[0]?.[0] ?? "";
        return (
          <>
            <Link href="/restaurants-et-cafes" className="nd-link mb-3 inline-flex items-center gap-1.5 text-[14px]"><span aria-hidden className="rtl:rotate-180">←</span>{tr(["Tous les établissements", "كل المحلات", "All places"], locale)}</Link>
            <header className="nd-card mb-5 grid overflow-hidden md:grid-cols-[1fr_360px]">
              <div className="flex flex-col gap-2.5 p-5 sm:p-7">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-[30px] font-extrabold leading-tight"><bdi>{s.name}</bdi></h1>
                  <Badge tone={s.open ? "neon" : "off"}>{s.open ? tr(["Ouvert", "مفتوح", "Open"], locale) : tr(["Fermé", "مغلق", "Closed"], locale)}</Badge>
                </div>
                <p className="text-[var(--nd-muted)]">{tr(KINDS[s.kind], locale)}{s.tagline && <> · <bdi>{s.tagline}</bdi></>}</p>
                <p className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-[14.5px] font-bold">
                  <span className="flex items-center gap-1.5"><Clock size={16} aria-hidden className="text-[var(--rj-orange,#ff7a3d)]" /><bdi>{s.prepMin}–{s.prepMax} min</bdi></span>
                  <span className="flex items-center gap-1.5"><Banknote size={16} aria-hidden className="text-[var(--nd-brand)]" />{tr(["Espèces à la réception", "نقدًا عند الاستلام", "Cash on arrival"], locale)}</span>
                  <button type="button" onClick={() => setInfo(true)} className="nd-link">{tr(["Horaires et contact", "الأوقات والاتصال", "Hours and contact"], locale)}</button>
                </p>
              </div>
              <DishPhoto src={s.cover} className={`h-44 w-full md:h-full ${s.open ? "" : "grayscale"}`} />
            </header>
            {!s.open && <p role="status" className="mb-5 rounded-xl bg-[#fff1e8] p-3.5 text-[14.5px] font-semibold text-[#b54708]">{tr(["Fermé pour le moment : vous pouvez parcourir la carte, pas commander.", "مغلق حاليًا: يمكنك تصفح القائمة دون الطلب.", "Closed right now: you can browse, not order."], locale)}</p>}
            <nav aria-label={tr(["Rubriques de la carte", "أقسام القائمة", "Menu sections"], locale)} className="sticky top-0 z-10 -mx-4 mb-6 flex gap-2 overflow-x-auto border-b border-[var(--nd-line)] bg-[var(--nd-bg)]/95 [scrollbar-width:none] px-4 py-3 backdrop-blur lg:mx-0 lg:px-0">
              {groups.map(([id, label]) => (
                <a key={id} href={`#${id}`} onClick={() => setActiveSec(id)} aria-current={currentSec === id ? "true" : undefined} className={`nd-chip shrink-0 border transition ${currentSec === id ? "!border-[var(--rj-neon,#2ef59a)] !bg-[var(--rj-neon,#2ef59a)] !text-[var(--rj-ink,#07131f)] shadow-sm" : "border-[var(--nd-line)] !bg-white hover:border-[var(--nd-brand)]"}`}>
                  <bdi>{label}</bdi>
                </a>
              ))}
            </nav>
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
              <div className="flex min-w-0 flex-col gap-9">
                {groups.map(([id, label, items]) => (
                  <section key={id} id={id} className="scroll-mt-20">
                    <div className="mb-3 flex items-baseline justify-between gap-2">
                      <h2 className="text-[22px] font-extrabold"><bdi>{label}</bdi></h2>
                      <span className="text-[13px] font-semibold text-[var(--nd-muted)]">{items.length}</span>
                    </div>
                    <ul className="grid gap-3.5 md:grid-cols-2">
                      {items.map(i => (
                        <li key={i.id}>
                          <button type="button" disabled={!i.available || !s.open} onClick={() => setDish(i)} className="nd-card group flex h-full w-full items-stretch gap-3 overflow-hidden p-3.5 text-start transition enabled:hover:border-[var(--nd-brand)] enabled:hover:shadow-sm disabled:cursor-default">
                            <span className="flex min-w-0 flex-1 flex-col">
                              <bdi className="text-[16px] font-extrabold leading-snug">{i.name}</bdi>
                              <bdi className="mt-1 line-clamp-2 text-[13.5px] text-[var(--nd-muted)]">{i.ingredients.join(", ")}</bdi>
                              <span className="mt-auto flex items-center justify-between gap-2 pt-3">
                                <span className="text-[15.5px] font-extrabold text-[var(--nd-brand)]">{i.available ? <bdi>{dt(i.price, locale)}</bdi> : <span className="text-[13px] text-[var(--nd-danger)]">{tr(["Épuisé", "نفد", "Sold out"], locale)}</span>}</span>
                                {i.available && s.open && <span aria-hidden className="grid size-8 place-items-center rounded-full bg-[var(--rj-neon,#2ef59a)] text-[var(--rj-ink,#07131f)] transition group-hover:scale-105"><Plus size={18} strokeWidth={2.5} /></span>}
                              </span>
                            </span>
                            <DishPhoto src={i.image} className={`size-28 shrink-0 rounded-xl ${i.available ? "" : "grayscale"}`} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
              <SideCart locale={locale} />
            </div>
            {credits.length > 0 && <details className="mt-10 text-[13px] text-[var(--nd-muted)]"><summary className="cursor-pointer font-semibold">{tr(["Photos d'illustration : auteurs et licences", "صور توضيحية: المؤلفون والتراخيص", "Illustrative photos: authors and licences"], locale)}</summary><ul className="mt-2 grid gap-1 sm:grid-cols-2" dir="ltr">{credits.map(i => { const [by, licence, url] = i.imageCredit!.split(" | "); return <li key={i.id}>{i.name} : <a href={url} target="_blank" rel="noreferrer" className="underline">{by}</a>, {licence}</li>; })}</ul></details>}
            <CartBar locale={locale} />
            {dish && <DishDialog store={s} dish={dish} locale={locale} onClose={() => setDish(null)} />}
            {info && <Modal title={s.name} onClose={() => setInfo(false)} locale={locale}><dl className="flex flex-col gap-2">{DAYS.map((d, n) => <div key={d[0]} className="flex justify-between"><dt>{tr(d, locale)}</dt><dd className="font-semibold" dir="ltr">{s.hours[n]?.join(" – ") ?? tr(["Fermé", "مغلق", "Closed"], locale)}</dd></div>)}</dl>{s.address && <p className="mt-4 border-t border-[var(--nd-line)] pt-4"><bdi>{s.address}</bdi></p>}{s.phone && <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="nd-link mt-2 flex items-center gap-2"><Phone size={16} aria-hidden /><bdi dir="ltr">{s.phone}</bdi></a>}</Modal>}
          </>
        );
      }}
    </Shell>
  );
}

function DishDialog({ store, dish, locale, onClose }: { store: StoreFull; dish: Dish; locale: Locale; onClose: () => void }) {
  const [quantity, setQuantity] = useState(1); const [chosen, setChosen] = useState<string[]>([]); const [removed, setRemoved] = useState<string[]>([]); const [note, setNote] = useState("");
  const groups = groupsFor(store.options, dish.section); const current = useDeliveryCart();
  const names = groups.flatMap(g => g.choices.filter(c => chosen.includes(`${g.id}:${c.id}`))); const unit = round3(dish.price + names.reduce((s, c) => s + c.price, 0));
  const missing = groups.find(g => g.choices.filter(c => chosen.includes(`${g.id}:${c.id}`)).length < g.min);
  const toggle = (g: (typeof groups)[number], id: string) => { const key = `${g.id}:${id}`; const mine = chosen.filter(k => k.startsWith(`${g.id}:`)); setChosen(chosen.includes(key) ? chosen.filter(k => k !== key) : g.max === 1 ? [...chosen.filter(k => !mine.includes(k)), key] : mine.length < g.max ? [...chosen, key] : chosen); };
  const add = () => {
    if (!current.stores.some(x => x.id === store.id) && current.stores.length >= DELIVERY_RULES.maxStores) { toast.error(tr([`${DELIVERY_RULES.maxStores} établissements au maximum par commande.`, `${DELIVERY_RULES.maxStores} محلات كحد أقصى لكل طلب.`, `${DELIVERY_RULES.maxStores} places at most per order.`], locale)); return; }
    try { resolveChoices(store.options, dish.section, chosen); } catch (e) { toast.error((e as Error).message); return; }
    cart.add({ itemId: dish.id, storeId: store.id, storeSlug: store.slug, storeName: store.name, kind: store.kind, point: store.point, name: dish.name, image: dish.image, unit, quantity, extras: chosen, extraNames: names.map(c => c.name), removed, note: note.trim() });
    toast.success(tr(["Ajouté au panier", "أضيف إلى السلة", "Added to basket"], locale)); onClose();
  };
  const row = "flex min-h-12 cursor-pointer items-center gap-3 border-b border-[var(--nd-line-soft)] py-2 last:border-0";
  return (
    <Modal title={dish.name} onClose={onClose} locale={locale} footer={<div className="flex items-center gap-3"><Stepper variant="dark" value={quantity} onChange={setQuantity} label={dish.name} locale={locale} /><button type="button" onClick={add} disabled={Boolean(missing)} className="nd-btn nd-btn--neon flex-1 rounded-xl !px-3">{missing ? tr([`Choisissez : ${missing.name}`, `اختر: ${missing.name}`, `Choose: ${missing.name}`], locale) : <>{tr(["Ajouter", "أضف", "Add"], locale)} · <bdi>{dt(round3(unit * quantity), locale)}</bdi></>}</button></div>}>
      <div className="mb-4 overflow-hidden rounded-2xl bg-[var(--rj-lime,#dcfce9)] p-2"><DishPhoto src={dish.image} className="h-52 w-full rounded-xl" /></div>
      <p className="text-[22px] font-extrabold text-[var(--nd-brand)]"><bdi>{dt(dish.price, locale)}</bdi></p>
      {groups.map(g => <fieldset key={g.id} className="mt-5"><legend className="flex w-full items-baseline justify-between gap-3"><span className="text-[17px] font-bold"><bdi>{g.name}</bdi></span><span className="text-[13px] text-[var(--nd-muted)]">{g.min ? tr(["Obligatoire", "إجباري", "Required"], locale) : tr([`Jusqu'à ${g.max}`, `إلى حد ${g.max}`, `Up to ${g.max}`], locale)}</span></legend>{g.choices.map(c => { const on = chosen.includes(`${g.id}:${c.id}`); const full = !on && g.max > 1 && chosen.filter(k => k.startsWith(`${g.id}:`)).length >= g.max; return <label key={c.id} className={`${row} ${full ? "opacity-45" : ""}`}><input type="checkbox" className="nd-check" checked={on} disabled={full} onChange={() => toggle(g, c.id)} /><bdi className="flex-1">{c.name}</bdi>{c.price > 0 && <bdi className="text-[14px] font-semibold">+ {dt(c.price, locale)}</bdi>}</label>; })}</fieldset>)}
      {dish.ingredients.length > 1 && <fieldset className="mt-5"><legend className="text-[17px] font-bold">{tr(["Ingrédients", "المكوّنات", "Ingredients"], locale)}</legend><p className="text-[13.5px] text-[var(--nd-muted)]">{tr(["Décochez ce que vous ne voulez pas.", "أزل العلامة عمّا لا تريده.", "Untick what you don't want."], locale)}</p>{dish.ingredients.map(x => <label key={x} className={row}><input type="checkbox" className="nd-check" checked={!removed.includes(x)} onChange={() => setRemoved(removed.includes(x) ? removed.filter(r => r !== x) : [...removed, x])} /><bdi className={removed.includes(x) ? "text-[var(--nd-muted)] line-through" : ""}>{x}</bdi></label>)}</fieldset>}
      <label className="mt-5 flex flex-col gap-1.5"><span className="nd-label">{tr(["Remarque pour la cuisine (facultatif)", "ملاحظة للمطبخ (اختياري)", "Note for the kitchen (optional)"], locale)}</span><textarea value={note} onChange={e => setNote(e.target.value)} maxLength={300} rows={2} className="nd-input h-auto py-2" /></label>
    </Modal>
  );
}

/* ------------------------------------ Panier ------------------------------------ */
export function DeliveryCart() {
  const c = useDeliveryCart(); const place = placeState.use(); const auth = useAuth(); const utils = trpc.useUtils(); const [, navigate] = useLocation(); const [pick, setPick] = useState(false);
  const order = trpc.delivery.place.useMutation({ onSuccess: r => { cart.clear(); void utils.delivery.orders.invalidate(); navigate(`/restaurants-et-cafes/suivi/${r.reference}`); }, onError: e => { toast.error(e.message); void utils.delivery.store.invalidate(); } });
  const ok = place && inZone(place); const fee = ok ? deliveryFee(place, c.stores.map(s => s.point)) : null; const total = round3(c.subtotal + (fee ?? 0));
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!place || order.isPending) return; const f = new FormData(e.currentTarget); order.mutate({ customerName: String(f.get("name")).trim(), phone: String(f.get("phone")).trim(), address: place.address, addressDetails: place.details || undefined, lat: place.lat, lng: place.lng, expectedTotal: total, lines: c.lines.map(l => ({ itemId: l.itemId, quantity: l.quantity, extras: l.extras, removed: l.removed, note: l.note || undefined })) }); };
  return (
    <Shell>
      {({ locale }) => (
        <>
          <Hero title={tr(["Votre commande", "طلبك", "Your order"], locale)} back={{ href: HOME.href, label: tr(["Ajouter d'autres plats", "أضف أطباقًا أخرى", "Add more dishes"], locale) }} />
          {!c.lines.length ? <div className={`${card} flex flex-col items-center gap-3 !p-10 text-center`}><ShoppingBasket size={32} aria-hidden className="text-[var(--nd-brand)]" /><p className="font-bold">{tr(["Votre panier est vide.", "سلتك فارغة.", "Your basket is empty."], locale)}</p><Link href="/restaurants-et-cafes" className="nd-btn">{tr(["Choisir un établissement", "اختر محلًا", "Choose a place"], locale)}</Link></div> : (
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_390px]">
              <section className="nd-cart-dark p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <h2 className="text-[18px] font-extrabold text-white">{tr(["Votre panier", "سلّتك", "Your basket"], locale)}</h2>
                  <span className="rounded-full bg-[var(--rj-neon,#2ef59a)] px-2.5 py-0.5 text-[12.5px] font-extrabold text-[var(--rj-ink,#07131f)]">{c.count}</span>
                </div>
                <Route dark stops={[
                  ...c.stores.map(s => ({
                    key: s.id,
                    icon: s.kind,
                    state: "now" as const,
                    title: <Link href={`/restaurants-et-cafes/${s.slug}`} className="text-white hover:text-[var(--rj-neon,#2ef59a)] hover:underline"><bdi>{s.name}</bdi></Link>,
                    children: (
                      <ul className="mt-2 divide-y divide-white/10">
                        {c.lines.filter(l => l.storeId === s.id).map(l => (
                          <li key={l.key} className="flex flex-wrap items-center gap-3 py-3">
                            <DishPhoto src={l.image} className="size-16 shrink-0 rounded-xl bg-white/10" />
                            <div className="min-w-[130px] flex-1">
                              <bdi className="font-bold text-white">{l.name}</bdi>
                              {l.extraNames.length > 0 && <p className="text-[13px] text-white/70">+ <bdi>{l.extraNames.join(", ")}</bdi></p>}
                              {l.removed.length > 0 && <p className="text-[13px] text-[#ff9b8a]">{tr(["Sans", "بدون", "No"], locale)} <bdi>{l.removed.join(", ")}</bdi></p>}
                              {l.note && <p className="text-[13px] italic text-white/65"><bdi>{l.note}</bdi></p>}
                              <p className="mt-0.5 font-extrabold text-[var(--rj-neon,#2ef59a)]"><bdi>{dt(round3(l.unit * l.quantity), locale)}</bdi></p>
                            </div>
                            <Stepper variant="dark" min={0} value={l.quantity} onChange={n => cart.setQuantity(l.key, n)} label={l.name} locale={locale} />
                          </li>
                        ))}
                      </ul>
                    ),
                  })),
                  {
                    key: "home",
                    icon: "home" as const,
                    state: ok ? "done" as const : "todo" as const,
                    title: place ? <bdi>{place.address}</bdi> : tr(["Votre adresse", "عنوانك", "Your address"], locale),
                    note: place?.details || undefined,
                    children: (
                      <>
                        <button type="button" onClick={() => setPick(true)} className="mt-1.5 inline-flex min-h-11 items-center font-bold text-[var(--rj-neon,#2ef59a)] hover:underline text-[14px]">
                          {place ? tr(["Changer l'adresse", "تغيير العنوان", "Change address"], locale) : tr(["Placer sur la carte", "حدّد على الخريطة", "Pin on the map"], locale)}
                        </button>
                        {place && !ok && <p role="alert" className="text-[14px] font-semibold text-[#ff9b8a]">{tr(["Cette adresse est hors zone.", "هذا العنوان خارج المنطقة.", "This address is out of area."], locale)}</p>}
                      </>
                    ),
                  },
                ]} />
              </section>
              <aside className={`${card} flex flex-col gap-4 rounded-[20px] p-5 sm:p-6 lg:sticky lg:top-4`}>
                <dl className="flex flex-col gap-2.5 text-[15px]">
                  <div className="flex justify-between"><dt className="text-[var(--nd-muted)]">{tr(["Plats", "الأطباق", "Dishes"], locale)}</dt><dd className="font-semibold"><bdi>{dt(c.subtotal, locale)}</bdi></dd></div>
                  <div className="flex justify-between"><dt className="text-[var(--nd-muted)]">{tr(["Livraison", "التوصيل", "Delivery"], locale)}{c.stores.length > 1 && <span className="block text-[13px]">{tr([`${c.stores.length} arrêts`, `${c.stores.length} محطات`, `${c.stores.length} stops`], locale)}</span>}</dt><dd className="font-semibold">{fee === null ? tr(["selon l'adresse", "حسب العنوان", "depends on address"], locale) : <bdi>{dt(fee, locale)}</bdi>}</dd></div>
                  <div className="flex justify-between border-t border-[var(--nd-line)] pt-3 text-[20px] font-extrabold"><dt>{tr(["Total", "المجموع", "Total"], locale)}</dt><dd className="text-[var(--nd-brand)]"><bdi>{dt(total, locale)}</bdi></dd></div>
                </dl>
                <p className="flex items-center gap-2.5 rounded-xl bg-[var(--rj-lime,#dcfce9)] p-3.5 text-[14px] font-semibold text-[var(--rj-forest,#123d2f)]"><Banknote size={19} aria-hidden className="shrink-0" />{tr(["Vous payez en espèces quand le livreur arrive.", "تدفع نقدًا عند وصول الموصّل.", "You pay cash when the courier arrives."], locale)}</p>
                {auth.loading ? <Skeleton h="h-24" /> : !auth.isAuthenticated ? <div className="flex flex-col gap-2"><p className="text-[14.5px]">{tr(["Un compte est nécessaire pour suivre votre commande. Votre panier est gardé.", "تحتاج إلى حساب لتتبع طلبك. سلتك محفوظة.", "You need an account to track your order. Your basket is kept."], locale)}</p><Link href="/inscription?next=/restaurants-et-cafes/panier" className="nd-btn nd-btn--neon rounded-xl">{tr(["Créer un compte", "إنشاء حساب", "Create an account"], locale)}</Link><Link href="/connexion?next=/restaurants-et-cafes/panier" className="nd-btn nd-btn--outline rounded-xl">{tr(["J'ai déjà un compte", "لدي حساب", "I have an account"], locale)}</Link></div> : (
                  <form onSubmit={submit} className="flex flex-col gap-3"><Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} maxLength={160} autoComplete="name" defaultValue={auth.user?.name ?? ""} className={inputCls} /></Label><Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" type="tel" required pattern="\+?[0-9 \(\)\-]{8,20}" autoComplete="tel" dir="ltr" className={inputCls} /></Label>
                    {ok ? <button disabled={order.isPending} className="nd-btn nd-btn--neon rounded-xl">{order.isPending ? "…" : tr(["Confirmer la commande", "تأكيد الطلب", "Confirm order"], locale)}</button> : <button type="button" onClick={() => setPick(true)} className="nd-btn nd-btn--ink rounded-xl">{tr(["Indiquer l'adresse", "حدّد العنوان", "Set the address"], locale)}</button>}</form>)}
              </aside>
            </div>)}
          {pick && <AddressDialog locale={locale} onClose={() => setPick(false)} />}
        </>
      )}
    </Shell>
  );
}

/* ------------------------------------ Suivi ------------------------------------ */
export function DeliveryTrack() {
  const [, params] = useRoute("/restaurants-et-cafes/suivi/:reference"); const reference = params?.reference ?? ""; const auth = useAuth(); const utils = trpc.useUtils();
  const query = trpc.delivery.track.useQuery({ reference }, { enabled: auth.isAuthenticated, retry: false, refetchInterval: q => (["delivered", "cancelled"].includes(q.state.data?.status ?? "") ? false : 8_000) });
  const done = () => void utils.delivery.track.invalidate(); const onError = (e: { message: string }) => { toast.error(e.message); };
  const cancel = trpc.delivery.cancel.useMutation({ onSuccess: done, onError }); const rate = trpc.delivery.rate.useMutation({ onSuccess: done, onError });
  return (
    <Shell>
      {({ locale }) => {
        if (!auth.loading && !auth.isAuthenticated) return <LoginPrompt locale={locale} />;
        if (auth.loading || query.isLoading) return <Skeleton />;
        const o = query.data; if (!o) return <><Hero title={tr(["Suivi", "التتبع", "Tracking"], locale)} back={{ href: "/restaurants-et-cafes/commandes", label: tr(["Mes livraisons", "طلبات التوصيل", "My deliveries"], locale) }} /><Empty text={tr(["Commande introuvable.", "الطلب غير موجود.", "Order not found."], locale)} /></>;
        const live = o.status !== "delivered" && o.status !== "cancelled"; const over = o.status === "cancelled"; const untouched = o.parts.every(p => p.status === "new" || p.status === "rejected") && (o.status === "placed" || o.status === "assigned");
        const pins = [{ id: 1, lat: o.lat, lng: o.lng, label: tr(["Chez vous", "عندك", "Your place"], locale) }, ...(o.courier?.point ? [{ id: 2, ...o.courier.point, label: o.courier.name }] : [])];
        const stepIndex = o.status === "placed" ? 1 : o.status === "assigned" ? 2 : o.status === "delivering" ? 3 : o.status === "delivered" ? 4 : 0;
        return (
          <>
            <Hero title={tr(ORDER_STATUS[o.status], locale)} intro={over && o.cancelReason ? o.cancelReason : undefined} back={{ href: "/restaurants-et-cafes/commandes", label: tr(["Mes livraisons", "طلبات التوصيل", "My deliveries"], locale) }} />
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
              <section className={`${card} rounded-[20px] p-5 sm:p-6`} aria-live="polite">
                <p className="mb-4 text-[14px] text-[var(--nd-muted)]"><span dir="ltr">{o.reference}</span> · {formatDate(o.createdAt, locale)}, {clock(o.createdAt, locale)}</p>
                {!over && (
                  <div className="mb-5">
                    <div className="grid grid-cols-4 gap-2" aria-hidden>
                      {[1, 2, 3, 4].map(n => (
                        <span key={n} className={`h-2 rounded-full transition ${n <= stepIndex ? "bg-[var(--rj-neon,#2ef59a)]" : "bg-[var(--nd-line)]"}`} />
                      ))}
                    </div>
                    {o.status === "delivering" && o.courier && (
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#e8f0ff] px-3.5 py-2.5 text-[14px] font-bold text-[var(--rj-blue,#1e6bff)]">
                        <Bike size={17} aria-hidden />
                        <bdi>{o.courier.name}</bdi> — {tr(["est en route vers vous", "في الطريق إليك", "is on the way to you"], locale)}
                      </p>
                    )}
                  </div>
                )}
                <Route stops={trackStops(o, locale)} />
              </section>
              <aside className="flex flex-col gap-5">
                {live && <div className={`${card} flex flex-col gap-3`}><TileMap locale={locale} className="h-60" pins={pins} selected={o.courier?.point ? 2 : null} />{o.courier && <p className="text-[13.5px] text-[var(--nd-muted)]">{o.courier.point && o.courier.seenAt ? <>{tr(["Position du livreur à", "موقع الموصّل على الساعة", "Courier position at"], locale)} {clock(o.courier.seenAt, locale)}</> : tr(["Le livreur ne partage pas encore sa position.", "لم يشارك الموصّل موقعه بعد.", "The courier is not sharing their position yet."], locale)}</p>}</div>}
                <div className={card}><p className="flex items-center justify-between text-[20px] font-extrabold"><span>{o.status === "delivered" ? tr(["Payé en espèces", "دُفع نقدًا", "Paid in cash"], locale) : tr(["À payer en espèces", "المبلغ نقدًا", "To pay in cash"], locale)}</span><bdi className="text-[var(--nd-brand)]">{dt(o.total, locale)}</bdi></p><p className="mt-1 text-[14px] text-[var(--nd-muted)]">{tr(["dont livraison", "منها التوصيل", "including delivery"], locale)} <bdi>{dt(o.deliveryFee, locale)}</bdi></p>
                  {untouched && <button type="button" disabled={cancel.isPending} onClick={() => { if (confirm(tr(["Annuler cette commande ?", "إلغاء هذا الطلب؟", "Cancel this order?"], locale))) cancel.mutate({ reference }); }} className="nd-btn nd-btn--m nd-btn--outline mt-4 w-full !border-[var(--nd-danger)] !text-[var(--nd-danger)]">{tr(["Annuler la commande", "إلغاء الطلب", "Cancel order"], locale)}</button>}</div>
                {o.status === "delivered" && <div className={card}><p className="font-bold">{o.rating ? tr(["Merci pour votre avis", "شكرًا على رأيك", "Thanks for your rating"], locale) : tr(["Comment était la livraison ?", "كيف كان التوصيل؟", "How was the delivery?"], locale)}</p><div className="mt-2 flex gap-1" dir="ltr">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" disabled={Boolean(o.rating) || rate.isPending} onClick={() => rate.mutate({ reference, rating: n })} aria-label={tr([`${n} sur 5`, `${n} من 5`, `${n} out of 5`], locale)} className="grid size-11 place-items-center text-[var(--nd-promo)]"><Star size={26} fill={o.rating && n <= o.rating ? "currentColor" : "none"} /></button>)}</div></div>}
              </aside>
            </div>
          </>
        );
      }}
    </Shell>
  );
}
function trackStops(o: Order, locale: Locale) {
  const over = o.status === "cancelled"; const c = o.courier; const call = (phone: string | null, label: string) => phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="nd-link inline-flex min-h-10 items-center gap-1.5 text-[14px]"><Phone size={15} aria-hidden />{label}</a>;
  return [
    ...o.parts.map(p => ({ key: p.id, icon: p.kind, title: <bdi>{p.storeName}</bdi>, state: p.status === "rejected" || over ? "bad" as const : p.status === "ready" || p.status === "collected" ? "done" as const : p.status === "accepted" ? "now" as const : "todo" as const, note: tr(PART_STATUS[p.status], locale), children: <><ul className="mt-1 text-[14px]">{p.lines.map(l => <li key={l.id}><span dir="ltr">{l.quantity} ×</span> <bdi>{l.name}</bdi>{l.extras.length > 0 && <span className="text-[var(--nd-muted)]"> + <bdi>{l.extras.join(", ")}</bdi></span>}{l.removed.length > 0 && <span className="text-[var(--nd-muted)]"> · {tr(["sans", "بدون", "no"], locale)} <bdi>{l.removed.join(", ")}</bdi></span>}</li>)}</ul>{!over && o.status !== "delivered" && call(p.storePhone, tr(["Appeler", "اتصال", "Call"], locale))}</> })),
    { key: "courier", icon: "courier" as const, title: c ? <bdi>{c.name}</bdi> : tr(["Livreur", "الموصّل", "Courier"], locale), state: over ? "bad" as const : o.status === "delivering" || o.status === "delivered" ? "done" as const : o.status === "assigned" ? "now" as const : "todo" as const, note: tr(o.status === "placed" ? ["Nous prévenons les livreurs disponibles.", "نُعلم الموصّلين المتاحين.", "We are alerting available couriers."] : o.status === "assigned" ? ["Récupère votre commande.", "يستلم طلبك.", "Collecting your order."] : o.status === "cancelled" ? ["Livraison annulée.", "أُلغي التوصيل.", "Delivery cancelled."] : ["A tout récupéré.", "استلم كل شيء.", "Has everything."], locale), children: c && o.status !== "delivered" && !over ? call(c.phone, tr(["Appeler le livreur", "اتصل بالموصّل", "Call the courier"], locale)) : undefined },
    { key: "home", icon: "home" as const, title: <bdi>{o.address}</bdi>, state: o.status === "delivered" ? "done" as const : o.status === "delivering" ? "now" as const : "todo" as const, note: o.deliveredAt ? <>{tr(["Livrée à", "سُلّمت على الساعة", "Delivered at"], locale)} {clock(o.deliveredAt, locale)}</> : o.addressDetails ?? undefined },
  ];
}

export function DeliveryOrders() {
  const [tab, setTab] = useState<"active" | "history" | "all">("all");
  const auth = useAuth(); const query = trpc.delivery.orders.useQuery(undefined, { enabled: auth.isAuthenticated });
  const list = query.data ?? [];
  const activeCount = list.filter(o => o.status !== "delivered" && o.status !== "cancelled").length;
  const shown = list.filter(o => tab === "all" ? true : tab === "active" ? (o.status !== "delivered" && o.status !== "cancelled") : (o.status === "delivered" || o.status === "cancelled"));
  return (
    <Shell>
      {({ locale }) => (
        <>
          <Hero title={tr(["Mes livraisons", "طلبات التوصيل", "My deliveries"], locale)} back={{ href: HOME.href, label: tr(HOME.label, locale) }} />
          {!auth.loading && !auth.isAuthenticated ? <LoginPrompt locale={locale} /> : auth.loading || query.isLoading ? <Skeleton h="h-48" /> : list.length ? (
            <div className="max-w-3xl">
              <div role="tablist" aria-label={tr(["Filtrer les livraisons", "تصفية الطلبات", "Filter deliveries"], locale)} className="mb-5 flex flex-wrap gap-2 border-b border-[var(--nd-line)] pb-3">
                {([["all", ["Toutes", "الكل", "All"], list.length], ["active", ["En cours", "جارية", "Ongoing"], activeCount], ["history", ["Historique", "السابقة", "History"], list.length - activeCount]] as const).map(([key, label, count]) => (
                  <button key={key} role="tab" type="button" aria-selected={tab === key} onClick={() => setTab(key)} className={`nd-chip gap-2 border transition ${tab === key ? "!border-[var(--rj-neon,#2ef59a)] !bg-[var(--rj-neon,#2ef59a)] !text-[var(--rj-ink,#07131f)] shadow-sm" : "border-[var(--nd-line)] !bg-white hover:border-[var(--nd-brand)]"}`}>
                    {tr(label as unknown as T3, locale)} <span className="rounded-full bg-black/10 px-2 py-0.5 text-[12px] font-bold">{count}</span>
                  </button>
                ))}
              </div>
              {shown.length ? (
                <ul className="flex flex-col gap-3">
                  {shown.map(o => (
                    <li key={o.id}>
                      <Link href={`/restaurants-et-cafes/suivi/${o.reference}`} className={`${card} flex flex-wrap items-center justify-between gap-3 p-4 transition hover:border-[var(--nd-brand)] hover:shadow-sm`}>
                        <span className="min-w-0">
                          <bdi className="block text-[16.5px] font-extrabold">{o.parts.map(p => p.storeName).join(" + ")}</bdi>
                          <span className="text-[13.5px] text-[var(--nd-muted)]">{formatDate(o.createdAt, locale)}, {clock(o.createdAt, locale)} · <span dir="ltr">{o.reference}</span></span>
                        </span>
                        <span className="flex items-center gap-3">
                          <bdi className="font-extrabold text-[var(--nd-brand)]">{dt(o.total, locale)}</bdi>
                          <Badge tone={o.status === "delivering" ? "neon" : orderTone(o.status)}>{tr(ORDER_STATUS[o.status], locale)}</Badge>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty text={tr(["Aucune commande dans cet onglet.", "لا توجد طلبات في هذا القسم.", "No orders in this tab."], locale)} />
              )}
            </div>
          ) : (
            <Empty text={query.isError ? tr(["Commandes indisponibles pour le moment.", "الطلبات غير متاحة حاليًا.", "Orders unavailable right now."], locale) : tr(["Aucune livraison pour le moment.", "لا توجد طلبات بعد.", "No deliveries yet."], locale)} />
          )}
        </>
      )}
    </Shell>
  );
}

/** Après l'inscription (`?adresse=1`), demande tout de suite la localisation. */
function AskAddress({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (new URLSearchParams(location.search).get("adresse") === "1" && !placeState.get()) setOpen(true); }, []);
  return open ? <AddressDialog locale={locale} onClose={() => { setOpen(false); history.replaceState(null, "", "/restaurants-et-cafes"); }} /> : null;
}
