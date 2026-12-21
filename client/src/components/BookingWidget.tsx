import { FormEvent, useEffect, useMemo, useState } from "react";
import { CalendarCheck, ChevronLeft, ChevronRight, Clock, Download, MessageCircle } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { RequestConfig, tr } from "@/lib/verticals";
import { RequestForm } from "@/pages/directory/RequestForm";
import { whatsappUrl } from "@/pages/directory/shared";

const field = "h-11 w-full rounded-lg border border-[#dee2d6] bg-white px-3 outline-none focus:border-[#004e89]";
const pad = (n: number) => String(n).padStart(2, "0");
const localeTag = (l: Locale) => (l === "ar" ? "ar-TN" : l === "fr" ? "fr-FR" : "en-GB");

export type BookingEntry = { id: number; title: string; slug: string; address?: string | null; contactPhone?: string | null; contactWhatsapp?: string | null };

function icsFile(title: string, service: string, date: string, time: string, durationMin: number, reference: string) {
  const [y, mo, d] = date.split("-").map(Number); const [h, mi] = time.split(":").map(Number);
  const start = new Date(Date.UTC(y, mo - 1, d, h, mi)); const end = new Date(start.getTime() + durationMin * 60_000);
  const fmt = (x: Date) => `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00`;
  // Heure locale « flottante » (sans fuseau) : l'agenda l'affiche telle quelle.
  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ras Jebel Digital//RDV//FR", "BEGIN:VEVENT", `UID:${reference}@rasjebel`, `DTSTAMP:${fmt(new Date())}Z`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`, `SUMMARY:${service} — ${title}`, `DESCRIPTION:Réf. ${reference}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
}

function BookingFlow({ entry, locale, services, wide }: { entry: BookingEntry; locale: Locale; wide?: boolean; services: { id: number; name: string; durationMin: number; priceLabel: string | null }[] }) {
  const auth = useAuth();
  const [serviceId, setServiceId] = useState(services[0].id);
  const config = trpc.booking.config.useQuery({ entryId: entry.id });
  const today = config.data?.today ?? "";
  const [view, setView] = useState<{ y: number; m: number } | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [done, setDone] = useState<{ reference: string; status: string; date: string; time: string; durationMin: number; serviceName: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (today && !view) { const [y, m] = today.split("-").map(Number); setView({ y, m }); } }, [today, view]);
  const month = view ? `${view.y}-${pad(view.m)}` : "";
  const days = trpc.booking.days.useQuery({ entryId: entry.id, serviceId, month }, { enabled: Boolean(month) });
  const slots = trpc.booking.slots.useQuery({ entryId: entry.id, serviceId, date: date ?? "" }, { enabled: Boolean(date) });
  const utils = trpc.useUtils();
  const create = trpc.booking.create.useMutation({
    onSuccess: r => { setDone({ reference: r.reference, status: r.status, date: r.date, time: r.time, durationMin: r.durationMin, serviceName: r.serviceName }); utils.booking.days.invalidate(); },
    onError: e => { setError(e.message); utils.booking.slots.invalidate(); utils.booking.days.invalidate(); setTime(null); },
  });
  const service = services.find(s => s.id === serviceId)!;
  const available = useMemo(() => new Set(days.data?.days ?? []), [days.data]);

  const grid = useMemo(() => {
    if (!view) return [];
    const first = new Date(Date.UTC(view.y, view.m - 1, 1)); const offset = (first.getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => `${view.y}-${pad(view.m)}-${pad(i + 1)}`)] as (string | null)[];
  }, [view]);
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(localeTag(locale), { weekday: locale === "ar" ? "narrow" : "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 5 + i)))), [locale]);
  const monthLabel = view ? new Intl.DateTimeFormat(localeTag(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(view.y, view.m - 1, 1))) : "";
  const dayLabel = date ? new Intl.DateTimeFormat(localeTag(locale), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)) : "";
  const lastMonth = days.data?.lastDay ? days.data.lastDay.slice(0, 7) : month;
  const canPrev = view && today ? month > today.slice(0, 7) : false;
  const canNext = view ? month < lastMonth : false;
  const shift = (delta: number) => { if (!view) return; const d = new Date(Date.UTC(view.y, view.m - 1 + delta, 1)); setView({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 }); setDate(null); setTime(null); };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!date || !time) return;
    setError(null);
    const f = new FormData(event.currentTarget);
    create.mutate({ entryId: entry.id, serviceId, date, time, name: String(f.get("name")), phone: String(f.get("phone")), note: String(f.get("note") ?? "") || undefined });
  };

  if (done) {
    const wa = whatsappUrl(entry.contactWhatsapp || entry.contactPhone, `Rendez-vous ${done.reference} — ${done.serviceName} le ${done.date} à ${done.time}`);
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5" role="status">
        <p className="flex items-center gap-2 text-lg font-extrabold text-emerald-900"><CalendarCheck size={20} />{done.status === "confirmed" ? tr(["Rendez-vous confirmé", "تم تأكيد الموعد", "Appointment confirmed"], locale) : tr(["Demande envoyée — en attente de confirmation", "تم إرسال الطلب — في انتظار التأكيد", "Request sent — awaiting confirmation"], locale)}</p>
        <p className="mt-2 text-sm text-emerald-900">{done.serviceName} · {new Intl.DateTimeFormat(localeTag(locale), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${done.date}T00:00:00Z`))} · {done.time}</p>
        <p className="mt-1 text-sm">{tr(["Référence", "المرجع", "Reference"], locale)} : <strong className="font-mono">{done.reference}</strong></p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={icsFile(entry.title, done.serviceName, done.date, done.time, done.durationMin, done.reference)} download={`rdv-${done.reference}.ics`} className="inline-flex h-10 items-center gap-2 rounded-full border bg-white px-4 text-sm font-bold"><Download size={15} />{tr(["Ajouter au calendrier", "أضف إلى التقويم", "Add to calendar"], locale)}</a>
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1f9d55] px-4 text-sm font-bold text-white"><MessageCircle size={15} />WhatsApp</a>}
          <Link href="/rendez-vous/suivi" className="inline-flex h-10 items-center rounded-full border bg-white px-4 text-sm font-bold">{tr(["Suivre ou annuler", "متابعة أو إلغاء", "Track or cancel"], locale)}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#dee2d6] bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select aria-label={tr(["Service", "الخدمة", "Service"], locale)} value={serviceId} onChange={e => { setServiceId(Number(e.target.value)); setDate(null); setTime(null); }} className={`${field} !h-10 !w-auto min-w-[200px] font-semibold`}>
          {services.map(s => <option key={s.id} value={s.id}>{s.name}{s.priceLabel ? ` — ${s.priceLabel}` : ""}</option>)}
        </select>
        <span className="inline-flex items-center gap-1.5 text-sm text-slate-600"><Clock size={15} />{service.durationMin} {tr(["min", "د", "mins"], locale)}</span>
      </div>

      <div className={`mt-5 grid gap-6 ${wide ? "md:grid-cols-[1.2fr_1fr]" : ""}`}>
        <div>
          <div className="flex items-center justify-between">
            <button type="button" aria-label="←" disabled={!canPrev} onClick={() => shift(-1)} className="grid h-9 w-9 place-items-center rounded-full border disabled:opacity-30"><ChevronLeft size={16} /></button>
            <strong className="capitalize">{monthLabel}</strong>
            <button type="button" aria-label="→" disabled={!canNext} onClick={() => shift(1)} className="grid h-9 w-9 place-items-center rounded-full border disabled:opacity-30"><ChevronRight size={16} /></button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1.5 text-center text-xs font-bold uppercase text-slate-400">{weekdays.map(w => <span key={w}>{w}</span>)}</div>
          <div className="mt-1.5 grid grid-cols-7 gap-1.5" role="grid" aria-label={monthLabel}>
            {grid.map((d, i) => d === null ? <span key={`b${i}`} /> : (
              <button key={d} type="button" disabled={!available.has(d)} aria-pressed={d === date} aria-label={d} onClick={() => { setDate(d); setTime(null); }}
                className={`aspect-square rounded-full text-sm font-semibold transition ${d === date ? "bg-[#004e89] text-white" : available.has(d) ? "bg-[#e6eef8] text-[#004e89] hover:bg-[#cfe0f3]" : "text-slate-300"}`}>{Number(d.slice(8))}</button>
            ))}
          </div>
          {days.data && !days.data.days.length && <p className="mt-3 text-sm text-slate-500">{tr(["Aucun créneau libre ce mois-ci.", "لا توجد مواعيد شاغرة هذا الشهر.", "No free slots this month."], locale)}</p>}
        </div>

        <div>
          <h3 className="font-extrabold capitalize">{date ? dayLabel : tr(["Choisissez un jour", "اختر يوماً", "Pick a day"], locale)}</h3>
          <div className="mt-3 grid max-h-72 grid-cols-2 gap-2 overflow-auto pe-1">
            {slots.data?.slots.map(s => <button key={s} type="button" aria-pressed={s === time} onClick={() => setTime(s)} className={`h-11 rounded-lg border text-sm font-bold ${s === time ? "border-[#004e89] bg-[#e6eef8] text-[#004e89]" : "hover:border-[#004e89]"}`}>{s}</button>)}
          </div>
          {date && slots.data && !slots.data.slots.length && <p className="mt-3 text-sm text-slate-500">{tr(["Plus de créneau ce jour-là.", "لا توجد مواعيد في هذا اليوم.", "No slots left that day."], locale)}</p>}
        </div>
      </div>

      {date && time && (
        <form onSubmit={submit} className="mt-6 grid gap-3 border-t pt-5">
          <p className="font-bold">{service.name} · {dayLabel} · {time}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-bold">{tr(["Nom", "الاسم", "Name"], locale)}<input name="name" required minLength={2} defaultValue={auth.user?.name ?? ""} className={field} /></label>
            <label className="grid gap-1.5 text-sm font-bold">{tr(["Téléphone", "الهاتف", "Phone"], locale)}<input name="phone" required minLength={8} inputMode="tel" className={field} /></label>
          </div>
          <label className="grid gap-1.5 text-sm font-bold">{tr(["Message (facultatif)", "رسالة (اختياري)", "Note (optional)"], locale)}<textarea name="note" maxLength={500} className={`${field} min-h-16 py-2`} /></label>
          {error && <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>}
          <button disabled={create.isPending} className="inline-flex h-11 items-center justify-center rounded-full bg-[#004e89] px-5 text-sm font-bold text-white disabled:opacity-60">{create.isPending ? "…" : tr(["Confirmer le rendez-vous", "تأكيد الموعد", "Confirm appointment"], locale)}</button>
        </form>
      )}
    </div>
  );
}

/** Calendrier de réservation si le professionnel a configuré services et horaires ; sinon formulaire de demande classique. */
export function BookingOrRequest({ entry, locale, fallback, wide }: { entry: BookingEntry; locale: Locale; fallback?: RequestConfig; wide?: boolean }) {
  const config = trpc.booking.config.useQuery({ entryId: entry.id });
  if (config.isLoading) return <p className="text-sm text-slate-500">…</p>;
  if (config.data?.bookable) return <BookingFlow entry={entry} locale={locale} services={config.data.services} wide={wide} />;
  return fallback ? <RequestForm config={fallback} entryId={entry.id} targetTitle={entry.title} targetWhatsapp={entry.contactWhatsapp || entry.contactPhone} locale={locale} /> : null;
}
