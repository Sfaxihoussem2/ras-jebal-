import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { NdShell } from "../Layout";
import { Alert, Card, Field, nextPath } from "./Auth";

/* ------------------------- Mot de passe oublié (06.03) ------------------------- */
const RESEND_SECONDS = 60;
const ERRORS: Record<string, T3> = {
  invalid_email: ["Adresse e-mail incorrecte.", "البريد الإلكتروني غير صحيح.", "This email address is not valid."],
  email_unavailable: ["L'envoi d'e-mails n'est pas encore activé sur le site. Contactez-nous pour récupérer votre compte.", "إرسال البريد الإلكتروني غير مفعّل بعد على الموقع. اتصل بنا لاسترجاع حسابك.", "Email sending is not enabled on this site yet. Contact us to recover your account."],
  invalid_code: ["Code incorrect ou expiré. Vérifiez-le ou demandez-en un nouveau.", "الرمز غير صحيح أو منتهي الصلاحية. تحقّق منه أو اطلب رمزًا جديدًا.", "Wrong or expired code. Check it or ask for a new one."],
  invalid_password: ["Le mot de passe doit contenir entre 10 et 128 caractères.", "يجب أن تحتوي كلمة المرور على 10 إلى 128 حرفًا.", "The password must have 10 to 128 characters."],
  too_many: ["Trop d'essais. Réessayez dans quelques minutes.", "محاولات كثيرة. أعد المحاولة بعد بضع دقائق.", "Too many attempts. Try again in a few minutes."],
  failed: ["Une erreur est survenue. Réessayez.", "حدث خطأ. أعد المحاولة.", "Something went wrong. Please try again."],
};

async function post(path: string, body: Record<string, string>): Promise<string | null> {
  try {
    const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body) });
    if (response.ok) return null;
    if (response.status === 429) return "too_many";
    const { error } = await response.json().catch(() => ({ error: "" }));
    return error in ERRORS ? error : "failed";
  } catch { return "failed"; }
}

/** Un seul vrai champ, posé sur les 6 cases : le collage et la saisie automatique du code fonctionnent. */
function CodeInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <div dir="ltr" className="relative mx-auto flex w-full max-w-[316px] justify-center gap-2">
      {Array.from({ length: 6 }, (_, i) => <span key={i} aria-hidden className={`grid h-[54px] min-w-0 flex-1 place-items-center rounded-[10px] text-[22px] font-bold ${focused && i === Math.min(value.length, 5) ? "border-2 border-[var(--nd-brand)]" : "border-[1.5px] border-[var(--nd-field)]"}`}>{value[i] ?? ""}</span>)}
      <input aria-label={label} value={value} onChange={e => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))} onFocus={e => { setFocused(true); e.target.setSelectionRange(6, 6); }} onBlur={() => setFocused(false)}
        inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" autoFocus className="absolute inset-0 w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent outline-none selection:bg-transparent" />
    </div>
  );
}

export function NdForgotPassword() {
  const [, navigate] = useLocation(); const utils = trpc.useUtils();
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false); const [code, setCode] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [wait, setWait] = useState(0);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(t); }, [wait]);

  const run = async (path: string, body: Record<string, string>, done: () => unknown) => {
    setError(""); setBusy(true);
    const failure = await post(path, body);
    if (failure) setError(failure); else await done();
    setBusy(false);
  };
  const askCode = (locale: Locale) => run("/api/auth/forgot-password", { email, locale }, () => { setSent(true); setCode(""); setWait(RESEND_SECONDS); });
  const confirm = (e: FormEvent<HTMLFormElement>, locale: Locale) => {
    e.preventDefault(); const password = String(new FormData(e.currentTarget).get("password"));
    void run("/api/auth/reset-password", { email, code, password, locale }, async () => {
      await utils.auth.me.invalidate();
      toast.success(tr(["Mot de passe modifié. Vous êtes connecté.", "تم تغيير كلمة المرور. أنت متّصل الآن.", "Password changed. You are signed in."], locale));
      navigate(nextPath());
    });
  };

  return (
    <NdShell>
      {({ locale }) => {
        const alert = <Alert text={error ? tr(ERRORS[error], locale) : ""} />;
        const submit = (label: T3, disabled = false) => <button className="nd-btn w-full" disabled={busy || disabled}>{busy ? "…" : tr(label, locale)}</button>;
        if (!sent) return (
          <Card key="email" title={tr(["Récupérer le mot de passe", "استرجاع كلمة المرور", "Recover your password"], locale)} intro={tr(["Entrez votre adresse e-mail, nous vous enverrons un code à 6 chiffres.", "أدخل بريدك الإلكتروني، وسنرسل لك رمزًا من 6 أرقام.", "Enter your email address and we will send you a 6-digit code."], locale)}>
            <form onSubmit={e => { e.preventDefault(); void askCode(locale); }} className="flex flex-col gap-4">
              <Field label={tr(["Adresse e-mail", "البريد الإلكتروني", "Email address"], locale)} type="email" required maxLength={320} autoComplete="email" autoFocus placeholder="name@exemple.tn" dir="ltr" value={email} onChange={e => setEmail(e.target.value.trim())} />
              {alert}
              {submit(["Envoyer le code", "إرسال الرمز", "Send the code"])}
            </form>
            <Link href={`/connexion${location.search}`} className="nd-link self-start text-[14px]">{tr(["Retour à la connexion", "العودة إلى تسجيل الدخول", "Back to sign in"], locale)}</Link>
          </Card>
        );
        return (
          <Card key="code" title={tr(["Entrez le code", "أدخل الرمز", "Enter the code"], locale)} intro={<>{tr(["Si un compte existe, un code a été envoyé à ", "إذا كان الحساب موجودًا، فقد أرسلنا رمزًا إلى ", "If an account exists, a code was sent to "], locale)}<bdi dir="ltr" className="inline-block max-w-full break-words font-semibold text-[var(--nd-ink)]">{email}</bdi>{tr([". Il est valable 10 minutes.", ". صالح لمدّة 10 دقائق.", ". It is valid for 10 minutes."], locale)}</>}>
            <form onSubmit={e => confirm(e, locale)} className="flex flex-col gap-4">
              <CodeInput value={code} onChange={setCode} label={tr(["Code à 6 chiffres", "الرمز من 6 أرقام", "6-digit code"], locale)} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                {wait > 0 ? <span className="text-[var(--nd-muted)]">{tr(["Renvoyer dans ", "إعادة الإرسال بعد ", "Resend in "], locale)}<bdi dir="ltr" className="tabular-nums">{`${String(Math.floor(wait / 60)).padStart(2, "0")}:${String(wait % 60).padStart(2, "0")}`}</bdi></span>
                  : <button type="button" className="nd-link" disabled={busy} onClick={() => void askCode(locale)}>{tr(["Renvoyer le code", "إعادة إرسال الرمز", "Resend the code"], locale)}</button>}
                <button type="button" className="nd-link" onClick={() => { setSent(false); setError(""); }}>{tr(["Changer d'adresse", "تغيير البريد", "Change address"], locale)}</button>
              </div>
              <Field label={tr(["Nouveau mot de passe", "كلمة المرور الجديدة", "New password"], locale)} name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" placeholder={tr(["10 caractères minimum", "10 أحرف على الأقل", "At least 10 characters"], locale)} dir={locale === "ar" ? "rtl" : "ltr"} />
              {alert}
              {submit(["Confirmer", "تأكيد", "Confirm"], code.length < 6)}
            </form>
          </Card>
        );
      }}
    </NdShell>
  );
}
