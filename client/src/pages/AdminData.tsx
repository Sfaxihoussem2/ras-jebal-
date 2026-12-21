import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Database, FileText, FolderGit2, Calendar, ShieldAlert, CheckCircle2, RefreshCw } from "lucide-react";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";

export default function AdminData() {
  const { locale, setLocale, t } = useLocale();
  const auth = useAuth();
  const stats = trpc.catalog.stats.useQuery();

  const isAdmin = auth.user?.role === "admin";

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0c1514]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      <main className="container py-10 lg:py-14">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#dee2d6] pb-8 md:flex-row md:items-center">
          <div>
            <Link href="/admin" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[#5e6670]">
              <ArrowLeft size={16} /> Administration
            </Link>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#ff6b35]">RAS JEBEL DIGITAL</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight md:text-5xl">
              {locale === "ar" ? "إدارة البيانات والنظام" : locale === "fr" ? "Administration et données" : "Data & System Administration"}
            </h1>
            <p className="mt-3 text-lg text-[#5e6670]">
              {locale === "ar" ? "متابعة إحصائيات قاعدة البيانات ومحتوى المنصة." : locale === "fr" ? "Suivi des statistiques de la base de données et du contenu de la plateforme." : "Monitor database statistics and platform content."}
            </p>
          </div>

          <button
            onClick={() => stats.refetch()}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[#dee2d6] bg-white px-5 text-sm font-bold shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw size={15} className={stats.isFetching ? "animate-spin" : ""} />
            {locale === "ar" ? "تحديث البيانات" : locale === "fr" ? "Actualiser" : "Refresh"}
          </button>
        </div>

        {auth.loading ? (
          <div className="rounded-2xl border border-[#dee2d6] bg-white p-8 text-center text-[#5e6670]">
            {locale === "ar" ? "جاري التحقق من الصلاحيات..." : locale === "fr" ? "Vérification des droits..." : "Checking permissions..."}
          </div>
        ) : !auth.user ? (
          <div className="rounded-2xl border border-[#dee2d6] bg-white p-10 text-center shadow-sm">
            <ShieldAlert size={48} className="mx-auto text-amber-600" />
            <h2 className="mt-4 text-2xl font-black">
              {locale === "ar" ? "يلزم تسجيل الدخول" : locale === "fr" ? "Connexion requise" : "Sign-in required"}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-slate-600">
              {locale === "ar" ? "يجب تسجيل الدخول بحساب مشرف للوصول إلى هذه الصفحة." : locale === "fr" ? "Vous devez vous connecter avec un compte administrateur pour accéder à cette page." : "You must sign in with an administrator account to access this page."}
            </p>
            <button
              type="button"
              onClick={() => startLogin()}
              className="mt-6 rounded-full bg-[#004e89] px-6 py-3 text-sm font-bold text-white shadow"
            >
              {locale === "ar" ? "تسجيل الدخول" : locale === "fr" ? "Se connecter" : "Sign in"}
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-10 text-center">
            <ShieldAlert size={48} className="mx-auto text-rose-600" />
            <h2 className="mt-4 text-2xl font-black text-rose-950">
              {locale === "ar" ? "صلاحيات مرفوضة" : locale === "fr" ? "Accès refusé" : "Access Denied"}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-rose-900">
              {locale === "ar" ? "هذا الحساب ليس لديه صلاحية الإدارة (role = admin)." : locale === "fr" ? "Ce compte ne dispose pas des privilèges administrateur (role = admin)." : "This account does not have administrator privileges (role = admin)."}
            </p>
          </div>
        ) : (
          <div className="grid gap-8">
            {/* Quick Navigation Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link href="/admin/actualites" className="flex items-center justify-between rounded-2xl border border-[#dee2d6] bg-white p-5 shadow-sm transition hover:border-[#004e89] hover:shadow">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-[#ff6b35]">
                    <FileText size={22} />
                  </div>
                  <div>
                    <h3 className="font-extrabold">{locale === "ar" ? "الأخبار" : locale === "fr" ? "Actualités" : "News"}</h3>
                    <p className="text-xs text-slate-500">{locale === "ar" ? "مراجعة المقالات" : locale === "fr" ? "Modérer les actus" : "Moderate news"}</p>
                  </div>
                </div>
              </Link>

              <Link href="/admin/projets" className="flex items-center justify-between rounded-2xl border border-[#dee2d6] bg-white p-5 shadow-sm transition hover:border-[#004e89] hover:shadow">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#004e89]">
                    <FolderGit2 size={22} />
                  </div>
                  <div>
                    <h3 className="font-extrabold">{locale === "ar" ? "المشاريع" : locale === "fr" ? "Projets" : "Projects"}</h3>
                    <p className="text-xs text-slate-500">{locale === "ar" ? "إدارة المبادرات" : locale === "fr" ? "Gérer les projets" : "Manage projects"}</p>
                  </div>
                </div>
              </Link>

              <Link href="/admin/reservations" className="flex items-center justify-between rounded-2xl border border-[#dee2d6] bg-white p-5 shadow-sm transition hover:border-[#004e89] hover:shadow">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Calendar size={22} />
                  </div>
                  <div>
                    <h3 className="font-extrabold">{locale === "ar" ? "الحجوزات" : locale === "fr" ? "Réservations" : "Reservations"}</h3>
                    <p className="text-xs text-slate-500">{locale === "ar" ? "متابعة الحجوزات" : locale === "fr" ? "Suivi des réservations" : "Track bookings"}</p>
                  </div>
                </div>
              </Link>

              <Link href="/admin/donnees" className="flex items-center justify-between rounded-2xl border-2 border-[#004e89] bg-[#004e89]/5 p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#004e89] text-white">
                    <Database size={22} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-[#004e89]">{locale === "ar" ? "البيانات والنظام" : locale === "fr" ? "Données & Système" : "Data & System"}</h3>
                    <p className="text-xs text-[#004e89]/70">{locale === "ar" ? "الحالة والإحصائيات" : locale === "fr" ? "État et stats" : "Status & stats"}</p>
                  </div>
                </div>
              </Link>
            </div>

            {/* Database & Catalog Statistics */}
            <section className="rounded-3xl border border-[#dee2d6] bg-white p-8 shadow-sm">
              <div className="flex items-center justify-between border-b pb-6">
                <div className="flex items-center gap-3">
                  <Database className="text-[#004e89]" size={28} />
                  <div>
                    <h2 className="text-2xl font-black">
                      {locale === "ar" ? "إحصائيات قاعدة البيانات" : locale === "fr" ? "Statistiques de la base de données" : "Database Statistics"}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {locale === "ar" ? "البيانات الحية المسجلة في النظام" : locale === "fr" ? "Données en direct enregistrées dans le système" : "Live data recorded in the system"}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <CheckCircle2 size={14} />
                  {stats.data?.available ? (locale === "ar" ? "متصل بقاعدة البيانات" : locale === "fr" ? "Connecté à la BD" : "Database Connected") : (locale === "ar" ? "وضع عدم الاتصال" : locale === "fr" ? "Mode hors-ligne" : "Offline Mode")}
                </span>
              </div>

              {stats.isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mt-6">
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-100" />
                  ))}
                </div>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="rounded-2xl border bg-slate-50 p-5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {locale === "ar" ? "المحلات" : locale === "fr" ? "Commerces" : "Businesses"}
                    </span>
                    <p className="mt-2 text-4xl font-black text-[#004e89]">{stats.data?.businesses ?? 0}</p>
                  </div>

                  <div className="rounded-2xl border bg-slate-50 p-5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {locale === "ar" ? "المنتجات" : locale === "fr" ? "Produits" : "Products"}
                    </span>
                    <p className="mt-2 text-4xl font-black text-[#ff6b35]">{stats.data?.products ?? 0}</p>
                  </div>

                  <div className="rounded-2xl border bg-slate-50 p-5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {locale === "ar" ? "الخدمات" : locale === "fr" ? "Services" : "Services"}
                    </span>
                    <p className="mt-2 text-4xl font-black text-emerald-700">{stats.data?.services ?? 0}</p>
                  </div>

                  <div className="rounded-2xl border bg-slate-50 p-5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {locale === "ar" ? "الكتالوغات" : locale === "fr" ? "Catalogues" : "Catalogues"}
                    </span>
                    <p className="mt-2 text-4xl font-black text-purple-700">{stats.data?.catalogues ?? 0}</p>
                  </div>

                  <div className="rounded-2xl border bg-slate-50 p-5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {locale === "ar" ? "التصنيفات" : locale === "fr" ? "Catégories" : "Categories"}
                    </span>
                    <p className="mt-2 text-4xl font-black text-slate-700">{stats.data?.categories ?? 0}</p>
                  </div>
                </div>
              )}

              <div className="mt-8 rounded-2xl bg-amber-50 border border-amber-200 p-5 text-amber-900 text-sm">
                <strong>{locale === "ar" ? "ملاحظة إدارية:" : locale === "fr" ? "Note administrative :" : "Admin Note:"}</strong>{" "}
                {locale === "ar" ? "يتم تخزين جميع البيانات بأمان في قاعدة بيانات MySQL عبر Drizzle ORM." : locale === "fr" ? "Toutes les données sont stockées en toute sécurité dans la base MySQL via Drizzle ORM." : "All data is securely stored in the MySQL database via Drizzle ORM."}
              </div>
            </section>
          </div>
        )}
      </main>

      <Footer t={t} locale={locale} />
    </div>
  );
}
