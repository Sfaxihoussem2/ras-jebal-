import { FormEvent, ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/verticals";
import { NdShell } from "../Layout";

/** Retour vers la page demandée avant la connexion, jamais vers un autre site. */
export const nextPath = () => { const next = new URLSearchParams(location.search).get("next") ?? "/compte"; return next.startsWith("/") && !next.startsWith("//") ? next : "/compte"; };

export function Card({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <div className="nd-container py-8 lg:py-12">
      <section className="nd-card mx-auto flex max-w-[480px] flex-col gap-4 !rounded-[20px] p-6 sm:p-9">
        <h1 className="text-[28px] font-extrabold">{title}</h1>
        <p className="text-[14.5px] text-[var(--nd-muted)]">{intro}</p>
        {children}
      </section>
    </div>
  );
}

export function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="flex flex-col gap-1.5"><span className="nd-label">{label}</span><input className="nd-input" {...input} /></label>;
}

function useAuthForm(path: "/api/auth/login" | "/api/auth/register", onDone?: () => Promise<void>) {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [, navigate] = useLocation(); const utils = trpc.useUtils();
  const send = async (body: Record<string, string>) => {
    setError(""); setBusy(true);
    try {
      const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Une erreur est survenue.");
      await utils.auth.me.invalidate(); await onDone?.();
      navigate(nextPath());
    } catch (err) { setError(err instanceof Error ? err.message : "Connexion impossible. Réessayez."); }
    finally { setBusy(false); }
  };
  return { error, busy, send };
}

export const Alert = ({ text }: { text: string }) => text ? <p role="alert" className="rounded-[10px] border border-[#fecdca] bg-[#fef3f2] p-3 text-[14px] text-[var(--nd-danger)]">{text}</p> : null;

export function NdLogin() {
  const form = useAuthForm("/api/auth/login");
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); void form.send({ email: String(f.get("email")), password: String(f.get("password")) }); };
  return (
    <NdShell>
      {({ locale }) => (
        <Card title={tr(["Connexion", "تسجيل الدخول", "Sign in"], locale)} intro={tr(["Pour retrouver vos favoris et vos préférences. Naviguer et contacter les professionnels ne demande pas de compte.", "للوصول إلى مفضلتك وتفضيلاتك. التصفّح والتواصل مع المهنيين لا يتطلّبان حسابًا.", "To access your favourites and preferences. Browsing and contacting professionals need no account."], locale)}>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Field label={tr(["Adresse e-mail", "البريد الإلكتروني", "Email address"], locale)} name="email" type="email" required maxLength={320} autoComplete="email" placeholder="name@exemple.tn" dir="ltr" />
            <Field label={tr(["Mot de passe", "كلمة المرور", "Password"], locale)} name="password" type="password" required maxLength={128} autoComplete="current-password" placeholder="••••••••" dir="ltr" />
            <Link href={`/mot-de-passe-oublie${location.search}`} className="nd-link self-start text-[14px]">{tr(["Mot de passe oublié ?", "نسيت كلمة المرور؟", "Forgot password?"], locale)}</Link>
            <Alert text={form.error} />
            <button className="nd-btn w-full" disabled={form.busy}>{form.busy ? "…" : tr(["Se connecter", "تسجيل الدخول", "Sign in"], locale)}</button>
          </form>
          <p className="flex justify-center gap-1.5 text-[14px] text-[var(--nd-muted)]">{tr(["Pas encore de compte ?", "ليس لديك حساب؟", "No account yet?"], locale)}<Link href={`/inscription${location.search}`} className="nd-link">{tr(["Créer un compte", "إنشاء حساب", "Create an account"], locale)}</Link></p>
        </Card>
      )}
    </NdShell>
  );
}

function LanguageChoice({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  return <div className="flex flex-wrap gap-2">{([["ar", "العربية"], ["fr", "Français"], ["en", "English"]] as [Locale, string][]).map(([key, label]) => <button key={key} type="button" aria-pressed={locale === key} className="nd-chip" onClick={() => setLocale(key)}>{label}</button>)}</div>;
}

export function NdRegister() {
  const { setLocale } = useLocale();
  const subscribe = trpc.account.subscribeAlert.useMutation();
  const [offers, setOffers] = useState(false);
  const form = useAuthForm("/api/auth/register", async () => { if (offers) await subscribe.mutateAsync({ topic: "offres" }).catch(() => undefined); });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); void form.send({ name: String(f.get("name")), email: String(f.get("email")), password: String(f.get("password")) }); };
  return (
    <NdShell>
      {({ locale }) => (
        <Card title={tr(["Créer un compte", "إنشاء حساب", "Create an account"], locale)} intro={tr(["Un compte gratuit pour garder commerces, offres et événements.", "حساب مجاني لحفظ المحلات والعروض والفعاليات.", "A free account to save shops, offers and events."], locale)}>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Field label={tr(["Nom", "الاسم", "Name"], locale)} name="name" required minLength={2} maxLength={160} autoComplete="name" placeholder={tr(["Prénom et nom", "الاسم واللقب", "First and last name"], locale)} />
            <Field label={tr(["Adresse e-mail", "البريد الإلكتروني", "Email address"], locale)} name="email" type="email" required maxLength={320} autoComplete="email" placeholder="name@exemple.tn" dir="ltr" />
            <Field label={tr(["Mot de passe", "كلمة المرور", "Password"], locale)} name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" placeholder={tr(["10 caractères minimum", "10 أحرف على الأقل", "At least 10 characters"], locale)} dir="ltr" />
            <fieldset className="flex flex-col gap-2"><legend className="nd-label mb-2">{tr(["Langue du site", "لغة الواجهة", "Site language"], locale)}</legend><LanguageChoice locale={locale} setLocale={setLocale} /></fieldset>
            <label className="flex items-center gap-3 text-[14.5px]"><input type="checkbox" required className="nd-check" />{tr(["J'accepte les conditions d'utilisation et la politique de confidentialité", "أوافق على شروط الاستخدام وسياسة الخصوصية", "I accept the terms of use and privacy policy"], locale)}</label>
            <label className="flex items-center gap-3 text-[14.5px]"><input type="checkbox" className="nd-check" checked={offers} onChange={e => setOffers(e.target.checked)} />{tr(["Je souhaite recevoir les nouvelles offres (facultatif)", "أرغب في تلقّي جديد العروض (اختياري)", "Send me new offers (optional)"], locale)}</label>
            <Alert text={form.error} />
            <button className="nd-btn w-full" disabled={form.busy}>{form.busy ? "…" : tr(["Créer le compte", "إنشاء الحساب", "Create account"], locale)}</button>
          </form>
          <p className="flex justify-center gap-1.5 text-[14px] text-[var(--nd-muted)]">{tr(["Déjà un compte ?", "لديك حساب؟", "Already have an account?"], locale)}<Link href={`/connexion${location.search}`} className="nd-link">{tr(["Se connecter", "تسجيل الدخول", "Sign in"], locale)}</Link></p>
        </Card>
      )}
    </NdShell>
  );
}
