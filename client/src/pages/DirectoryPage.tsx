import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, CheckCircle2, ExternalLink, MapPin, Send } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { BusinessCard, DataNotice, Footer, Header, useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { readFavorites, removeFavorite, type FavoriteItem } from "@/lib/favorites";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";

type Mode = "info" | "businesses" | "business-detail" | "offers" | "submission" | "account" | "admin";
type Copy = { title: string; intro: string; empty: string; eyebrow?: string };
type RouteConfig = { mode: Mode; copy: Record<Locale, Copy>; category?: string; query?: string; slug?: string };

const copy = (ar: Copy, fr: Copy, en: Copy): Record<Locale, Copy> => ({ ar, fr, en });

const staticPages: Record<string, RouteConfig> = {
  "/contact": { mode: "info", copy: copy(
    { title: "اتصل بنا", intro: "تواصل مع فريق رأس الجبل الرقمي واقترح تحسيناً أو شراكة محلية.", empty: "سننشر قنوات التواصل الرسمية قريباً." },
    { title: "Contact", intro: "Contactez l’équipe Ras Jebel Digital pour une suggestion ou un partenariat local.", empty: "Les canaux de contact officiels seront publiés prochainement." },
    { title: "Contact", intro: "Contact the Ras Jebel Digital team with a suggestion or local partnership idea.", empty: "Official contact channels will be published soon." },
  ) },
  "/mentions-legales": { mode: "info", copy: copy(
    { title: "المعلومات القانونية", intro: "معلومات الاستخدام وحماية البيانات في رأس الجبل الرقمي.", empty: "النص القانوني قيد المراجعة قبل النشر." },
    { title: "Mentions légales", intro: "Informations d’utilisation et protection des données de Ras Jebel Digital.", empty: "Le texte juridique est en cours de révision avant publication." },
    { title: "Legal notice", intro: "Usage and data-protection information for Ras Jebel Digital.", empty: "The legal text is under review before publication." },
  ) },
  "/a-propos": { mode: "info", copy: copy(
    { title: "من نحن", intro: "رأس الجبل الرقمي دليل محلي يساعد السكان والزوار على الوصول إلى المعلومات الموثوقة.", empty: "المحتوى التعريفي الكامل قيد الإعداد." },
    { title: "À propos", intro: "Ras Jebel Digital est un guide local pour accéder à une information utile et vérifiée.", empty: "La présentation complète est en préparation." },
    { title: "About Ras Jebel Digital", intro: "A local guide helping residents and visitors find useful, verified information.", empty: "The full presentation is being prepared." },
  ) },
};

function getRouteConfig(path: string): RouteConfig {
  if (staticPages[path]) return staticPages[path];
  if (path === "/offres") return { mode: "offers", copy: copy(
    { title: "العروض والكتالوجات", intro: "اكتشف العروض المؤرخة والكتالوجات المنشورة من التجار المحليين.", empty: "لا توجد عروض نشطة حالياً." },
    { title: "Offres et catalogues", intro: "Découvrez les offres datées et catalogues publiés par les commerces locaux.", empty: "Aucune offre active pour le moment." },
    { title: "Offers and catalogues", intro: "Discover dated offers and catalogues published by local businesses.", empty: "No active offers at the moment." },
  ) };

  const providerRoutes: Array<[string, string, string]> = [
    ["/beaute", "Beauté et bien-être", "Beauté"], ["/sante", "Santé et soins", "Santé"],
    ["/evenementiel", "Événementiel", "Événementiel"], ["/hebergement", "Hébergement local", "Hébergement"],
    ["/location-voitures", "Location de voitures", "Location"], ["/transport", "Transport local", "Transport"],
    ["/pro", "Professionnels locaux", "Professionnels"],
  ];
  const workflowRoutes = new Set(["/transport/alertes", "/transport/carte", "/emploi/publier", "/evenementiel/devis"]);
  const categoryLandingRoutes = new Set(["/beaute/coiffure", "/beaute/barber", "/sante/medecins", "/evenementiel/salles", "/evenementiel/prestataires", "/evenementiel/materiel", "/evenementiel/photographes", "/evenementiel/tenues", "/transport/chauffeur", "/transport/louages"]);
  const provider = providerRoutes.find(([prefix]) => !workflowRoutes.has(path) && (path === prefix || path.startsWith(`${prefix}/`)));
  if (provider) {
    const isDetail = path !== provider[0] && !categoryLandingRoutes.has(path) && !["/pro/fiche", "/pro/premium"].includes(path) && !path.endsWith("/devis");
    return { mode: isDetail ? "business-detail" : "businesses", category: provider[2], slug: isDetail ? decodeURIComponent(path.split("/").pop() ?? "") : undefined, copy: copy(
      { title: provider[1], intro: "اكتشف الأنشطة والخدمات المنشورة مع العنوان وطرق التواصل والمصدر.", empty: "لا توجد بيانات موثقة في هذه الفئة بعد." },
      { title: provider[1], intro: "Découvrez les activités et services publiés avec adresse, contact et source.", empty: "Aucune donnée vérifiée dans cette catégorie pour le moment." },
      { title: provider[1], intro: "Discover published businesses and services with address, contact details, and source.", empty: "No verified data is available in this category yet." },
    ) };
  }

  const dataPages: Array<[string, string]> = [
    ["/annonces", "Annonces locales"], ["/emploi", "Emploi local"], ["/evenements", "Événements à Ras Jebel"], ["/ateliers", "Ateliers et formations"], ["/culture", "Culture locale"], ["/transport/alertes", "Alertes transport"], ["/transport/carte", "Carte et itinéraires"], ["/emploi/publier", "Publier une offre d’emploi"], ["/evenementiel/devis", "Demander un devis événementiel"],
  ];
  const dataPage = dataPages.find(([route]) => path === route || path.startsWith(`${route}/`));
  if (dataPage) return { mode: "submission", copy: copy(
    { title: dataPage[1], intro: "توفر هذه المساحة نقطة انطلاق واضحة للمعلومات المحلية دون عرض بيانات غير مؤكدة.", empty: "سيتم تفعيل هذا التدفق عند توفر مصدر البيانات أو قواعد النشر المناسبة." },
    { title: dataPage[1], intro: "Cette section prépare un parcours clair sans afficher de données non vérifiées.", empty: "Le parcours sera activé dès qu’une source ou une règle de publication sera disponible." },
    { title: dataPage[1], intro: "This section provides a clear starting point without displaying unverified data.", empty: "The workflow will be enabled when an approved data source or publishing rule is available." },
  ) };

  if (path === "/compte" || path === "/compte/favoris") return { mode: "account", copy: copy(
    { title: path.endsWith("favoris") ? "المفضلة" : "حسابي", intro: "إدارة تفضيلاتك وعملياتك في رأس الجبل الرقمي.", empty: "سجّل الدخول لعرض بيانات الحساب والمفضلة المحفوظة." },
    { title: path.endsWith("favoris") ? "Favoris" : "Mon compte", intro: "Gérez vos préférences et vos activités sur Ras Jebel Digital.", empty: "Connectez-vous pour afficher votre compte et vos favoris sauvegardés." },
    { title: path.endsWith("favoris") ? "Favorites" : "My account", intro: "Manage your preferences and activity on Ras Jebel Digital.", empty: "Sign in to view your account and saved favorites." },
  ) };

  if (path === "/admin" || path === "/admin/donnees") return { mode: "admin", copy: copy(
    { title: "الإدارة والبيانات", intro: "مساحة الإدارة لمراجعة المحتوى والبيانات المنشورة.", empty: "تتطلب هذه المساحة صلاحية إدارية وتدفقات مراجعة مفعّلة." },
    { title: "Administration et données", intro: "Espace d’administration pour contrôler les contenus et données publiés.", empty: "Cet espace nécessite un rôle administrateur et des workflows de modération actifs." },
    { title: "Administration and data", intro: "Administration space for reviewing published content and data.", empty: "This area requires an administrator role and active moderation workflows." },
  ) };

  return { mode: "info", copy: copy(
    { title: "رأس الجبل الرقمي", intro: "دليل محلي للمعلومات والخدمات الموثوقة.", empty: "هذه الصفحة قيد الإعداد." },
    { title: "Ras Jebel Digital", intro: "Un guide local pour des informations et services vérifiés.", empty: "Cette page est en préparation." },
    { title: "Ras Jebel Digital", intro: "A local guide for verified information and services.", empty: "This page is being prepared." },
  ) };
}

function NewsForm({ locale }: { locale: Locale }) {
  const [submitted, setSubmitted] = useState(false);
  const mutation = trpc.catalog.submitNews.useMutation({ onSuccess: () => setSubmitted(true) });
  const labels = { ar: ["اقترح خبراً", "عنوان الخبر", "ملخص الخبر", "رابط المصدر", "إرسال للمراجعة"], fr: ["Proposer une actu", "Titre", "Résumé", "Lien de la source", "Envoyer pour validation"], en: ["Suggest news", "Title", "Summary", "Source URL", "Submit for review"] }[locale];
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = new FormData(event.currentTarget); const sourceUrl = String(form.get("sourceUrl")); mutation.mutate({ sourceName: "Community", sourceUrl, network: "Web", title: String(form.get("title")), summary: String(form.get("summary")), mediaType: "none", mediaUrl: "", originalPostUrl: sourceUrl }); };
  if (submitted) return <p className="rounded-xl bg-emerald-50 p-4 text-emerald-800">{locale === "ar" ? "تم إرسال الخبر للمراجعة." : locale === "fr" ? "Actualité envoyée pour validation." : "News submitted for review."}</p>;
  return <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-[#dee2d6] bg-white p-5"><h2 className="text-xl font-bold">{labels[0]}</h2><input required name="title" placeholder={labels[1]} className="h-11 rounded-lg border px-3" /><textarea required name="summary" placeholder={labels[2]} className="min-h-24 rounded-lg border p-3" /><input required type="url" name="sourceUrl" placeholder={labels[3]} className="h-11 rounded-lg border px-3" /><button disabled={mutation.isPending} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0c1514] px-4 font-bold text-white"><Send size={16} />{labels[4]}</button></form>;
}

function Offers({ locale, t }: { locale: Locale; t: any }) {
  const result = trpc.catalog.bonsPlans.useQuery();
  const items = result.data?.items ?? [];
  return <section className="grid gap-4 sm:grid-cols-2">{items.map((item: any) => <article key={item.slug} className="rounded-2xl border border-[#dee2d6] bg-white p-5 shadow-sm">{item.image && <img src={item.image} alt="" className="mb-4 h-40 w-full rounded-xl object-cover" loading="lazy" />}<p className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff6b35]">{item.category}</p><h2 className="mt-2 text-xl font-black">{item.title}</h2><p className="mt-2 text-sm leading-6 text-[#5e6670]">{item.description}</p><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><strong className="text-[#004e89]">{item.discountedPrice || item.originalPrice || "Voir l’offre"}</strong><Link href={`/offres/${item.slug}`} className="inline-flex items-center gap-2 rounded-full bg-[#004e89] px-4 py-2 text-sm font-bold text-white">{t.viewDetails}<ArrowUpRight size={14} /></Link></div></article>)}{!result.isLoading && !items.length && <div className="empty-state sm:col-span-2"><p>{locale === "ar" ? "لا توجد عروض منشورة حالياً." : locale === "fr" ? "Aucune offre publiée pour le moment." : "No published offers at the moment."}</p></div>}</section>;
}

function FavoritesPanel({ locale }: { locale: Locale }) {
  const [items, setItems] = useState<FavoriteItem[]>(() => readFavorites());
  useEffect(() => {
    const refresh = () => setItems(readFavorites());
    window.addEventListener("rj-favorites-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("rj-favorites-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  if (!items.length) return <div className="empty-state"><HeartIcon /><p>{locale === "ar" ? "لم تحفظ أي عنصر بعد." : locale === "fr" ? "Vous n’avez encore enregistré aucun élément." : "You have not saved anything yet."}</p><Link href="/commerces" className="font-bold text-[#004e89]">{locale === "ar" ? "استكشف الأنشطة" : locale === "fr" ? "Explorer les commerces" : "Explore businesses"}</Link></div>;
  return <div className="grid gap-4 sm:grid-cols-2">{items.map((item) => <article key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-4 rounded-2xl border border-[#dee2d6] bg-white p-4"><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#ff6b35]">{item.kind === "business" ? (locale === "fr" ? "Commerce" : locale === "ar" ? "نشاط" : "Business") : (locale === "fr" ? "Produit" : locale === "ar" ? "منتج" : "Product")}</p><h2 className="mt-1 truncate font-black">{item.name}</h2><p className="mt-1 truncate text-sm text-[#5e6670]">{item.category || item.storeName || ""}</p></div><div className="flex shrink-0 items-center gap-2"><Link href={item.kind === "business" ? `/commerces/${item.slug}` : `/produits/${item.slug}`} className="rounded-full bg-[#004e89] px-3 py-2 text-xs font-bold text-white">{locale === "fr" ? "Voir" : locale === "ar" ? "عرض" : "View"}</Link><button type="button" onClick={() => setItems(removeFavorite(item.kind, item.id))} className="rounded-full border px-3 py-2 text-xs font-bold text-[#5e6670]">{locale === "fr" ? "Retirer" : locale === "ar" ? "حذف" : "Remove"}</button></div></article>)}</div>;
}

function HeartIcon() {
  return <span className="text-3xl text-[#ff6b35]" aria-hidden="true">♡</span>;
}

function AdminPanel({ locale, page, t, setLocale }: { locale: Locale; page: Copy; t: any; setLocale: (locale: Locale) => void }) {
  const auth = useAuth();
  const isAdmin = auth.user?.role === "admin";
  const text = locale === "ar" ? {
    login: "تسجيل الدخول للإدارة", loading: "جاري التحقق من الحساب…", forbidden: "هذا الحساب ليس لديه صلاحية الإدارة.", help: "سجّل الدخول بالحساب الصحيح أو اطلب من مدير قاعدة البيانات منح حسابك role = admin.", dashboard: "لوحة الإدارة", news: "مراجعة الأخبار", projects: "مراجعة المشاريع", reservations: "مراجعة الحجوزات", data: "بيانات الإدارة", logout: "تسجيل الخروج",
  } : locale === "fr" ? {
    login: "Se connecter pour administrer", loading: "Vérification du compte…", forbidden: "Ce compte n’a pas les droits administrateur.", help: "Connectez-vous avec le bon compte ou demandez à l’administrateur de définir role = admin.", dashboard: "Tableau de bord", news: "Modérer les actualités", projects: "Modérer les projets", reservations: "Gérer les réservations", data: "Données d’administration", logout: "Se déconnecter",
  } : {
    login: "Sign in for administration", loading: "Checking your account…", forbidden: "This account does not have administrator access.", help: "Sign in with the correct account or ask the database administrator to set role = admin.", dashboard: "Admin dashboard", news: "Review news", projects: "Review projects", reservations: "Manage reservations", data: "Administration data", logout: "Sign out",
  };
  return <div className="min-h-screen bg-[#f8fafc] text-[#0c1514]"><Header locale={locale} setLocale={setLocale} t={t} /><main className="container py-10 lg:py-14"><div className="mb-8 border-b border-[#dee2d6] pb-8"><p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-[#ff6b35]">RAS JEBEL DIGITAL</p><h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{page.title}</h1><p className="mt-4 text-lg leading-8 text-[#5e6670]">{page.intro}</p></div>{auth.loading ? <div className="rounded-2xl border border-[#dee2d6] bg-white p-8 text-center text-[#5e6670]">{text.loading}</div> : !auth.user ? <div className="rounded-2xl border border-[#dee2d6] bg-white p-8 text-center"><h2 className="text-xl font-black">{locale === "ar" ? "يلزم تسجيل الدخول" : locale === "fr" ? "Connexion requise" : "Sign-in required"}</h2><p className="mx-auto mt-3 max-w-xl leading-7 text-[#5e6670]">{text.help}</p><button type="button" onClick={() => startLogin()} className="mt-6 rounded-full bg-[#004e89] px-5 py-3 text-sm font-bold text-white">{text.login}</button></div> : !isAdmin ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center"><h2 className="text-xl font-black text-amber-950">{text.forbidden}</h2><p className="mx-auto mt-3 max-w-xl leading-7 text-amber-900">{text.help}</p><button type="button" onClick={() => auth.logout()} className="mt-6 rounded-full border border-amber-300 px-5 py-3 text-sm font-bold text-amber-950">{text.logout}</button></div> : <section><div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"><strong>{text.dashboard}</strong><p className="mt-1 text-sm">{auth.user.name || auth.user.email}</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[["/admin/actualites", text.news], ["/admin/projets", text.projects], ["/admin/reservations", text.reservations], ["/admin/donnees", text.data]].map(([href, label]) => <Link key={href} href={href} className="rounded-2xl border border-[#dee2d6] bg-white p-5 font-bold shadow-sm transition hover:-translate-y-0.5 hover:border-[#004e89]"><span>{label}</span><ArrowUpRight size={16} className="mt-4 text-[#004e89]" /></Link>)}</div></section>}</main><Footer t={t} locale={locale} /></div>;
}

export default function DirectoryPage() {
  const [location] = useLocation(); const search = useSearch(); const { locale, setLocale, t } = useLocale(); const path = location.split("?")[0]; const config = useMemo(() => getRouteConfig(path), [path]); const page = config.copy[locale]; const params = useMemo(() => new URLSearchParams(search), [search]); const q = params.get("q") ?? "";
  const businesses = trpc.catalog.businesses.useQuery({ q: q || config.query, category: config.category, page: 1, pageSize: 12, sort: "name" }, { enabled: config.mode === "businesses" });
  const detail = trpc.catalog.businessBySlug.useQuery({ slug: config.slug ?? "" }, { enabled: config.mode === "business-detail" && Boolean(config.slug) });
  const backLabel = locale === "ar" ? "العودة للرئيسية" : locale === "fr" ? "Retour à l’accueil" : "Back home";
  const resultItems = businesses.data?.items ?? [];
  if (config.mode === "account" && path === "/compte/favoris") return <div className="min-h-screen bg-[#f8fafc] text-[#0c1514]"><Header locale={locale} setLocale={setLocale} t={t} /><main className="container py-10 lg:py-14"><div className="mb-8 border-b border-[#dee2d6] pb-8"><p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-[#ff6b35]">RAS JEBEL DIGITAL</p><h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{page.title}</h1><p className="mt-4 text-lg leading-8 text-[#5e6670]">{page.intro}</p></div><FavoritesPanel locale={locale} /></main><Footer t={t} locale={locale} /></div>;
  if (config.mode === "admin") return <AdminPanel locale={locale} page={page} t={t} setLocale={setLocale} />;

  return <div className="min-h-screen bg-[#f8fafc] text-[#0c1514]"><Header locale={locale} setLocale={setLocale} t={t} /><main className="container py-10 lg:py-14"><div className="mb-8 flex flex-col justify-between gap-5 border-b border-[#dee2d6] pb-8 lg:flex-row lg:items-end"><div className="max-w-3xl"><p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-[#ff6b35]">{page.eyebrow ?? "RAS JEBEL DIGITAL"}</p><h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{page.title}</h1><p className="mt-4 text-lg leading-8 text-[#5e6670]">{page.intro}</p></div>{config.mode === "businesses" && <Link href="/pro/inscription" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#004e89] px-5 text-sm font-bold text-white"><Send size={15} />{locale === "ar" ? "أضف نشاطاً" : locale === "fr" ? "Ajouter un commerce" : "Add a business"}</Link>}</div>
    {config.mode === "offers" ? <Offers locale={locale} t={t} /> : config.mode === "businesses" ? <section>{businesses.data?.available === false || businesses.isError ? <DataNotice text={locale === "ar" ? "البيانات غير متاحة مؤقتاً." : locale === "fr" ? "Les données sont momentanément indisponibles." : "Data is temporarily unavailable."} /> : null}{businesses.isLoading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200" />)}</div> : resultItems.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{resultItems.map((item: any) => <BusinessCard key={item.id} item={item} t={t} locale={locale} />)}</div> : <div className="empty-state"><CheckCircle2 className="text-[#004e89]" /><p>{page.empty}</p></div>}<div className="mt-6 flex items-center justify-between text-sm text-[#5e6670]"><span>{businesses.data?.total ?? 0} {locale === "fr" ? "résultat(s)" : locale === "ar" ? "نتيجة" : "results"}</span><Link href="/commerces" className="font-bold text-[#004e89]">{locale === "ar" ? "تصفح كل الأنشطة" : locale === "fr" ? "Voir tous les commerces" : "Browse all businesses"}<ArrowUpRight size={14} className="ms-1 inline" /></Link></div></section> : config.mode === "business-detail" ? <BusinessDetail config={config} detail={detail} locale={locale} /> : <section className="grid gap-6 lg:grid-cols-[1fr_380px]"><div className="rounded-2xl border border-[#dee2d6] bg-white p-7"><div className="flex items-start gap-3"><CheckCircle2 className="mt-1 text-[#004e89]" /><div><h2 className="text-xl font-bold">{page.empty}</h2><p className="mt-2 leading-7 text-[#5e6670]">{locale === "ar" ? "نوضح حالة هذه الوظيفة بدلاً من عرض معلومات غير مؤكدة." : locale === "fr" ? "Nous indiquons clairement l’état de ce parcours au lieu d’afficher des informations non vérifiées." : "We show the current state clearly instead of displaying unverified information."}</p></div></div><Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#004e89]"><ArrowLeft size={15} />{backLabel}</Link></div>{path === "/actualites" && <NewsForm locale={locale} />}</section>}</main><Footer t={t} locale={locale} /></div>;
}

function BusinessDetail({ config, detail, locale }: { config: RouteConfig; detail: any; locale: Locale }) {
  const item = detail.data?.item ?? detail.data;
  if (detail.isLoading) return <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />;
  if (detail.isError || !item) return <div className="empty-state"><p>{config.copy[locale].empty}</p><Link href="/commerces" className="font-bold text-[#004e89]">{locale === "fr" ? "Retour aux commerces" : locale === "ar" ? "العودة إلى الأنشطة" : "Back to businesses"}</Link></div>;
  return <article className="grid gap-7 overflow-hidden rounded-3xl border border-[#dee2d6] bg-white p-6 shadow-sm lg:grid-cols-[1.1fr_1fr]"><div className="min-h-64 rounded-2xl bg-[#e7f0ed] p-8"><span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#004e89]">{item.category}</span><h2 className="mt-5 text-3xl font-black">{item.name}</h2><p className="mt-4 flex items-start gap-2 text-sm leading-6 text-[#5e6670]"><MapPin size={16} className="mt-1 shrink-0 text-[#ff6b35]" />{item.address || (locale === "fr" ? "Adresse non renseignée" : locale === "ar" ? "العنوان غير متوفر" : "Address not provided")}</p></div><div className="flex flex-col justify-center"><p className="leading-7 text-[#5e6670]">{item.description || config.copy[locale].intro}</p><div className="mt-6 flex flex-wrap gap-3">{item.phone && <a href={`tel:${item.phone}`} className="rounded-full bg-[#004e89] px-4 py-2.5 text-sm font-bold text-white">{locale === "fr" ? "Appeler" : locale === "ar" ? "اتصل" : "Call"}</a>}{item.website && <a href={item.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold"><ExternalLink size={15} />{locale === "fr" ? "Site web" : locale === "ar" ? "الموقع" : "Website"}</a>}</div><p className="mt-6 text-xs text-[#7a8790]">{locale === "fr" ? "Source : données publiées et vérifiées par Ras Jebel Digital." : locale === "ar" ? "المصدر: بيانات منشورة ومراجعة من رأس الجبل الرقمي." : "Source: data published and verified by Ras Jebel Digital."}</p></div></article>;
}
