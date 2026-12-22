import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useLocale } from "@/components/marketplace";
import { AdminShell } from "@/nd/admin/AdminShell";
import { NdShell } from "@/nd/Layout";
import { ProSpace } from "@/nd/pro/ProShell";
import "@/nd/nd.css";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";

/** Cadre des pages du nouveau design : espace pro, administration ou site public selon l'adresse. */
export function Shell({ children }: { children: (ctx: { locale: Locale }) => ReactNode; tone?: "light" | "green" }) {
  const [path] = useLocation();
  if (path.startsWith("/pro/")) return <ProSpace>{({ locale }) => children({ locale })}</ProSpace>;
  if (path.startsWith("/admin")) return <AdminShell>{locale => children({ locale })}</AdminShell>;
  return <NdShell>{({ locale }) => <div className="nd-container py-6 lg:py-8">{children({ locale })}</div>}</NdShell>;
}

export function Hero({ eyebrow, title, intro, back }: { eyebrow?: string; title: string; intro?: string; back?: { href: string; label: string } }) {
  const [path] = useLocation(); const inside = path.startsWith("/pro/") || path.startsWith("/admin"); // le menu latéral suffit
  return (
    <div className="mb-6">
      {back && !inside && <Link href={back.href} className="nd-link mb-2 inline-flex items-center gap-1.5 text-[14px]"><span aria-hidden className="rtl:rotate-180">←</span>{back.label}</Link>}
      {eyebrow && eyebrow !== title && <p className="text-[13px] font-semibold text-[var(--nd-muted)]">{eyebrow}</p>}
      <h1 className="text-[28px] font-extrabold leading-tight sm:text-[32px]"><bdi>{title}</bdi></h1>
      {intro && <p className="mt-1 max-w-3xl text-[14.5px] text-[var(--nd-muted)]">{intro}</p>}
    </div>
  );
}

export const inputCls = "nd-input h-11 font-normal";
export const btnPrimary = "nd-btn nd-btn--m border-transparent";
export const btnGhost = "nd-btn nd-btn--m border-[var(--nd-line)] bg-white text-[var(--nd-ink)] hover:text-[var(--nd-brand)]";
export const card = "nd-card p-5";

export function Label({ text, children }: { text: string; children: ReactNode }) {
  return <label className="flex flex-col gap-1.5"><span className="nd-label">{text}</span>{children}</label>;
}

export function Empty({ text }: { text: string }) {
  return <div className="nd-card mt-6 p-10 text-center text-[var(--nd-muted)]">{text}</div>;
}

export function LoginPrompt({ locale, why }: { locale: Locale; why?: string }) {
  const msg = tr(["Connectez-vous pour continuer", "سجّل الدخول للمتابعة", "Sign in to continue"], locale);
  return (
    <div className={`${card} mt-8 text-center`}>
      <p className="font-bold">{why ?? msg}</p>
      <Link href={`/connexion?next=${encodeURIComponent(window.location.pathname + window.location.search)}`} className={`${btnPrimary} mt-4`}>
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
