import { ReactNode, useState } from "react";
import { Link } from "wouter";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { startLogin } from "@/const";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";

export function Shell({ children, tone = "light" }: { children: (ctx: { locale: Locale }) => ReactNode; tone?: "light" | "green" }) {
  const { locale, setLocale, t } = useLocale();
  return (
    <div className={`min-h-screen text-[#0c1514] ${tone === "green" ? "bg-[#f7faf7]" : "bg-[#f8fafc]"}`} dir={locale === "ar" ? "rtl" : "ltr"}>
      <Header locale={locale} setLocale={setLocale} t={t} />
      <main className="container py-10 lg:py-14">{children({ locale })}</main>
      <Footer t={t} locale={locale} />
    </div>
  );
}

export function Hero({ eyebrow, title, intro, back }: { eyebrow?: string; title: string; intro?: string; back?: { href: string; label: string } }) {
  return (
    <section className="rounded-[28px] bg-[#0c1514] px-6 py-10 text-white sm:px-10">
      {back && <Link href={back.href} className="mb-4 inline-block text-sm font-bold text-[#fcb07e]">← {back.label}</Link>}
      <p className="text-sm font-bold uppercase tracking-[.16em] text-[#fcb07e]">{eyebrow ?? "RAS JEBEL DIGITAL"}</p>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">{title}</h1>
      {intro && <p className="mt-4 max-w-3xl text-white/70">{intro}</p>}
    </section>
  );
}

export const inputCls = "h-11 w-full rounded-lg border border-[#dee2d6] bg-white px-3 font-normal outline-none focus:border-[#004e89]";
export const btnPrimary = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#004e89] px-5 text-sm font-bold text-white disabled:opacity-60";
export const btnGhost = "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#dee2d6] bg-white px-4 text-sm font-bold";
export const card = "rounded-2xl border border-[#dee2d6] bg-white p-5 shadow-sm";

export function Label({ text, children }: { text: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-bold">{text}{children}</label>;
}

export function Empty({ text }: { text: string }) {
  return <div className="mt-8 rounded-2xl border border-dashed border-[#c9d0c1] bg-white p-10 text-center text-slate-500">{text}</div>;
}

export function LoginPrompt({ locale, why }: { locale: Locale; why?: string }) {
  const [loginError, setLoginError] = useState<string | null>(null);
  const msg = tr(["Connectez-vous pour continuer", "سجّل الدخول للمتابعة", "Sign in to continue"], locale);
  return (
    <div className={`${card} mt-8 text-center`}>
      <p className="font-bold">{why ?? msg}</p>
      {loginError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">{loginError}</p>}
      <button type="button" className={`${btnPrimary} mt-4`} onClick={() => {
        try {
          startLogin();
        } catch (error) {
          const configurationError = error instanceof Error && error.message === "Manus login is not configured";
          const message = configurationError
            ? tr([
              "La connexion n’est pas configurée. Ajoutez MANUS_PROJECT_ID et MANUS_OAUTH_PORTAL_URL dans .env.",
              "تسجيل الدخول غير مهيّأ. أضف MANUS_PROJECT_ID وMANUS_OAUTH_PORTAL_URL إلى ملف .env.",
              "Sign-in is not configured. Add MANUS_PROJECT_ID and MANUS_OAUTH_PORTAL_URL to .env.",
            ], locale)
            : error instanceof Error && error.message.trim()
              ? error.message
              : tr([
                "Connexion indisponible. Réessayez plus tard.",
                "تسجيل الدخول غير متاح. حاول مرة أخرى لاحقاً.",
                "Sign-in is unavailable. Please try again later.",
              ], locale);
          setLoginError(message);
        }
      }}>
        {tr(["Se connecter", "تسجيل الدخول", "Sign in"], locale)}
      </button>
    </div>
  );
}

export const digits = (value?: string | null) => (value ?? "").replace(/[^\d]/g, "");
export function whatsappUrl(phone: string | null | undefined, text: string) {
  const d = digits(phone);
  if (!d) return null;
  const full = d.length === 8 ? `216${d}` : d;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export const t3 = (locale: Locale) => (v: T3) => tr(v, locale);
export function formatDate(value: string | Date | null | undefined, locale: Locale) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(locale === "ar" ? "ar-TN" : locale === "fr" ? "fr-FR" : "en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

/** Avis publié par l'administration (gardes de pharmacie, horaires de bus). */
export function PracticalNotice({ kind }: { kind: "pharmacyGuards" | "busNotices" }) {
  const notices = trpc.practical.notices.useQuery();
  const notice = notices.data?.[kind];
  if (!notice?.text) return null;
  return (
    <aside role="note" className="container mt-6 rounded-2xl border border-[#fcb07e] bg-[#fee7d4]/60 p-4 text-sm">
      <p className="whitespace-pre-line font-semibold text-[#0c1514]">{notice.text}</p>
      <p className="mt-1 text-xs text-slate-500">{new Date(notice.updatedAt).toLocaleDateString()}</p>
    </aside>
  );
}
