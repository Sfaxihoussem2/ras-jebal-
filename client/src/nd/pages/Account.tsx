import { FormEvent, ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr, verticalByKey } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { Icon, NdShell } from "../Layout";

const showError = (e: { message: string }) => { toast.error(e.message); };

function Block({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={id && `${id}-t`} className="nd-card flex scroll-mt-6 flex-col gap-4 p-5 sm:p-6"><h2 id={id && `${id}-t`} className="text-[19px] font-bold">{title}</h2>{children}</section>;
}

/** Menu latéral du compte (à droite en arabe), commun à « Mon compte » et aux favoris. */
function AccountMenu({ locale, active }: { locale: Locale; active: "infos" | "favoris" }) {
  const auth = useAuth(); const [, navigate] = useLocation();
  const user = auth.user!;
  const unread = trpc.account.unreadCount.useQuery(undefined, { refetchInterval: 60_000 });
  const items: [string, string, T3, boolean][] = [
    ["/compte/favoris", "menu-heart", ["Favoris", "المفضلة", "Favourites"], active === "favoris"],
    ["/compte#infos", active === "infos" ? "menu-user" : "user", ["Informations personnelles", "المعلومات الشخصية", "Personal details"], active === "infos"],
    ["/compte#preferences", "menu-bell", ["Préférences", "التفضيلات", "Preferences"], false],
    ["/compte#langue", "menu-globe", ["Langue", "اللغة", "Language"], false],
    ["/compte#gestion", "menu-lock", ["Gestion du compte", "إدارة الحساب", "Account management"], false],
  ];
  const item = "flex h-11 items-center gap-2.5 rounded-[10px] px-3 text-[15px] font-medium text-[var(--nd-ink-2)] hover:bg-[var(--nd-bg)]";
  return (
    <nav aria-label={tr(["Mon compte", "حسابي", "My account"], locale)} className="nd-card order-2 flex flex-col gap-1 px-3 py-4 lg:order-none lg:sticky lg:top-4">
      <div className="flex items-center gap-2.5 pb-3 ps-2">
        <span aria-hidden className="grid size-11 place-items-center rounded-full bg-[var(--nd-field)] text-[18px] font-bold text-white">{Array.from(user.name || "?")[0].toUpperCase()}</span>
        <span className="min-w-0"><strong className="block truncate text-[16px]"><bdi>{user.name || user.email}</bdi></strong><span className="text-[12.5px] text-[var(--nd-muted)]">{tr(["Membre depuis", "عضو منذ", "Member since"], locale)} {formatDate(user.createdAt, locale)}</span></span>
      </div>
      {items.map(([href, icon, label, current]) => <Link key={href} href={href} aria-current={current ? "page" : undefined} className={`${item} ${current ? "!bg-[var(--nd-brand-soft)] !font-bold !text-[var(--nd-brand)]" : ""}`}><Icon name={icon} />{tr(label, locale)}</Link>)}
      <div className="my-2 border-t border-[var(--nd-line-soft)]" />
      {([["/compte/notifications", ["Notifications", "الإشعارات", "Notifications"]], ["/compte/rendez-vous", ["Mes rendez-vous", "مواعيدي", "My appointments"]], ["/compte/reservations", ["Mes réservations", "حجوزاتي", "My reservations"]], ["/commandes", ["Mes commandes", "طلباتي", "My orders"]], ["/compte/projets", ["Mes projets", "مشاريعي", "My projects"]], ["/compte/alertes", ["Alertes", "التنبيهات", "Alerts"]]] as [string, T3][]).map(([href, label]) => <Link key={href} href={href} className={`${item} !h-10 !text-[14px]`}>{tr(label, locale)}{href === "/compte/notifications" && !!unread.data && <span className="ms-auto rounded-full bg-[var(--nd-promo)] px-2 text-[12px] font-bold text-white">{unread.data}</span>}</Link>)}
      {(user.role === "pro" || user.role === "admin") && <Link href="/pro" className={`${item} !h-10 !text-[14px]`}>{tr(["Espace pro", "فضاء المهنيين", "Pro space"], locale)}</Link>}
      {(user.role === "moderator" || user.role === "admin") && <Link href="/admin" className={`${item} !h-10 !text-[14px]`}>{tr(["Administration", "الإدارة", "Administration"], locale)}</Link>}
      <button type="button" className="mt-1 self-start px-3 text-[14px] font-semibold text-[var(--nd-danger)] hover:underline" onClick={() => auth.logout().then(() => navigate("/"), showError)}>{tr(["Se déconnecter", "تسجيل الخروج", "Sign out"], locale)}</button>
    </nav>
  );
}

/** Page protégée : invitation à se connecter si besoin (maquette 06.04). */
function AccountFrame({ active, title, children }: { active: "infos" | "favoris"; title: (l: Locale) => ReactNode; children: (l: Locale) => ReactNode }) {
  const auth = useAuth();
  return (
    <NdShell>
      {({ locale }) => auth.loading ? <div className="nd-container py-12"><div role="status" aria-label="…" className="h-64 animate-pulse rounded-2xl bg-[var(--nd-line)]" /></div> : !auth.user ? (
        <div className="nd-container py-12"><section className="nd-card mx-auto flex max-w-[480px] flex-col items-center gap-4 p-8 text-center"><Icon name="heart" /><h1 className="text-[22px] font-bold">{tr(["Connectez-vous pour continuer", "سجّل الدخول للمتابعة", "Sign in to continue"], locale)}</h1><p className="text-[var(--nd-muted)]">{tr(["Votre compte garde vos favoris et vos préférences sur tous vos appareils.", "حسابك يحفظ مفضلتك وتفضيلاتك على كل أجهزتك.", "Your account keeps your favourites and preferences on all your devices."], locale)}</p><Link href={`/connexion?next=${encodeURIComponent(location.pathname)}`} className="nd-btn w-full">{tr(["Se connecter", "تسجيل الدخول", "Sign in"], locale)}</Link><Link href={`/inscription?next=${encodeURIComponent(location.pathname)}`} className="nd-link text-[14px]">{tr(["Créer un compte", "إنشاء حساب", "Create an account"], locale)}</Link></section></div>
      ) : (
        <div className="nd-container grid items-start gap-6 py-8 lg:grid-cols-[300px_1fr] lg:gap-6">
          <AccountMenu locale={locale} active={active} />
          <div className="flex min-w-0 flex-col gap-5 lg:col-start-2 lg:row-start-1">{title(locale)}{children(locale)}</div>
        </div>
      )}
    </NdShell>
  );
}

/* ----------------------------------- حسابي ----------------------------------- */
function PersonalInfo({ locale }: { locale: Locale }) {
  const auth = useAuth(); const utils = trpc.useUtils();
  const save = trpc.account.updateProfile.useMutation({ onSuccess: () => { void utils.auth.me.invalidate(); toast.success(tr(["Enregistré", "تم الحفظ", "Saved"], locale)); }, onError: showError });
  return (
    <Block id="infos" title={tr(["Informations personnelles", "المعلومات الشخصية", "Personal details"], locale)}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); save.mutate({ name: String(new FormData(e.currentTarget).get("name")) }); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Nom", "الاسم", "Name"], locale)}</span><input name="name" required minLength={2} maxLength={160} defaultValue={auth.user?.name ?? ""} autoComplete="name" className="nd-input" /></label>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Adresse e-mail", "البريد الإلكتروني", "Email address"], locale)}</span><input value={auth.user?.email ?? ""} readOnly aria-readonly dir="ltr" className="nd-input !bg-[var(--nd-bg)] !text-[var(--nd-muted)]" /></label>
        </div>
        <button className="nd-btn nd-btn--m self-start" disabled={save.isPending}>{tr(["Enregistrer", "حفظ", "Save"], locale)}</button>
      </form>
    </Block>
  );
}

function Preferences({ locale }: { locale: Locale }) {
  const alerts = trpc.account.alerts.useQuery(); const utils = trpc.useUtils();
  const offers = alerts.data?.items.find((a: { topic: string }) => a.topic === "offres") as { id: number } | undefined;
  const done = () => void utils.account.alerts.invalidate();
  const on = trpc.account.subscribeAlert.useMutation({ onSettled: done, onError: showError });
  const off = trpc.account.deleteAlert.useMutation({ onSettled: done, onError: showError });
  const row = (label: string, input: ReactNode, muted = false) => <label className={`flex items-center justify-between gap-4 text-[14.5px] ${muted ? "text-[var(--nd-placeholder)]" : ""}`}>{label}{input}</label>;
  return (
    <Block id="preferences" title={tr(["Préférences", "التفضيلات", "Preferences"], locale)}>
      {row(tr(["Messages sur mon compte (sécurité, changements) — toujours actifs", "رسائل حول حسابي (أمان، تغييرات) — مفعّلة دائمًا", "Messages about my account (security, changes) — always on"], locale), <input type="checkbox" role="switch" className="nd-switch" checked disabled readOnly />)}
      {row(tr(["Nouvelles offres à Ras Jebel", "جديد العروض في رأس الجبل", "New offers in Ras Jebel"], locale), <input type="checkbox" role="switch" className="nd-switch" checked={Boolean(offers)} disabled={!alerts.data || on.isPending || off.isPending} onChange={e => e.target.checked ? on.mutate({ topic: "offres" }) : offers && off.mutate({ id: offers.id })} />)}
      {row(tr(["Alertes selon mes favoris · bientôt", "تنبيهات مخصّصة حسب مفضلتي · قريبًا", "Alerts based on my favourites · soon"], locale), <input type="checkbox" role="switch" className="nd-switch" disabled />, true)}
    </Block>
  );
}

export function ChangePassword({ locale, close }: { locale: Locale; close: () => void }) {
  const change = trpc.account.changePassword.useMutation({ onSuccess: () => { toast.success(tr(["Mot de passe modifié", "تم تغيير كلمة المرور", "Password changed"], locale)); close(); }, onError: showError });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    if (f.get("next") !== f.get("confirm")) { toast.error(tr(["Les mots de passe ne correspondent pas.", "كلمتا المرور غير متطابقتين.", "Passwords do not match."], locale)); return; }
    change.mutate({ current: String(f.get("current")), next: String(f.get("next")) });
  };
  const field = (name: string, label: T3, auto: string) => <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(label, locale)}</span><input name={name} type="password" required minLength={name === "current" ? 1 : 10} maxLength={128} autoComplete={auto} dir="ltr" className="nd-input" /></label>;
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl bg-[var(--nd-bg)] p-4 sm:grid-cols-3">
      {field("current", ["Mot de passe actuel", "كلمة المرور الحالية", "Current password"], "current-password")}
      {field("next", ["Nouveau (10 caractères min.)", "الجديدة (10 أحرف على الأقل)", "New (10+ characters)"], "new-password")}
      {field("confirm", ["Confirmer", "تأكيد", "Confirm"], "new-password")}
      <div className="flex gap-2 sm:col-span-3"><button className="nd-btn nd-btn--m" disabled={change.isPending}>{tr(["Changer", "تغيير", "Change"], locale)}</button><button type="button" className="nd-btn nd-btn--m nd-btn--outline" onClick={close}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button></div>
    </form>
  );
}

function Manage({ locale }: { locale: Locale }) {
  const [password, setPassword] = useState(false);
  const utils = trpc.useUtils();
  const [exporting, setExporting] = useState(false);
  const download = async () => {
    setExporting(true);
    try {
      const data = await utils.account.exportData.fetch();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = "mes-donnees-ras-jebel.json"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { showError(e as Error); } finally { setExporting(false); }
  };
  const action = "flex w-full items-center gap-2.5 border-b border-[var(--nd-line-soft)] py-3 text-[15px] font-semibold text-[var(--nd-brand)] hover:underline";
  return (
    <Block id="gestion" title={tr(["Gestion du compte", "إدارة الحساب", "Account management"], locale)}>
      <div>
        <button type="button" className={action} aria-expanded={password} onClick={() => setPassword(p => !p)}><Icon name="lock" />{tr(["Changer le mot de passe", "تغيير كلمة المرور", "Change password"], locale)}</button>
        {password && <div className="py-3"><ChangePassword locale={locale} close={() => setPassword(false)} /></div>}
        <button type="button" className={action} disabled={exporting} onClick={() => void download()}><Icon name="download" />{exporting ? "…" : tr(["Télécharger mes données", "تنزيل بياناتي", "Download my data"], locale)}</button>
        <Link href="/contact" className={`${action} !text-[var(--nd-danger)]`}><Icon name="trash" />{tr(["Supprimer définitivement le compte", "حذف الحساب نهائيًا", "Delete account permanently"], locale)}</Link>
      </div>
      <p className="text-[12.5px] text-[var(--nd-muted)]">{tr(["La suppression se demande via le formulaire de contact : le compte et ses données sont effacés sous 30 jours.", "يُطلب الحذف عبر نموذج الاتصال: يُحذف الحساب وكل بياناته خلال 30 يومًا.", "Ask for deletion through the contact form: the account and its data are erased within 30 days."], locale)}</p>
    </Block>
  );
}

function MyListings({ locale }: { locale: Locale }) {
  const requests = trpc.requests.mine.useQuery(); const entries = trpc.directory.mine.useQuery(); const utils = trpc.useUtils();
  const remove = trpc.directory.remove.useMutation({ onSuccess: () => { void utils.directory.mine.invalidate(); toast.success("✓"); }, onError: showError });
  if (!requests.data?.items.length && !entries.data?.items.length) return null;
  return (
    <Block title={tr(["Mes annonces et demandes", "إعلاناتي وطلباتي", "My listings and requests"], locale)}>
      <ul className="divide-y divide-[var(--nd-line-soft)] text-[14px]">
        {entries.data?.items.map((e: any) => <li key={`e${e.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><strong><bdi>{e.title}</bdi></strong> <span className="text-[12.5px] text-[var(--nd-muted)]">{e.status}{e.status === "rejected" && e.rejectionReason ? ` — ${e.rejectionReason}` : ""}</span></span><span className="flex gap-2">{e.status !== "unavailable" && <Link href={`/pro/publier?edit=${e.id}`} className="nd-btn nd-btn--m nd-btn--outline !h-9">{tr(["Modifier", "تعديل", "Edit"], locale)}</Link>}<button type="button" className="nd-btn nd-btn--m nd-btn--outline !h-9 !border-[var(--nd-danger)] !text-[var(--nd-danger)]" disabled={remove.isPending} onClick={() => { if (confirm(tr(["Supprimer cette fiche ?", "حذف هذه البطاقة؟", "Delete this listing?"], locale))) remove.mutate({ id: e.id }); }}>{tr(["Supprimer", "حذف", "Delete"], locale)}</button></span></li>)}
        {requests.data?.items.map((r: any) => <li key={`r${r.id}`} className="flex flex-wrap justify-between gap-2 py-3"><span><strong dir="ltr">{r.reference}</strong> · {r.kind}</span><span className="text-[var(--nd-muted)]">{r.status} · {formatDate(r.createdAt, locale)}</span></li>)}
      </ul>
      <Link href="/pro/publier" className="nd-btn nd-btn--m self-start">{tr(["Publier une annonce", "نشر إعلان", "Publish a listing"], locale)}</Link>
    </Block>
  );
}

export function NdAccount() {
  const { setLocale } = useLocale();
  return (
    <AccountFrame active="infos" title={l => <h1 className="text-[30px] font-extrabold">{tr(["Mon compte", "حسابي", "My account"], l)}</h1>}>
      {locale => (
        <>
          <PersonalInfo locale={locale} />
          <Preferences locale={locale} />
          <Block id="langue" title={tr(["Langue", "اللغة", "Language"], locale)}><div className="flex flex-wrap gap-2">{([["ar", "العربية"], ["fr", "Français"], ["en", "English"]] as [Locale, string][]).map(([key, label]) => <button key={key} type="button" aria-pressed={locale === key} className="nd-chip" onClick={() => setLocale(key)}>{label}</button>)}</div></Block>
          <MyListings locale={locale} />
          <Manage locale={locale} />
        </>
      )}
    </AccountFrame>
  );
}

/* ---------------------------------- المفضلة ---------------------------------- */
type Fav = { id: number; targetType: string; targetRef: string; label: string | null };
const TABS: { key: string; label: T3; match: (t: string) => boolean }[] = [
  { key: "pros", label: ["Professionnels", "المهنيون", "Professionals"], match: t => !["product", "offer", "events", "property", "project", "place"].includes(t) },
  { key: "products", label: ["Produits", "المنتجات", "Products"], match: t => t === "product" },
  { key: "offers", label: ["Offres", "العروض", "Offers"], match: t => t === "offer" },
  { key: "events", label: ["Événements", "الفعاليات", "Events"], match: t => t === "events" },
  { key: "other", label: ["Immobilier, lieux et projets", "العقارات والأماكن والمشاريع", "Property, places & projects"], match: t => ["property", "project", "place"].includes(t) },
];
const favHref = (type: string, ref: string) => {
  const v = verticalByKey(type);
  if (v) return `${v.detailBase}/${ref}`;
  return ({ business: `/commerces/${ref}`, product: `/produits/${ref}`, property: `/immobilier/${ref}`, place: `/nature-tourisme/${ref}`, project: `/projets/${ref}`, offer: `/offres/${ref}` } as Record<string, string>)[type] ?? "/";
};

export function NdFavorites() {
  const auth = useAuth();
  const list = trpc.account.favorites.useQuery(undefined, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const toggle = trpc.account.toggleFavorite.useMutation({ onSuccess: () => utils.account.favorites.invalidate(), onError: showError });
  const [tab, setTab] = useState("pros");
  const items = (list.data?.items ?? []) as Fav[];
  return (
    <AccountFrame active="favoris" title={l => <div className="flex flex-wrap items-baseline gap-3"><h1 className="text-[30px] font-extrabold">{tr(["Favoris", "المفضلة", "Favourites"], l)}</h1><span className="text-[15px] text-[var(--nd-muted)]">{tr([`${items.length} enregistrés`, `${items.length} عنصرًا محفوظًا`, `${items.length} saved`], l)}</span></div>}>
      {locale => {
        const shown = items.filter(f => TABS.find(t => t.key === tab)!.match(f.targetType));
        return (
          <>
            <div role="tablist" aria-label={tr(["Catégories", "الأصناف", "Categories"], locale)} className="flex gap-6 overflow-x-auto overflow-y-hidden border-b border-[var(--nd-line)]">
              {TABS.map(t => { const n = items.filter(f => t.match(f.targetType)).length; return <button key={t.key} role="tab" type="button" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 text-[16px] font-semibold ${tab === t.key ? "border-[var(--nd-brand)] text-[var(--nd-brand)]" : "border-transparent text-[var(--nd-ink-2)]"}`}>{tr(t.label, locale)}<span className={`rounded-full px-2 text-[12px] font-bold ${tab === t.key ? "bg-[var(--nd-brand)] text-white" : "bg-[var(--nd-line)]"}`}>{n}</span></button>; })}
            </div>
            {list.isLoading ? <div role="status" aria-label="…" className="h-48 animate-pulse rounded-2xl bg-[var(--nd-line)]" /> : !shown.length ? (
              <div className="nd-card flex flex-col items-center gap-3 p-10 text-center"><Icon name="heart" /><p className="font-bold">{tr(["Rien d'enregistré ici pour le moment.", "لا شيء محفوظ هنا حاليًا.", "Nothing saved here yet."], locale)}</p><Link href="/commerces" className="nd-btn nd-btn--m">{tr(["Parcourir les commerces", "تصفّح المحلات", "Browse shops"], locale)}</Link></div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map(f => (
                  <li key={f.id} className="nd-card flex flex-col overflow-hidden">
                    <div className="relative grid h-36 place-items-center bg-[var(--nd-field)]"><Icon name="building" className="opacity-60" /><button type="button" aria-label={tr([`Retirer ${f.label ?? ""} des favoris`, `إزالة ${f.label ?? ""} من المفضلة`, `Remove ${f.label ?? ""} from favourites`], locale)} disabled={toggle.isPending} onClick={() => toggle.mutate({ targetType: f.targetType, targetRef: f.targetRef })} className="absolute start-3 top-3 grid size-10 place-items-center rounded-full bg-[#ffe9dc] text-[var(--nd-promo)]">♥</button></div>
                    <div className="flex flex-1 flex-col gap-3 p-4"><h2 className="text-[18px] font-bold"><bdi>{f.label || f.targetRef}</bdi></h2><Link href={favHref(f.targetType, f.targetRef)} className="nd-btn nd-btn--m mt-auto">{tr(["Voir la page", "عرض الصفحة", "View page"], locale)}</Link></div>
                  </li>
                ))}
              </ul>
            )}
            <p className="flex items-start gap-2 rounded-xl bg-[var(--nd-brand-soft)] p-4 text-[14px] text-[var(--nd-brand)]">ⓘ {tr(["Les offres terminées sont retirées automatiquement de vos favoris.", "تُحذف العروض المنتهية تلقائيًا من مفضلتك.", "Expired offers are removed from your favourites automatically."], locale)}</p>
          </>
        );
      }}
    </AccountFrame>
  );
}
