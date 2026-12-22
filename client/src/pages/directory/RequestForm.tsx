import { FormEvent, useState } from "react";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { Field, RequestConfig, tr } from "@/lib/verticals";
import { Label, btnPrimary, card, inputCls, whatsappUrl } from "./shared";

export function FieldInput({ field, locale, name, defaultValue }: { field: Field; locale: Locale; name?: string; defaultValue?: string }) {
  const n = name ?? field.key;
  if (field.type === "textarea") return <textarea name={n} required={field.required} defaultValue={defaultValue} className={`${inputCls} min-h-24 py-2`} />;
  if (field.type === "select") return <select name={n} required={field.required} className={inputCls} defaultValue={defaultValue ?? ""}><option value="">—</option>{field.options?.map(o => <option key={o}>{o}</option>)}</select>;
  return <input name={n} required={field.required} defaultValue={defaultValue} type={field.type === "number" ? "number" : field.type === "date" || field.type === "time" || field.type === "url" ? field.type : "text"} min={field.type === "number" ? 0 : undefined} className={inputCls} />;
}

export function RequestForm({ config, entryId, businessId, targetTitle, targetWhatsapp, locale, defaults }: { config: RequestConfig; entryId?: number; businessId?: number; targetTitle?: string; targetWhatsapp?: string | null; locale: Locale; defaults?: Record<string, string> }) {
  const [done, setDone] = useState<{ reference: string; wa: string | null } | null>(null);
  const mutation = trpc.requests.create.useMutation({
    onError: e => toast.error(e.message),
  });
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload: Record<string, string> = { ...(defaults ?? {}) };
    for (const field of config.fields) { const v = String(form.get(field.key) ?? "").trim(); if (v) payload[field.key] = v; }
    const name = String(form.get("name")); const phone = String(form.get("phone"));
    const preferredDate = String(form.get("preferredDate") ?? "");
    const message = String(form.get("message") ?? "");
    const res = await mutation.mutateAsync({ kind: config.kind, entryId, businessId, name, phone, email: String(form.get("email") ?? ""), preferredDate: preferredDate || undefined, message: message || undefined, payload });
    const lines = [`${tr(config.title, locale)} — ${targetTitle ?? ""}`, `Réf. ${res.reference}`, `${name} · ${phone}`, preferredDate && `${tr(config.dateLabel ?? ["Date", "التاريخ", "Date"], locale)}: ${preferredDate}`, ...Object.entries(payload).map(([k, v]) => `${k}: ${v}`), message].filter(Boolean).join("\n");
    setDone({ reference: res.reference, wa: whatsappUrl(targetWhatsapp ?? res.target?.whatsapp ?? res.target?.phone, lines) });
  };
  if (done) {
    return (
      <div className={`${card} bg-emerald-50`} role="status">
        <p className="font-bold text-emerald-900">{tr(["Demande envoyée.", "تم إرسال الطلب.", "Request sent."], locale)} <span className="font-mono">{done.reference}</span></p>
        <p className="mt-1 text-sm text-emerald-800">{tr(["Elle sera transmise au professionnel. Gardez la référence.", "سيتم تمريرها للمهني. احتفظ بالمرجع.", "It will be passed on to the professional. Keep the reference."], locale)}</p>
        {done.wa && <a href={done.wa} target="_blank" rel="noreferrer" className={`${btnPrimary} mt-4 bg-[#1f9d55]`}><MessageCircle size={16} />{tr(["Confirmer par WhatsApp", "التأكيد عبر واتساب", "Confirm on WhatsApp"], locale)}</a>}
      </div>
    );
  }
  return (
    <form onSubmit={submit} className={`${card} grid gap-3`}>
      <h2 className="text-xl font-extrabold">{tr(config.title, locale)}</h2>
      <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} className={inputCls} /></Label>
      <Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" required minLength={6} inputMode="tel" className={inputCls} /></Label>
      {config.dateLabel && <Label text={tr(config.dateLabel, locale)}><input name="preferredDate" type="date" required className={inputCls} /></Label>}
      {config.fields.map(f => <Label key={f.key} text={tr(f.label, locale)}><FieldInput field={f} locale={locale} /></Label>)}
      <Label text={tr(["Message (facultatif)", "رسالة (اختياري)", "Message (optional)"], locale)}><textarea name="message" className={`${inputCls} min-h-20 py-2`} /></Label>
      <button disabled={mutation.isPending} className={btnPrimary}>{mutation.isPending ? "…" : tr(config.cta, locale)}</button>
    </form>
  );
}
