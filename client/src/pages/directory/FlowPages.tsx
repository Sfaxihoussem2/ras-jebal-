import { FormEvent, useState } from "react";
import { Link, useRoute } from "wouter";
import { CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { EVENT_SUBPAGES, HUBS, VERTICALS, tr, verticalByKey } from "@/lib/verticals";
import { RequestForm } from "./RequestForm";
import { VerticalList, EntryCard } from "./VerticalList";
import { Empty, Hero, Label, Shell, btnGhost, btnPrimary, card, inputCls } from "./shared";

/** /beaute/:slug/reserver et /sante/:slug/rdv */
export function BookingPage({ pattern }: { pattern: string }) {
  const [, params] = useRoute<{ slug: string }>(pattern);
  const slug = params?.slug ?? "";
  const entry = trpc.directory.detail.useQuery({ slug }, { enabled: Boolean(slug) });
  const e = entry.data;
  const v = e ? verticalByKey(e.vertical) : undefined;
  return (
    <Shell tone="green">
      {({ locale }) => !e || !v?.request ? (entry.isLoading ? <p>…</p> : <Empty text={tr(["Fiche introuvable.", "غير موجود.", "Not found."], locale)} />) : (
        <>
          <Hero title={tr(v.request.title, locale)} intro={e.title} back={{ href: `${v.detailBase}/${e.slug}`, label: e.title }} />
          <div className="mx-auto mt-8 max-w-xl"><RequestForm config={v.request} entryId={e.id} targetTitle={e.title} targetWhatsapp={e.contactWhatsapp || e.contactPhone} locale={locale} /></div>
        </>
      )}
    </Shell>
  );
}

/** /evenementiel/devis */
export function QuotePage() {
  const providers = trpc.directory.list.useQuery({ vertical: "event-pros", page: 1, pageSize: 50 });
  const [services, setServices] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const create = trpc.requests.create.useMutation({ onSuccess: r => setDone(r.reference), onError: e => toast.error(e.message) });
  const options = ["Salle", "Traiteur", "Pâtisserie", "Photographe", "DJ / sono", "Décoration", "Coiffure et beauté", "Tenues"];
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    create.mutate({ kind: "quote", name: String(f.get("name")), phone: String(f.get("phone")), preferredDate: String(f.get("date")), message: String(f.get("message") ?? "") || undefined, payload: { guests: String(f.get("guests")), services: services.join(", "), recipients: String(providers.data?.items.length ?? 0) } });
  };
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Demande de devis", "طلب عرض سعر", "Quote request"], locale)} intro={tr(["Indiquez la date, le nombre d'invités et les services souhaités : la demande est transmise aux prestataires publiés.", "حدّد التاريخ وعدد المدعوين والخدمات.", "Give the date, guest count and services; the request goes to listed providers."], locale)} back={{ href: "/evenementiel", label: tr(HUBS["/evenementiel"].title, locale) }} />
          {done ? <div className={`${card} mt-8 bg-emerald-50`} role="status"><p className="font-bold text-emerald-900">{tr(["Demande envoyée", "تم إرسال الطلب", "Request sent"], locale)} · <span className="font-mono">{done}</span></p></div> : (
            <form onSubmit={submit} className={`${card} mx-auto mt-8 grid max-w-2xl gap-3`}>
              <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} className={inputCls} /></Label>
              <Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" required minLength={6} className={inputCls} /></Label>
              <div className="grid gap-3 sm:grid-cols-2"><Label text={tr(["Date de l'événement", "تاريخ المناسبة", "Event date"], locale)}><input name="date" type="date" required className={inputCls} /></Label><Label text={tr(["Nombre d'invités", "عدد المدعوين", "Guests"], locale)}><input name="guests" type="number" min={1} required className={inputCls} /></Label></div>
              <fieldset><legend className="mb-2 text-sm font-bold">{tr(["Services souhaités", "الخدمات المطلوبة", "Services wanted"], locale)}</legend><div className="flex flex-wrap gap-2">{options.map(o => <label key={o} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-bold ${services.includes(o) ? "border-[#004e89] bg-[#004e89] text-white" : "bg-white"}`}><input type="checkbox" className="sr-only" checked={services.includes(o)} onChange={() => setServices(s => s.includes(o) ? s.filter(x => x !== o) : [...s, o])} />{o}</label>)}</div></fieldset>
              <Label text={tr(["Détails", "تفاصيل", "Details"], locale)}><textarea name="message" className={`${inputCls} min-h-24 py-2`} /></Label>
              <button disabled={create.isPending} className={btnPrimary}>{tr(["Envoyer aux prestataires", "إرسال للمزودين", "Send to providers"], locale)}</button>
            </form>
          )}
        </>
      )}
    </Shell>
  );
}

/** /emploi/cv — espace candidat */
export function CandidatePage() {
  const [done, setDone] = useState<string | null>(null);
  const create = trpc.requests.create.useMutation({ onSuccess: r => setDone(r.reference), onError: e => toast.error(e.message) });
  const alert = trpc.account.subscribeAlert.useMutation({ onSuccess: () => toast.success("✓"), onError: e => toast.error(e.message) });
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    create.mutate({ kind: "cv", name: String(f.get("name")), phone: String(f.get("phone")), email: String(f.get("email") ?? ""), message: String(f.get("summary")), payload: { sector: String(f.get("sector")), experience: String(f.get("experience")), cvLink: String(f.get("cvLink") ?? "") } });
  };
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Espace candidat", "فضاء المترشح", "Candidate space"], locale)} intro={tr(["Déposez votre profil (lien vers votre CV) et recevez les nouvelles offres.", "أودع ملفك واستقبل العروض الجديدة.", "Submit your profile (CV link) and get new offers."], locale)} back={{ href: "/emploi", label: tr(["Offres d'emploi", "عروض الشغل", "Job offers"], locale) }} />
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {done ? <div className={`${card} bg-emerald-50`} role="status"><p className="font-bold text-emerald-900">{tr(["Profil déposé", "تم إيداع الملف", "Profile submitted"], locale)} · <span className="font-mono">{done}</span></p></div> : (
              <form onSubmit={submit} className={`${card} grid gap-3`}>
                <h2 className="text-xl font-extrabold">{tr(["Déposer son CV", "إيداع السيرة الذاتية", "Submit your CV"], locale)}</h2>
                <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} className={inputCls} /></Label>
                <Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" required minLength={6} className={inputCls} /></Label>
                <Label text="E-mail"><input name="email" type="email" className={inputCls} /></Label>
                <Label text={tr(["Secteur recherché", "القطاع", "Sector"], locale)}><select name="sector" className={inputCls}>{verticalByKey("jobs")!.fields[0].options!.map(o => <option key={o}>{o}</option>)}</select></Label>
                <Label text={tr(["Années d'expérience", "سنوات الخبرة", "Years of experience"], locale)}><input name="experience" type="number" min={0} className={inputCls} /></Label>
                <Label text={tr(["Lien vers le CV (Drive, PDF…)", "رابط السيرة الذاتية", "CV link"], locale)}><input name="cvLink" type="url" className={inputCls} /></Label>
                <Label text={tr(["Présentation", "تقديم", "Summary"], locale)}><textarea name="summary" required minLength={10} className={`${inputCls} min-h-24 py-2`} /></Label>
                <button disabled={create.isPending} className={btnPrimary}>{tr(["Déposer", "إيداع", "Submit"], locale)}</button>
              </form>
            )}
            <form className={`${card} grid content-start gap-3`} onSubmit={ev => { ev.preventDefault(); const f = new FormData(ev.currentTarget); alert.mutate({ contact: String(f.get("contact")), topic: "emploi" }); }}>
              <h2 className="text-xl font-extrabold">{tr(["Alerte nouvelles offres", "تنبيه العروض الجديدة", "New job alerts"], locale)}</h2>
              <Label text={tr(["E-mail ou téléphone", "البريد أو الهاتف", "Email or phone"], locale)}><input name="contact" required minLength={5} className={inputCls} /></Label>
              <button className={btnPrimary}>{tr(["Activer l'alerte", "تفعيل التنبيه", "Enable alert"], locale)}</button>
            </form>
          </div>
        </>
      )}
    </Shell>
  );
}

/** /emploi — liste + accès employeur/candidat */
export function JobsPage() {
  return (
    <>
      <VerticalList vkey="jobs" />
    </>
  );
}

export function HubPage({ route }: { route: string }) {
  const hub = HUBS[route];
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(hub.title, locale)} intro={tr(hub.intro, locale)} />
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{hub.links.map(l => <Link key={l.href} href={l.href} className={`${card} text-lg font-extrabold transition hover:border-[#004e89]`}>{tr(l.label, locale)} →</Link>)}</section>
        </>
      )}
    </Shell>
  );
}

/** /evenements, /evenements/sport|ateliers|culture */
export function EventsPage({ category }: { category?: string }) {
  const sub = EVENT_SUBPAGES.find(s => s.category === category);
  const v = verticalByKey("events")!;
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [cat, setCat] = useState(category ?? "");
  const query = trpc.directory.list.useQuery({ vertical: "events", filters: cat ? { category: cat } : {}, page: 1, pageSize: 50 });
  const items = (query.data?.items ?? []) as any[];
  const inMonth = items.filter(e => { const d = new Date(e.attrs.date); return d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth(); });
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (month.getDay() + 6) % 7;
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={sub ? tr(sub.title, locale) : tr(v.title, locale)} intro={tr(v.intro, locale)} back={sub ? { href: "/evenements", label: tr(v.title, locale) } : undefined} />
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!sub && ["", ...EVENT_SUBPAGES.map(s => s.category)].map(c => <button key={c} onClick={() => setCat(c)} className={`${btnGhost} ${cat === c ? "!bg-[#004e89] !text-white" : ""}`}>{c || tr(["Tout", "الكل", "All"], locale)}</button>)}
            <Link href="/evenements/proposer" className={`${btnPrimary} ms-auto`}>{tr(["Proposer un événement", "اقتراح حدث", "Propose an event"], locale)}</Link>
          </div>
          <section className={`${card} mt-6`}>
            <div className="flex items-center justify-between"><button className={btnGhost} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>←</button><h2 className="flex items-center gap-2 text-lg font-extrabold"><CalendarDays size={18} />{month.toLocaleDateString(locale === "ar" ? "ar-TN" : locale === "fr" ? "fr-FR" : "en-GB", { month: "long", year: "numeric" })}</h2><button className={btnGhost} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>→</button></div>
            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-sm">
              {Array.from({ length: offset }).map((_, i) => <span key={`b${i}`} />)}
              {Array.from({ length: days }).map((_, i) => { const day = i + 1; const has = inMonth.filter(e => new Date(e.attrs.date).getDate() === day); return <div key={day} className={`min-h-12 rounded-lg border p-1 ${has.length ? "border-[#004e89] bg-[#eaf2fb] font-bold" : "border-[#eef0ea]"}`}>{day}{has.length > 0 && <span className="block text-[10px] text-[#004e89]">{has.length} ●</span>}</div>; })}
            </div>
          </section>
          <section className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{(sub ? items : inMonth.length ? inMonth : items).map(e => <EntryCard key={e.id} entry={e} v={v} locale={locale} />)}</section>
          {query.data?.available && !items.length && <Empty text={tr(v.empty, locale)} />}
        </>
      )}
    </Shell>
  );
}

export { VERTICALS };
