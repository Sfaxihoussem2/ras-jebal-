import { FormEvent, ReactNode, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { Check, Copy, Eye, EyeOff, Lock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { NdShell } from "../Layout";
import { Pill, formText } from "../admin/table";
import { ChangePassword } from "../pages/Account";
import { ProLanding } from "./ProLanding";
import { ProHead, ProShell, type ProCtx } from "./ProShell";

/* Compte et équipe (07.10). */
const onError = (e: { message: string }) => { toast.error(e.message); };
const Block = ({ title, children, danger }: { title: string; children: ReactNode; danger?: boolean }) => <section className={`nd-card flex flex-col gap-3 p-5 ${danger ? "!border-[#fecdca]" : ""}`}><h2 className="text-[18px] font-bold">{title}</h2>{children}</section>;

export function NdProTeam() {
  return <ProShell empty={l => <ProLanding locale={l} />}>{ctx => <Team key={ctx.current.business.id} {...ctx} />}</ProShell>;
}
function Team({ locale, current, displayName }: ProCtx) {
  const auth = useAuth(); const utils = trpc.useUtils(); const businessId = current.business.id; const [password, setPassword] = useState(false); const [invite, setInvite] = useState<{ path: string; emailed: boolean; email: string } | null>(null);
  const team = trpc.team.get.useQuery({ businessId }); const prefs = trpc.team.prefs.useQuery();
  const refresh = () => { void utils.team.get.invalidate(); }; const say = (t: T3) => toast.success(tr(t, locale)); const done = { onSuccess: refresh, onError };
  const add = trpc.team.invite.useMutation(done); const cancel = trpc.team.cancelInvite.useMutation(done); const remove = trpc.team.remove.useMutation(done);
  const pause = trpc.team.pause.useMutation({ onSuccess: () => { refresh(); void utils.catalog.invalidate(); }, onError });
  const setPrefs = trpc.team.setPrefs.useMutation({ onSettled: () => { void utils.team.prefs.invalidate(); }, onError }); const rename = trpc.account.updateProfile.useMutation({ onSuccess: () => { void utils.auth.me.invalidate(); refresh(); say(["Enregistré", "تم الحفظ", "Saved"]); }, onError });
  const deletion = trpc.team.requestDeletion.useMutation({ onSuccess: r => toast.success(tr([`Demande envoyée (${r.reference})`, `تم إرسال الطلب (${r.reference})`, `Request sent (${r.reference})`], locale)), onError });
  const d = team.data; const owner = d?.mine === "owner"; const url = invite ? `${location.origin}${invite.path}` : "";
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = e.currentTarget; const email = formText(form)("email").toLowerCase(); add.mutate({ businessId, email }, { onSuccess: r => { setInvite({ ...r, email }); form.reset(); } }); };
  const p = prefs.data; const toggle = (k: "requests" | "moderation" | "offerEnding", label: T3) => <label className="flex items-center justify-between gap-3 text-[14.5px]">{tr(label, locale)}<input type="checkbox" role="switch" className="nd-switch" checked={p?.[k] ?? false} disabled={!p || setPrefs.isPending} onChange={e => p && setPrefs.mutate({ ...p, [k]: e.target.checked })} /></label>;
  const message = tr([`Rejoignez l'équipe de « ${displayName} » sur Ras Jebel Digital :`, `انضم إلى فريق «${displayName}» في رأس الجبل الرقمية:`, `Join the "${displayName}" team on Ras Jebel Digital:`], locale);
  return (
    <>
      <ProHead title={tr(["Compte et équipe", "الحساب والفريق", "Account and team"], locale)} intro={displayName} />
      {team.isError ? <p role="alert" className="nd-card p-8 text-center text-[var(--nd-danger)]">{team.error.message}</p> : <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Block title={tr(["Mon compte", "صاحب الحساب", "My account"], locale)}>
            <form onSubmit={e => { e.preventDefault(); rename.mutate({ name: formText(e.currentTarget)("name") }); }} className="flex items-end gap-2"><label className="flex min-w-0 flex-1 flex-col gap-1.5"><span className="nd-label">{tr(["Nom", "الاسم واللقب", "Name"], locale)}</span><input name="name" required minLength={2} maxLength={160} defaultValue={auth.user?.name ?? ""} autoComplete="name" className="nd-input" /></label><button className="nd-btn" disabled={rename.isPending}>{tr(["Enregistrer", "حفظ", "Save"], locale)}</button></form>
            <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["E-mail de connexion", "البريد الإلكتروني", "Sign-in email"], locale)}</span><input readOnly value={auth.user?.email ?? ""} dir="ltr" className="nd-input !bg-[var(--nd-bg)]" /></label>
            <button type="button" aria-expanded={password} onClick={() => setPassword(v => !v)} className="nd-btn nd-btn--outline"><Lock size={17} aria-hidden />{tr(["Changer le mot de passe", "تغيير كلمة المرور", "Change password"], locale)}</button>{password && <ChangePassword locale={locale} close={() => setPassword(false)} />}
          </Block>
          <Block title={tr(["Équipe", "الفريق", "Team"], locale)}>
            {!d ? <div role="status" aria-label="…" className="h-32 animate-pulse rounded-xl bg-[var(--nd-line)]" /> : <>
              <ul className="divide-y divide-[var(--nd-line-soft)]">
                {d.members.map(m => <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2 py-3"><span className="min-w-0"><bdi className="block font-semibold">{m.name || m.email}</bdi><span className="text-[12.5px] text-[var(--nd-muted)]">{m.role === "owner" ? tr(["Propriétaire", "مالك الحساب", "Owner"], locale) : tr(["Éditeur : page, produits et offres", "محرّر: الصفحة والمنتجات والعروض", "Editor: page, products and offers"], locale)}</span></span>{owner && m.role !== "owner" ? <button type="button" disabled={remove.isPending} className="text-[13.5px] font-semibold text-[var(--nd-danger)] hover:underline" onClick={() => { if (confirm(tr([`Retirer ${m.name || m.email} de l'équipe ?`, `إزالة ${m.name || m.email} من الفريق؟`, `Remove ${m.name || m.email} from the team?`], locale))) remove.mutate({ businessId, userId: m.userId }); }}>{tr(["Retirer", "إزالة", "Remove"], locale)}</button> : <Pill tone="ok">{tr(["Actif", "نشط", "Active"], locale)}</Pill>}</li>)}
                {d.invites.map(i => <li key={`i${i.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><span className="block font-semibold">{tr(["Invitation envoyée", "دعوة مرسلة", "Invitation sent"], locale)}</span><span dir="ltr" className="text-[12.5px] text-[var(--nd-muted)]">{i.email}</span></span><span className="flex items-center gap-3"><Pill tone="wait">{tr(["En attente", "في الانتظار", "Pending"], locale)}</Pill><button type="button" disabled={cancel.isPending} className="text-[13.5px] font-semibold text-[var(--nd-danger)] hover:underline" onClick={() => { cancel.mutate({ businessId, id: i.id }); setInvite(null); }}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button></span></li>)}
              </ul>
              {owner && <form onSubmit={submit} className="flex flex-wrap items-end gap-2"><label className="flex min-w-48 flex-1 flex-col gap-1.5"><span className="nd-label">{tr(["E-mail de la personne à inviter", "بريد الشخص المدعو", "Email of the person to invite"], locale)}</span><input name="email" type="email" required maxLength={320} dir="ltr" className="nd-input" /></label><button className="nd-btn nd-btn--outline" disabled={add.isPending}><Plus size={17} aria-hidden />{tr(["Inviter", "دعوة عضو", "Invite"], locale)}</button></form>}
              {invite && <div role="status" className="flex flex-col gap-2 rounded-xl bg-[var(--nd-brand-soft)] p-4 text-[14px]"><p><strong>{invite.emailed ? tr(["Invitation envoyée par e-mail.", "أُرسلت الدعوة بالبريد.", "Invitation emailed."], locale) : tr(["Envoyez ce lien à la personne.", "أرسل هذا الرابط إلى الشخص.", "Send this link to the person."], locale)}</strong> {tr(["Il est valable 7 jours, une seule fois, et seulement pour", "صالح 7 أيام ولمرة واحدة، وفقط لـ", "It is valid for 7 days, once, and only for"], locale)} <bdi dir="ltr">{invite.email}</bdi>.</p><input readOnly value={url} dir="ltr" onFocus={e => e.target.select()} aria-label={tr(["Lien d'invitation", "رابط الدعوة", "Invitation link"], locale)} className="nd-input !h-10 !text-[12.5px]" /><div className="flex flex-wrap gap-2"><button type="button" className="nd-btn nd-btn--m !h-9" onClick={() => { void navigator.clipboard?.writeText(url).then(() => say(["Lien copié", "تم نسخ الرابط", "Link copied"]), () => undefined); }}><Copy size={15} aria-hidden />{tr(["Copier", "نسخ", "Copy"], locale)}</button><a className="nd-btn nd-btn--m nd-btn--outline !h-9" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`}>WhatsApp</a></div></div>}
            </>}
          </Block>
        </div>
        <div className="flex flex-col gap-5">
          <Block title={tr(["E-mails", "الإشعارات", "Emails"], locale)}>{toggle("requests", ["Nouvelle demande d'un client", "طلب معلومات جديد", "New customer request"])}{toggle("moderation", ["Décision de l'administration sur une fiche ou une offre", "قرار المشرف على عرض أو فعالية", "Team decision on a listing or offer"])}{toggle("offerEnding", ["Rappel 48 h avant la fin d'une offre", "تذكير قبل انتهاء عرض (48 س)", "Reminder 48 h before an offer ends"])}<p className="text-[12.5px] text-[var(--nd-muted)]">{tr(["Les notifications dans le site restent toujours actives.", "الإشعارات داخل الموقع تبقى مفعّلة دائمًا.", "Notifications on the site always stay on."], locale)}</p></Block>
          <Block title={tr(["Abonnement", "الاشتراك", "Plan"], locale)}><p className="flex items-center justify-between rounded-xl bg-[var(--nd-brand-soft)] p-4 font-bold"><span>{tr(["Offre de base", "الباقة الأساسية", "Basic plan"], locale)}</span><span className="text-[19px] text-[var(--nd-brand)]">{tr(["Gratuit", "مجاني", "Free"], locale)}</span></p><Link href="/pro/premium" className="nd-link text-[14px]">{tr(["Demander la mise en avant", "طلب الإبراز", "Request promotion"], locale)}</Link></Block>
          <Block danger title={tr(["Zone sensible", "منطقة الخطر", "Danger zone"], locale)}>
            {d?.suspended && <p className="rounded-[10px] bg-[#fef3f2] p-3 text-[14px] text-[var(--nd-danger)]">{tr(["Votre page est suspendue par l'administration.", "صفحتك معلّقة من الإدارة.", "Your page is suspended by the team."], locale)} <Link href="/contact" className="underline">{tr(["Contacter", "اتصل بنا", "Contact us"], locale)}</Link></p>}
            {owner && <><p className="text-[14px]">{d?.paused ? tr(["Votre page est masquée : les visiteurs ne la voient pas.", "صفحتك مخفية: لا يراها الزوّار.", "Your page is hidden: visitors cannot see it."], locale) : tr(["Masquer la page la retire du site, avec ses produits et offres, sans rien effacer.", "إخفاء الصفحة يزيلها من الموقع مع منتجاتها وعروضها دون حذف المعطيات.", "Hiding the page removes it from the site, with its products and offers, without deleting anything."], locale)}</p><button type="button" disabled={pause.isPending} className="nd-btn nd-btn--outline" onClick={() => { if (d?.paused || confirm(tr(["Masquer votre page maintenant ?", "إخفاء صفحتك الآن؟", "Hide your page now?"], locale))) pause.mutate({ businessId, paused: !d?.paused }, { onSuccess: () => say(["Enregistré", "تم الحفظ", "Saved"]) }); }}>{d?.paused ? <><Eye size={17} aria-hidden />{tr(["Remettre en ligne", "إظهار الصفحة", "Put back online"], locale)}</> : <><EyeOff size={17} aria-hidden />{tr(["Masquer la page temporairement", "إخفاء الصفحة مؤقتًا", "Hide the page for now"], locale)}</>}</button></>}
            <p className="text-[13.5px] text-[var(--nd-danger)]">{tr(["La suppression du compte est traitée par l'équipe sous 30 jours.", "يعالج الفريق حذف الحساب خلال 30 يومًا.", "The team handles account deletion within 30 days."], locale)}</p><button type="button" disabled={deletion.isPending} className="nd-btn nd-btn--outline !border-[var(--nd-danger)] !text-[var(--nd-danger)]" onClick={() => { if (confirm(tr(["Demander la suppression définitive de votre compte et de ses données ?", "طلب حذف حسابك ومعطياته نهائيًا؟", "Request permanent deletion of your account and its data?"], locale))) deletion.mutate(); }}><Trash2 size={17} aria-hidden />{tr(["Demander la suppression du compte", "طلب حذف الحساب", "Request account deletion"], locale)}</button>
          </Block>
        </div>
      </div>}
    </>
  );
}

export function NdProInvitation() {
  const { token = "" } = useParams<{ token: string }>(); const auth = useAuth(); const [, navigate] = useLocation(); const utils = trpc.useUtils();
  const q = trpc.team.invitation.useQuery({ token }, { retry: false }); const accept = trpc.team.accept.useMutation({ onSuccess: async () => { await utils.invalidate(); navigate("/pro"); }, onError });
  const next = `?next=${encodeURIComponent(`/pro/invitation/${token}`)}`; const wrong = auth.user && q.data && auth.user.email?.toLowerCase() !== q.data.email;
  return (
    <NdShell>{({ locale }) => <div className="nd-container py-14"><section className="nd-card mx-auto flex max-w-lg flex-col items-center gap-4 p-8 text-center">
      {q.isLoading || auth.loading ? <div role="status" aria-label="…" className="h-32 w-full animate-pulse rounded-xl bg-[var(--nd-line)]" /> : !q.data ? <><h1 className="text-[24px] font-extrabold">{tr(["Cette invitation n'est plus valable", "هذه الدعوة لم تعد صالحة", "This invitation is no longer valid"], locale)}</h1><p className="text-[var(--nd-muted)]">{tr(["Elle a expiré ou a déjà servi. Demandez un nouveau lien au propriétaire.", "انتهت صلاحيتها أو استُعملت. اطلب رابطًا جديدًا من المالك.", "It has expired or was already used. Ask the owner for a new link."], locale)}</p><Link href="/" className="nd-btn">{tr(["Accueil", "الرئيسية", "Home"], locale)}</Link></>
        : <><h1 className="text-[24px] font-extrabold">{tr(["Rejoindre l'équipe de", "الانضمام إلى فريق", "Join the team of"], locale)} <bdi>{q.data.business}</bdi></h1><p className="text-[var(--nd-muted)]">{tr(["Vous pourrez modifier la page, les produits et les offres. Invitation pour", "ستتمكّن من تعديل الصفحة والمنتجات والعروض. الدعوة لـ", "You will be able to edit the page, products and offers. Invitation for"], locale)} <bdi dir="ltr">{q.data.email}</bdi></p>
          {!auth.user ? <div className="flex flex-wrap justify-center gap-3"><Link href={`/connexion${next}`} className="nd-btn">{tr(["Se connecter", "تسجيل الدخول", "Sign in"], locale)}</Link><Link href={`/inscription${next}`} className="nd-btn nd-btn--outline">{tr(["Créer un compte", "إنشاء حساب", "Create an account"], locale)}</Link></div>
            : wrong ? <p role="alert" className="rounded-[10px] bg-[#fef3f2] p-3 text-[14px] text-[var(--nd-danger)]">{tr(["Vous êtes connecté avec une autre adresse. Connectez-vous avec l'adresse invitée.", "أنت متّصل ببريد آخر. سجّل الدخول بالبريد المدعو.", "You are signed in with another address. Sign in with the invited one."], locale)}</p>
            : <button type="button" className="nd-btn" disabled={accept.isPending} onClick={() => accept.mutate({ token })}><Check size={18} aria-hidden />{tr(["Accepter l'invitation", "قبول الدعوة", "Accept the invitation"], locale)}</button>}</>}
    </section></div>}</NdShell>
  );
}
