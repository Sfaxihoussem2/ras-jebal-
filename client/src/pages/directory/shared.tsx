import { ReactNode } from "react";
import { Link } from "wouter";
import { Footer, Header, useLocale } from "@/components/marketplace";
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
  const msg = tr(["Connectez-vous pour continuer", "سجّل الدخول للمتابعة", "Sign in to continue"], locale);
  return (
    <div className={`${card} mt-8 text-center`}>
      <p className="font-bold">{why ?? msg}</p>
      <Link href="/connexion" className={`${btnPrimary} mt-4`}>
        {tr(["Se connecter", "تسجيل الدخول", "Sign in"], locale)}
      </Link>
    </div>
  );
}

/**
 * Small operational notice used above time-sensitive local-service listings.
 * Keep the wording cautious because duty schedules can change.
 */
export function PracticalNotice({ kind }: { kind: "pharmacyGuards" | "busNotices" }) {
  const { locale } = useLocale();
  const message =
    kind === "pharmacyGuards"
      ? tr(
          [
            "Les pharmacies de garde et leurs horaires peuvent changer. Vérifiez les informations auprès de la pharmacie ou des sources officielles avant de vous déplacer.",
            "تنجم تتبدّل صيدليات الحراسة والتوقيت متاعها. ثبّت من المعلومات مع الصيدلية أو المصادر الرسمية قبل ما تمشي.",
            "On-duty pharmacies and opening hours may change. Confirm details with the pharmacy or official sources before travelling.",
          ],
          locale
        )
      : tr(
          [
            "Les horaires et itinéraires peuvent changer. Vérifiez les informations auprès des transports ou des sources officielles avant votre départ.",
            "التوقيتات والمسارات تنجم تتبدّل. ثبّت المعلومة مع شركة النقل أو المصادر الرسمية قبل ما تمشي.",
            "Schedules and routes may change. Confirm details with the transport operator or official sources before travelling.",
          ],
          locale
        );

  return (
    <aside className="container mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="note">
      {message}
    </aside>
  );
}

/** Format API timestamps consistently across the supported interface languages. */
export function formatDate(value: string | number | Date | null | undefined, locale: Locale): string {
  if (value == null || value === "") return "—";

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const language = locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR";
  return new Intl.DateTimeFormat(language, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function whatsappUrl(
  phone: string | null | undefined,
  text?: string | string[]
): string | null {
  const digits = phone?.replace(/\D/g, "");
  if (!digits) return null;

  const message = Array.isArray(text) ? text.join("\n") : text;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${query}`;
}
