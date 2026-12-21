import { FormEvent, useState } from "react";
import { Bell } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/verticals";

const cls = "h-11 w-full rounded-lg border border-[#dee2d6] bg-white px-3 font-normal outline-none focus:border-[#004e89]";

/** Formulaire d'abonnement à une alerte (emploi, offres, ligne de louage), honnête sur les canaux réellement actifs. */
export function AlertSubscribe({ topic, locale, title, children }: { topic: string; locale: Locale; title?: string; children?: React.ReactNode }) {
  const auth = useAuth();
  const channels = trpc.account.channels.useQuery();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const subscribe = trpc.account.subscribeAlert.useMutation({
    onSuccess: r => setMessage({ ok: true, text: r.status === "confirmed"
      ? tr(["Alerte activée. Vous serez prévenu dans l'application.", "تم تفعيل التنبيه وستصلك الإشعارات داخل التطبيق.", "Alert enabled. You will be notified in the app."], locale)
      : tr(["Dernière étape : ouvrez le lien de confirmation que nous venons de vous envoyer.", "الخطوة الأخيرة: افتح رابط التأكيد الذي أرسلناه لك.", "Last step: open the confirmation link we just sent you."], locale) }),
    onError: e => setMessage({ ok: false, text: e.message }),
  });
  const external = channels.data?.email || channels.data?.sms;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const line = String(form.get("line") ?? "").trim();
    subscribe.mutate({ topic: line ? `${topic}${line}` : topic, contact: String(form.get("contact") ?? "").trim() || undefined });
  };
  return (
    <form onSubmit={submit} className="grid content-start gap-3 rounded-2xl border border-[#dee2d6] bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-extrabold"><Bell size={18} />{title}</h2>
      {children}
      {(external || auth.isAuthenticated) ? (
        <label className="grid gap-1.5 text-sm font-bold">
          {auth.isAuthenticated
            ? tr(["E-mail ou téléphone (facultatif)", "البريد أو الهاتف (اختياري)", "Email or phone (optional)"], locale)
            : tr(["E-mail ou téléphone", "البريد أو الهاتف", "Email or phone"], locale)}
          <input name="contact" required={!auth.isAuthenticated} className={cls} placeholder={auth.isAuthenticated ? tr(["Vide = notifications dans l'application", "فارغ = إشعارات داخل التطبيق", "Empty = in-app notifications"], locale) : ""} />
        </label>
      ) : (
        <p role="note" className="rounded-xl border border-[#fcb07e] bg-[#fee7d4]/60 p-3 text-sm font-semibold">
          {tr(["Les alertes par e-mail et SMS ne sont pas encore activées. Connectez-vous pour recevoir les alertes dans l'application.", "التنبيهات عبر البريد والرسائل غير مفعّلة بعد. سجّل الدخول لتصلك داخل التطبيق.", "Email and SMS alerts are not enabled yet. Sign in to receive alerts in the app."], locale)}
        </p>
      )}
      <button disabled={subscribe.isPending || (!external && !auth.isAuthenticated)} className="inline-flex h-11 items-center justify-center rounded-full bg-[#004e89] px-5 text-sm font-bold text-white disabled:opacity-60">
        {tr(["Activer l'alerte", "تفعيل التنبيه", "Enable alert"], locale)}
      </button>
      {message && <p role={message.ok ? "status" : "alert"} className={`text-sm font-semibold ${message.ok ? "text-emerald-800" : "text-rose-700"}`}>{message.text}</p>}
    </form>
  );
}
