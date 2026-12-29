import { FormEvent, useState } from "react";
import { Link, useRoute } from "wouter";
import { Check, Clock, MapPin, Minus, Phone, Plus, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { NdShell } from "@/nd/Layout";

/* Réservation de table — Figma « M1 · Réservation de tables ». */
const DAYS = 6;
const tunis = () => new Date(Date.now() + 3_600_000);
const pill = (on: boolean) => `rounded-full border px-4 py-1.5 text-[13px] font-bold ${on ? "border-[#12a862] bg-[#2ef59a]" : "border-[var(--nd-line)] bg-white"}`;
const box = (on: boolean) => `rounded-lg border px-2 py-2 text-[13px] font-bold disabled:text-[#b6bec6] disabled:line-through ${on ? "border-[#0e5e6f] bg-[#0e5e6f] text-white" : "border-[var(--nd-line)] bg-white"}`;
const field = "mt-1 h-11 w-full rounded-lg border border-[var(--nd-line)] px-3 text-[14px]";

export default function TableBooking() {
  const [, params] = useRoute<{ slug: string }>("/commerces/:slug/reserver"); const slug = params?.slug ?? "";
  const page = trpc.tables.page.useQuery({ slug }, { enabled: Boolean(slug), retry: false });
  const today = tunis().toISOString().slice(0, 10);
  const [people, setPeople] = useState(2); const [date, setDate] = useState(today); const [time, setTime] = useState("");
  const [zone, setZone] = useState(""); const [tableId, setTableId] = useState<number | null>(null); const [open, setOpen] = useState(false); const [done, setDone] = useState("");
  const taken = trpc.tables.taken.useQuery({ slug, date, time }, { enabled: Boolean(time) });
  const book = trpc.tables.book.useMutation({ onSuccess: r => setDone(r.reference), onError: () => { setTableId(null); void taken.refetch(); } });
  const data = page.data; const zones = Array.from(new Set(data?.tables.map(t => t.zone) ?? [])); const current = zone || zones[0] || "";
  const slots = data?.config.slots.split(",") ?? []; const past = (t: string) => `${date}T${t}` <= tunis().toISOString().slice(0, 16);
  const chosen = data?.tables.find(t => t.id === tableId);
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!tableId) return; const f = new FormData(e.currentTarget); book.mutate({ slug, tableId, date, time, people, name: String(f.get("name")), phone: String(f.get("phone")) }); };
  const reset = () => { setOpen(false); setDone(""); setTableId(null); book.reset(); void taken.refetch(); };

  return (
    <NdShell>
      {({ locale }) => {
        const day = (i: number) => { const d = new Date(tunis().getTime() + i * 86_400_000); return { value: d.toISOString().slice(0, 10), week: new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale, { weekday: "short", timeZone: "UTC" }).format(d), num: d.getUTCDate() }; };
        if (page.isLoading) return <div className="nd-container py-16"><div className="h-80 animate-pulse rounded-2xl bg-black/5" /></div>;
        if (!data || !data.config.reservation || !data.tables.length) return <div className="nd-container py-16 text-center"><p>{tr(["La réservation n’est pas disponible pour cet établissement.", "الحجز غير متاح في هذا المحل.", "Booking is not available here."], locale)}</p><Link href={`/commerces/${slug}`} className="nd-link">{tr(["Retour à la fiche", "الرجوع للصفحة", "Back"], locale)}</Link></div>;
        const b = data.business; const [main, ...side] = data.photos;
        return (
          <div className="bg-white pb-14"><div className="nd-container">
            <nav className="flex flex-wrap gap-2 py-4 text-[13px] text-[#64748b]"><Link href="/">{tr(["Accueil", "الرئيسية", "Home"], locale)}</Link><span>/</span><span>{tr(["Réserver une table", "احجز طاولة", "Book a table"], locale)}</span><span>/</span><Link href={`/commerces/${slug}`} className="font-bold text-[#07131f]"><bdi>{b.name}</bdi></Link></nav>
            {main && <div className="grid gap-2 lg:h-[380px] lg:grid-cols-[2fr_1fr] lg:grid-rows-2"><img src={main.url} alt={main.caption ?? b.name} className={`h-64 w-full rounded-2xl object-cover lg:row-span-2 lg:h-full ${side.length ? "" : "lg:col-span-2"}`} />{side.slice(0, 2).map(p => <img key={p.id} src={p.url} alt={p.caption ?? ""} className="hidden h-full min-h-0 w-full rounded-2xl object-cover lg:block" />)}</div>}
            <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_370px]">
              <div>
                <h1 className="text-[34px] font-extrabold"><bdi>{b.name}</bdi></h1>
                <p className="text-[13.5px] text-[#64748b]"><bdi>{b.category}</bdi></p>
                {b.description && <p className="mt-3 text-[15px] leading-[1.7]">{b.description}</p>}
                <h2 className="mb-3 mt-7 text-[19px] font-extrabold">{tr(["Les espaces", "الفضاءات", "Spaces"], locale)}</h2>
                <div className="grid gap-3 sm:grid-cols-3">{zones.map(z => { const list = data.tables.filter(t => t.zone === z); return <button key={z} type="button" onClick={() => { setZone(z); setTableId(null); }} className={`rounded-xl border p-4 text-start ${current === z ? "border-[#0e5e6f] bg-[#f1f8f9]" : "border-[var(--nd-line)]"}`}><strong className="block"><bdi>{z}</bdi></strong><span className="text-[12.5px] text-[#64748b]">{list.reduce((n, t) => n + t.seats, 0)} {tr(["places", "مكانًا", "seats"], locale)} · {list.length} {tr(["tables", "طاولات", "tables"], locale)}</span></button>; })}</div>
                <h2 className="mb-3 mt-7 text-[19px] font-extrabold">{tr(["Infos pratiques", "معلومات عملية", "Practical information"], locale)}</h2>
                <dl className="grid gap-4 rounded-2xl border border-[var(--nd-line)] p-5">{([[Clock, tr(["Horaires", "أوقات العمل", "Hours"], locale), b.hours], [MapPin, tr(["Adresse", "العنوان", "Address"], locale), b.address], [Phone, tr(["Téléphone", "الهاتف", "Phone"], locale), b.phone]] as const).filter(r => r[2]).map(([Icon, label, value]) => <div key={label} className="flex items-center gap-3"><span className="rounded-lg bg-[#e8f0ff] p-2 text-[#0e5e6f]"><Icon size={17} aria-hidden /></span><div><dt className="text-[11.5px] text-[#64748b]">{label}</dt><dd className="text-[14px] font-bold"><bdi>{value}</bdi></dd></div></div>)}</dl>
              </div>
              <aside className="rounded-2xl border border-[var(--nd-line)] p-4 shadow-lg lg:sticky lg:top-4">
                <h2 className="text-[19px] font-extrabold">{tr(["Réservez votre table", "احجز طاولتك", "Book your table"], locale)}</h2>
                <div className="mt-3 flex items-center justify-between"><span className="text-[13px] font-bold">{tr(["Personnes", "عدد الأشخاص", "People"], locale)}</span><span className="flex items-center gap-3 rounded-full border border-[var(--nd-line)] p-1"><button type="button" aria-label="-" onClick={() => { setPeople(Math.max(1, people - 1)); setTableId(null); }} className="grid size-7 place-items-center rounded-full bg-[#f1f3f5]"><Minus size={14} /></button><strong>{people}</strong><button type="button" aria-label="+" onClick={() => { setPeople(Math.min(30, people + 1)); setTableId(null); }} className="grid size-7 place-items-center rounded-full bg-[#0e5e6f] text-white"><Plus size={14} /></button></span></div>
                <div className="mt-3 grid grid-cols-6 gap-1.5">{Array.from({ length: DAYS }, (_, i) => day(i)).map(d => <button key={d.value} type="button" aria-pressed={date === d.value} onClick={() => { setDate(d.value); setTime(""); setTableId(null); }} className={box(date === d.value)}><span className="block truncate text-[10px] font-normal">{d.week}</span>{d.num}</button>)}</div>
                <p className="mb-2 mt-4 text-[13px] font-bold">{tr(["Heure", "الوقت", "Time"], locale)}</p>
                <div className="grid grid-cols-4 gap-1.5">{slots.map(t => <button key={t} type="button" disabled={past(t)} aria-pressed={time === t} onClick={() => { setTime(t); setTableId(null); }} className={box(time === t)}>{t}</button>)}</div>
                <p className="mb-2 mt-4 text-[13px] font-bold">{tr(["Emplacement", "المكان", "Area"], locale)}</p>
                <div className="flex flex-wrap gap-2">{zones.map(z => <button key={z} type="button" aria-pressed={current === z} onClick={() => { setZone(z); setTableId(null); }} className={pill(current === z)}>{z}</button>)}</div>
                <button type="button" disabled={!time || past(time)} onClick={() => setOpen(true)} className="nd-btn nd-btn--neon nd-btn--m mt-4 w-full justify-center disabled:opacity-50">{tr(["Continuer : choisir la table", "متابعة: اختيار الطاولة", "Continue: choose a table"], locale)}</button>
              </aside>
            </div>
          </div>
          {open && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true">
            {done ? <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#e3f8ee] text-[#12a862]"><Check size={28} /></span>
              <h2 className="mt-3 text-[20px] font-extrabold">{tr(["Réservation confirmée", "تمّ تأكيد حجزك", "Booking confirmed"], locale)}</h2>
              <p className="text-[13px] text-[#64748b]">{tr(["Référence", "رقم الحجز", "Reference"], locale)} <bdi dir="ltr" className="font-bold">{done}</bdi></p>
              <p className="mt-3 font-bold"><bdi>{b.name}</bdi> · <bdi dir="ltr">{date} {time}</bdi> · {people} · <bdi>{chosen?.label}</bdi></p>
              <button type="button" onClick={reset} className="nd-btn nd-btn--neon nd-btn--m mt-4">{tr(["Fermer", "إغلاق", "Close"], locale)}</button>
            </div> : <div className="w-full max-w-3xl rounded-2xl bg-white p-5">
              <div className="flex items-start justify-between gap-3"><div><h2 className="text-[20px] font-extrabold">{tr(["Choisissez votre table et confirmez", "اختر طاولتك وأكّد", "Pick your table and confirm"], locale)}</h2><p className="text-[13px] text-[#64748b]"><bdi>{b.name}</bdi> · <bdi dir="ltr">{date} {time}</bdi> · {people}</p></div><button type="button" aria-label={tr(["Fermer", "إغلاق", "Close"], locale)} onClick={reset}><X /></button></div>
              <div className="mt-4 grid gap-5 md:grid-cols-2">
                <div>
                  <div className="mb-3 flex flex-wrap gap-2">{zones.map(z => <button key={z} type="button" onClick={() => { setZone(z); setTableId(null); }} className={pill(current === z)}>{z}</button>)}</div>
                  <div className="grid grid-cols-3 gap-4 rounded-xl bg-[#faf8f2] p-4">{data.tables.filter(t => t.zone === current).map(t => { const busy = taken.data?.includes(t.id); const off = busy || t.seats < people; return <button key={t.id} type="button" disabled={off || !taken.data} aria-pressed={tableId === t.id} onClick={() => setTableId(t.id)} className={`aspect-square border-2 text-[13px] font-extrabold ${t.seats > 4 ? "rounded-xl" : "rounded-full"} ${tableId === t.id ? "border-[#0e5e6f] bg-[#0e5e6f] text-white" : off ? "border-transparent bg-[#e5e8ec] text-[#9aa3ad]" : "border-[#0e5e6f] bg-white text-[#0e5e6f]"}`}>{t.label}<span className="block text-[10px] font-normal">{busy ? tr(["prise", "محجوزة", "taken"], locale) : `${t.seats} ${tr(["pl.", "أماكن", "seats"], locale)}`}</span></button>; })}</div>
                </div>
                <form onSubmit={submit} className="grid content-start gap-3">
                  <label className="text-[13px] font-bold">{tr(["Nom", "الاسم", "Name"], locale)}<input name="name" required minLength={2} className={field} /></label>
                  <label className="text-[13px] font-bold">{tr(["Téléphone", "رقم الهاتف", "Phone"], locale)}<input name="phone" type="tel" required minLength={8} placeholder="+216" className={field} /></label>
                  {book.error && <p role="alert" className="text-[13px] font-bold text-red-600">{book.error.message}</p>}
                  <button disabled={!tableId || book.isPending} className="nd-btn nd-btn--neon nd-btn--m justify-center disabled:opacity-50">{tr(["Confirmer la réservation", "تأكيد الحجز", "Confirm booking"], locale)}</button>
                </form>
              </div>
            </div>}
          </div>}
          </div>
        );
      }}
    </NdShell>
  );
}
