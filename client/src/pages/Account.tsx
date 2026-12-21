import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr, verticalByKey } from "@/lib/verticals";
import { Empty, Hero, LoginPrompt, Shell, btnGhost, btnPrimary, card, formatDate } from "./directory/shared";

export function AccountPage() {
  const auth = useAuth();
  const requests = trpc.requests.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const entries = trpc.directory.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const remove = trpc.directory.remove.useMutation({ onSuccess: r => { utils.directory.mine.invalidate(); toast.success(r.deleted ? "Fiche supprimée." : "Fiche retirée du site (l'historique est conservé)."); }, onError: e => toast.error(e.message) });
  const unread = trpc.account.unreadCount.useQuery(undefined, { enabled: auth.isAuthenticated, refetchInterval: 60_000 });
  const user = auth.user;
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Mon compte", "حسابي", "My account"], locale)} intro={tr(["Connexion, profil, favoris, alertes, demandes et annonces.", "الدخول والملف والمفضلة والتنبيهات والطلبات والإعلانات.", "Sign-in, profile, favourites, alerts, requests and listings."], locale)} />
          {!user ? <LoginPrompt locale={locale} /> : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
              <aside className={`${card} grid content-start gap-3`}>
                <h2 className="text-xl font-extrabold">{user.name || "—"}</h2>
                <p className="text-sm text-slate-600">{user.email ?? ""}</p>
                <span className="w-fit rounded-full bg-[#f1f7f2] px-3 py-1 text-xs font-bold uppercase">{user.role}</span>
                <Link href="/compte/notifications" className={btnGhost}>{tr(["Notifications", "الإشعارات", "Notifications"], locale)}{!!unread.data && <span className="ms-2 rounded-full bg-[#ff6b35] px-2 py-0.5 text-xs text-white">{unread.data}</span>}</Link>
                <Link href="/compte/favoris" className={btnGhost}>{tr(["Favoris sauvegardés", "المفضلة", "Saved favourites"], locale)}</Link>
                <Link href="/compte/alertes" className={btnGhost}>{tr(["Alertes", "التنبيهات", "Alerts"], locale)}</Link>
                <Link href="/compte/rendez-vous" className={btnGhost}>{tr(["Mes rendez-vous", "مواعيدي", "My appointments"], locale)}</Link>
                <Link href="/compte/reservations" className={btnGhost}>{tr(["Mes réservations", "حجوزاتي", "My reservations"], locale)}</Link>
                <Link href="/compte/projets" className={btnGhost}>{tr(["Mes projets", "مشاريعي", "My projects"], locale)}</Link>
                <Link href="/commandes" className={btnGhost}>{tr(["Mes commandes", "طلباتي", "My orders"], locale)}</Link>
                {(user.role === "pro" || user.role === "admin") && <Link href="/pro" className={btnGhost}>{tr(["Espace pro", "فضاء المحترفين", "Pro space"], locale)}</Link>}
                {(user.role === "moderator" || user.role === "admin") && <Link href="/admin" className={btnGhost}>Administration</Link>}
                <button className={btnPrimary} onClick={() => auth.logout().catch(e => toast.error(String(e)))}>{tr(["Se déconnecter", "تسجيل الخروج", "Sign out"], locale)}</button>
              </aside>
              <div className="grid content-start gap-6">
                <section className={card}>
                  <h2 className="text-lg font-extrabold">{tr(["Mes demandes", "طلباتي", "My requests"], locale)}</h2>
                  {requests.data?.items.length ? <ul className="mt-3 divide-y text-sm">{requests.data.items.map((r: any) => <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2"><span><strong className="font-mono">{r.reference}</strong> · {r.kind}</span><span>{r.status} · {formatDate(r.createdAt, locale)}</span></li>)}</ul> : <Empty text={tr(["Aucune demande.", "لا توجد طلبات.", "No requests."], locale)} />}
                </section>
                <section className={card}>
                  <div className="flex items-center justify-between"><h2 className="text-lg font-extrabold">{tr(["Mes annonces et fiches", "إعلاناتي", "My listings"], locale)}</h2><Link href="/pro/publier" className={btnPrimary}>{tr(["Publier", "نشر", "Publish"], locale)}</Link></div>
                  {entries.data?.items.length ? <ul className="mt-3 divide-y text-sm">{entries.data.items.map((e: any) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><strong>{e.title}</strong><span className="ms-2 text-xs font-bold uppercase text-slate-500">{e.status}{e.status === "rejected" && e.rejectionReason ? ` — ${e.rejectionReason}` : ""}</span></span><span className="flex gap-2">{e.status !== "unavailable" && <Link href={`/pro/publier?edit=${e.id}`} className={btnGhost}>{tr(["Modifier", "تعديل", "Edit"], locale)}</Link>}<button className={btnGhost} disabled={remove.isPending} onClick={() => { if (confirm(tr(["Supprimer cette fiche ?", "حذف هذه البطاقة؟", "Delete this listing?"], locale))) remove.mutate({ id: e.id }); }}>{tr(["Supprimer", "حذف", "Delete"], locale)}</button></span></li>)}</ul> : <Empty text={tr(["Aucune annonce publiée.", "لا توجد إعلانات.", "No listings yet."], locale)} />}
                </section>
              </div>
            </div>
          )}
        </>
      )}
    </Shell>
  );
}

const favHref = (type: string, ref: string) => {
  const v = verticalByKey(type);
  if (v) return `${v.detailBase}/${ref}`;
  if (type === "business") return `/commerces/${ref}`;
  if (type === "product") return `/produits/${ref}`;
  if (type === "property") return `/immobilier/${ref}`;
  if (type === "project") return `/projets/${ref}`;
  return "/";
};

export function FavoritesPage() {
  const auth = useAuth();
  const list = trpc.account.favorites.useQuery(undefined, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const toggle = trpc.account.toggleFavorite.useMutation({ onSuccess: () => utils.account.favorites.invalidate() });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Favoris sauvegardés", "المفضلة", "Saved favourites"], locale)} intro={tr(["Commerces, produits, biens et fiches enregistrés.", "المحلات والمنتجات والعقارات المحفوظة.", "Saved businesses, products, properties and listings."], locale)} back={{ href: "/compte", label: tr(["Mon compte", "حسابي", "My account"], locale) }} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : (
            <>
              <section className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{list.data?.items.map((f: any) => <div key={f.id} className={`${card} flex items-start justify-between gap-3`}><Link href={favHref(f.targetType, f.targetRef)} className="font-bold text-[#004e89]">{f.label || f.targetRef}<span className="block text-xs font-normal uppercase text-slate-500">{f.targetType}</span></Link><button aria-label="Retirer" className={btnGhost} onClick={() => toggle.mutate({ targetType: f.targetType, targetRef: f.targetRef })}>✕</button></div>)}</section>
              {list.data && !list.data.items.length && <Empty text={tr(["Aucun favori pour le moment.", "لا توجد مفضلات.", "No favourites yet."], locale)} />}
            </>
          )}
        </>
      )}
    </Shell>
  );
}

export function MyAlertsPage() {
  const auth = useAuth();
  const list = trpc.account.alerts.useQuery(undefined, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const del = trpc.account.deleteAlert.useMutation({ onSuccess: () => utils.account.alerts.invalidate() });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Alertes", "التنبيهات", "Alerts"], locale)} intro={tr(["Alertes d'emploi, de louage et d'offres auxquelles vous êtes abonné.", "تنبيهات الشغل واللواج والعروض.", "Your job, louage and offer alerts."], locale)} back={{ href: "/compte", label: tr(["Mon compte", "حسابي", "My account"], locale) }} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : (
            <>
              <section className="mt-8 grid gap-3">{list.data?.items.map((a: any) => <div key={a.id} className={`${card} flex items-center justify-between gap-3`}><span><strong>{a.topic.startsWith("louage:") ? `${tr(["Louage", "لواج", "Louage"], locale)} — ${a.topic.slice(7)}` : a.topic === "emploi" ? tr(["Offres d'emploi", "عروض الشغل", "Job offers"], locale) : a.topic === "offres" ? tr(["Offres et promotions", "العروض", "Offers"], locale) : a.topic}</strong> · {a.contact.startsWith("app:") ? tr(["dans l'application", "داخل التطبيق", "in the app"], locale) : a.contact}<span className={`ms-2 rounded-full px-2 py-0.5 text-xs font-bold ${a.confirmedAt ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{a.confirmedAt ? tr(["actif", "مفعّل", "active"], locale) : tr(["à confirmer", "في انتظار التأكيد", "to confirm"], locale)}</span></span><button className={btnGhost} onClick={() => del.mutate({ id: a.id })}>{tr(["Supprimer", "حذف", "Delete"], locale)}</button></div>)}</section>
              {list.data && !list.data.items.length && <Empty text={tr(["Aucune alerte.", "لا توجد تنبيهات.", "No alerts."], locale)} />}
              <div className="mt-6 flex flex-wrap gap-3"><Link href="/compte/notifications" className={btnGhost}>{tr(["Mes notifications", "إشعاراتي", "My notifications"], locale)}</Link><Link href="/offres" className={btnGhost}>{tr(["Alerte offres", "تنبيه العروض", "Offers alert"], locale)}</Link><Link href="/emploi/cv" className={btnGhost}>{tr(["Alerte emploi", "تنبيه شغل", "Job alert"], locale)}</Link><Link href="/transport/alertes" className={btnGhost}>{tr(["Alerte louage", "تنبيه لواج", "Louage alert"], locale)}</Link></div>
            </>
          )}
        </>
      )}
    </Shell>
  );
}
