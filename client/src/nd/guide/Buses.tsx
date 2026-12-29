import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowLeftRight, Bell, Bus, Car, ExternalLink, Info, Navigation, Phone, Search } from "lucide-react";
import { BUS_LINES, BUS_SOURCE, RAS_JEBEL, minutesOf, nextDeparture, type BusLine } from "@shared/busLines";
import { useAuth } from "@/_core/hooks/useAuth";
import { BUS_OFFSETS, loadBusAlerts, saveBusAlerts, type BusAlert, type BusDirection, type BusOffset } from "@/lib/busAlerts";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Breadcrumb } from "../listing";
import { NdShell } from "../Layout";
import { busAlertMessage, showBusNotification } from "./BusAlerts";
import { CityNotice, isSummerTimetable, maps, tunisMinutes, useNow } from "./Guide";
import { Louages } from "./CityServices";

/* Horaires des bus : recherche, liste des lignes, tableau des départs et informations. */
const ALL_DAYS: T3 = ["Tous les jours", "كل يوم", "Every day"]; const NOT_SUNDAY: T3 = ["Sauf dimanche", "ما عدا الأحد", "Except Sunday"];
const INSIDE: T3 = ["Gouvernorat de Bizerte", "داخل ولاية بنزرت", "Within Bizerte governorate"]; const OUTSIDE: T3 = ["Autre gouvernorat", "ولاية أخرى", "Other governorate"];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0652]/g, "").toLowerCase();
const wait = (min: number, l: Locale) => { if (min < 1) return tr(["maintenant", "الآن", "now"], l); const h = Math.floor(min / 60), m = min % 60; const d = [h && `${h} ${l === "ar" ? "س" : "h"}`, m && `${m} ${l === "ar" ? "دق" : "min"}`].filter(Boolean).join(" "); return tr([`dans ${d}`, `بعد ${d}`, `in ${d}`], l); };
const isSundayInTunis = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Tunis", weekday: "short" }).format(d) === "Sun";

/** Dessin d'arrêt de bus, aux couleurs du site. */
const Scene = () => (
  <svg viewBox="0 0 420 120" aria-hidden className="hidden h-28 w-auto shrink-0 text-[var(--nd-brand)] md:block">
    <g fill="currentColor"><path opacity=".1" d="M20 104V70h26V52h18v52zM70 104V44h22v60zM330 104V60h30V46h24v58zM386 104V74h20v30z" /><path opacity=".18" d="M46 52a9 9 0 0 1 18 0zM54 34h2v10h-2z" /><rect x="8" y="104" width="404" height="2.5" rx="1" opacity=".25" />
      <path opacity=".45" d="M286 36h86v7h-86zM292 43h4v61h-4zM362 43h4v61h-4z" /><path opacity=".15" d="M298 49h62v42h-62z" /><path opacity=".45" d="M302 82h54v5h-54z" />
      <rect x="112" y="42" width="158" height="54" rx="10" /><rect x="112" y="84" width="158" height="4" fill="#fff" opacity=".35" /></g>
    <g fill="#fff" opacity=".9"><rect x="122" y="51" width="24" height="20" rx="3" /><rect x="150" y="51" width="24" height="20" rx="3" /><rect x="178" y="51" width="24" height="20" rx="3" /><rect x="207" y="51" width="18" height="38" rx="3" /><path d="M231 51h28a6 6 0 0 1 6 6v14h-34z" /></g>
    {[144, 244].map(x => <g key={x}><circle cx={x} cy="97" r="11" fill="var(--nd-ink)" /><circle cx={x} cy="97" r="4.5" fill="#fff" /></g>)}
    <circle cx="265" cy="82" r="3" fill="var(--nd-promo)" />
  </svg>
);

export function NdBuses() {
  const [path, navigate] = useLocation(); const params = new URLSearchParams(useSearch()); const asked = params.get("ligne"); const returning = params.get("sens") === "retour";
  const [q, setQ] = useState(""); const [area, setArea] = useState(""); const [to, setTo] = useState(""); const [day, setDay] = useState("");
  const now = useNow(30_000); const minutes = tunisMinutes(now); const sunday = isSundayInTunis(now); const agency = trpc.catalog.buses.useQuery(undefined, { staleTime: 3_600_000 }).data?.agency;
  const go = (id: string, back = false) => navigate(`${path}?ligne=${encodeURIComponent(id)}${back ? "&sens=retour" : ""}`, { replace: true });
  const numbered = useMemo(() => BUS_LINES.map((l, i) => ({ ...l, n: i + 1 })), []);
  const lines = numbered.filter(l => (!area || l.outside === (area === "out")) && (!to || l.to[0] === to) && (!day || l.sunday) && plain([l.n, ...l.name, ...l.to].join(" ")).includes(plain(q.trim())));
  const louage = asked === "louage"; const line = lines.find(l => l.id === asked) ?? lines[0]; const filtered = !!(q || area || to || day);
  return (
    <NdShell>
      {({ locale }) => {
        const t = (x: T3) => tr(x, locale);
        const select = (label: T3, value: string, set: (v: string) => void, options: [string, T3][]) => <label className="flex min-w-0 flex-col gap-1.5"><span className="nd-label">{t(label)}</span><select value={value} onChange={e => set(e.target.value)} className="nd-input">{options.map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select></label>;
        return (
          <>
            <section className="border-b border-[var(--nd-line)] bg-[var(--nd-brand-soft)]"><div className="nd-container flex items-center justify-between gap-6 pb-20 pt-8"><div><h1 className="text-[30px] font-extrabold leading-tight sm:text-[38px]">{t(["Horaires des bus", "أوقات الحافلات", "Bus times"])}</h1><p className="mt-1 text-[15.5px] text-[var(--nd-ink-2)]">{t(["Trouvez votre ligne et l'heure de départ depuis Ras Jebel.", "ابحث عن خطّك وأوقات الانطلاق من رأس الجبل.", "Find your line and departure times from Ras Jebel."])}</p></div><Scene /></div></section>
            <div className="nd-container flex flex-col gap-5 pb-14">
              <section aria-label={t(["Recherche", "بحث", "Search"])} className="nd-card relative -mt-12 flex flex-col gap-4 !rounded-2xl p-5 shadow-[0_8px_24px_#07131f1a]">
                <label className="flex flex-col gap-1.5"><span className="nd-label">{t(["Rechercher", "بحث", "Search"])}</span><span className="flex h-12 items-center gap-3 rounded-[10px] border-[1.5px] border-[var(--nd-field)] px-4 focus-within:border-[var(--nd-brand)]"><Search size={18} className="text-[var(--nd-muted)]" aria-hidden /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t(["Numéro, nom ou destination", "رقم، اسم أو وجهة", "Number, name or destination"])} className="min-w-0 flex-1 bg-transparent outline-none" /></span></label>
                <div className="grid gap-4 sm:grid-cols-3">
                  {select(["Type de trajet", "نوع الخط", "Trip type"], area, setArea, [["", ["Toutes les lignes", "كل الخطوط", "All lines"]], ["in", INSIDE], ["out", OUTSIDE]])}
                  {select(["Destination", "الوجهة", "Destination"], to, setTo, [["", ["Toutes les destinations", "كل الوجهات", "All destinations"]], ...Array.from(new Map(BUS_LINES.map(l => [l.to[0], l.to] as [string, T3])))])}
                  {select(["Jour", "اليوم", "Day"], day, setDay, [["", ["Tous", "الكل", "All"]], ["sunday", ["Circule aussi le dimanche", "يعمل يوم الأحد أيضًا", "Also runs on Sunday"]]])}
                </div>
                {filtered && <button type="button" onClick={() => { setQ(""); setArea(""); setTo(""); setDay(""); }} className="nd-btn nd-btn--m nd-btn--soft self-start">{t(["Réinitialiser les filtres", "إعادة ضبط الفلاتر", "Reset filters"])}</button>}
              </section>
              <div className="flex flex-col gap-2"><Breadcrumb items={[["/", t(["Accueil", "الرئيسية", "Home"])], ["/guide", t(["Guide de la ville", "دليل المدينة", "City guide"])], [null, t(["Horaires des bus", "أوقات الحافلات", "Bus times"])]]} locale={locale} /><p role="status" className="text-[15px] font-semibold"><span className="text-[19px] font-extrabold text-[var(--nd-brand)]">{lines.length}</span> {t(["lignes trouvées", "خطوط", "lines found"])}</p></div>
              <CityNotice kind="busNotices" locale={locale} />
              {isSummerTimetable(now) && <p role="note" className="rounded-xl bg-[#fff1e6] p-3 text-[14px] font-semibold text-[var(--nd-promo)]">{t(["Ces horaires sont ceux d'hiver. L'horaire d'été n'est pas encore disponible : appelez l'agence.", "هذه أوقات الشتاء. أوقات الصيف غير متوفّرة بعد: اتصل بالوكالة.", "These are winter times. The summer timetable is not available yet: call the agency."])}</p>}
              <div className="grid items-start gap-4 lg:grid-cols-[260px_1fr] xl:grid-cols-[260px_1fr_260px]">
                <section aria-label={t(["Toutes les lignes", "كل الخطوط", "All lines"])} className="nd-card overflow-hidden"><h2 className="border-b border-[var(--nd-line)] px-4 py-3.5 text-[16px] font-bold">{t(["Toutes les lignes", "كل الخطوط", "All lines"])}</h2>
                  <ul className="flex max-h-[330px] flex-col gap-1 overflow-y-auto p-2 lg:max-h-[600px]">
                    {lines.map(l => { const on = !louage && l.id === line?.id; return <li key={l.id}><button type="button" aria-current={on || undefined} onClick={() => { go(l.id); if (window.innerWidth < 1024) setTimeout(() => document.getElementById("horaires-ligne")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }} className={`flex w-full items-center gap-3 rounded-xl border-[1.5px] p-2.5 text-start ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand-soft)]" : "border-transparent hover:bg-[var(--nd-bg)]"}`}><span className={`grid size-9 shrink-0 place-items-center rounded-full text-[14px] font-bold ${on ? "bg-[var(--nd-brand)] text-white" : "bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"}`}>{l.n}</span><span className="min-w-0"><span className="block text-[14.5px] font-bold">{t(l.to)}</span><span className="line-clamp-2 text-[12.5px] text-[var(--nd-muted)]">{t(l.name)}</span></span></button></li>; })}
                    {!lines.length && <li className="p-4 text-center text-[14px] text-[var(--nd-muted)]">{t(["Aucune ligne avec ces filtres.", "لا خطوط مع هذه الفلاتر.", "No line with these filters."])}</li>}
                    <li className="mt-1 border-t border-[var(--nd-line)] pt-2"><button type="button" aria-current={louage || undefined} onClick={() => go("louage")} className={`flex w-full items-center gap-3 rounded-xl border-[1.5px] p-2.5 text-start ${louage ? "border-[var(--nd-brand)] bg-[var(--nd-brand-soft)]" : "border-transparent hover:bg-[var(--nd-bg)]"}`}><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--nd-line)]"><Car size={17} aria-hidden /></span><span className="text-[14.5px] font-bold">{t(["Louages et taxis", "لواج وتاكسي", "Louages and taxis"])}</span></button></li>
                  </ul></section>
                {louage ? <div className="flex min-w-0 flex-col gap-4 xl:col-span-2"><Louages locale={locale} /></div> : line ? <Timetable line={line} back={returning && line.back.length > 0} onSwap={b => go(line.id, b)} {...{ locale, minutes, sunday, agency }} /> : <p className="nd-card p-10 text-center text-[var(--nd-muted)] xl:col-span-2">{t(["Changez les filtres pour voir une ligne.", "غيّر الفلاتر لعرض خط.", "Change the filters to see a line."])}</p>}
              </div>
              <p className="flex items-start gap-2 rounded-xl bg-[var(--nd-brand-soft)] p-3 text-[13.5px] text-[var(--nd-brand-dark)]"><Info size={17} className="mt-0.5 shrink-0" aria-hidden /><span>{t(["Horaire d'hiver 2026, relevé le 22/12/2026. Il peut changer, surtout les jours fériés : vérifiez avant de partir. Source :", "أوقات شتاء 2026، بتاريخ 22/12/2026. قد تتغيّر خاصة أيام العطل: تأكّد قبل التنقّل. المصدر:", "Winter 2026 timetable, checked on 22/12/2026. It may change, especially on holidays: check before leaving. Source:"])} <a href={BUS_SOURCE} target="_blank" rel="noreferrer" className="nd-link inline-flex items-center gap-1">BizerteConnect<ExternalLink size={13} aria-hidden /></a></span></p>
            </div>
          </>
        );
      }}
    </NdShell>
  );
}

function BusAlertCard({ line, direction, locale }: { line: BusLine & { n: number }; direction: BusDirection; locale: Locale }) {
  const { user, isAuthenticated, loading } = useAuth();
  const userId = user?.id;
  const [alerts, setAlerts] = useState<BusAlert[]>(() => loadBusAlerts(userId));
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() =>
    "Notification" in window ? Notification.permission : "unsupported"
  );
  useEffect(() => { setAlerts(loadBusAlerts(userId)); }, [userId]);

  const t = (x: T3) => tr(x, locale);
  const current = alerts.find(a => a.lineId === line.id && a.direction === direction);
  const enabled = Boolean(current?.offsets.length);
  const offsets: BusOffset[] = current?.offsets ?? [...BUS_OFFSETS];

  const update = (next: BusAlert[]) => {
    if (!userId) return;
    setAlerts(next);
    saveBusAlerts(userId, next);
  };
  const askPermission = async () => {
    if (!("Notification" in window)) { setPermission("unsupported"); return "unsupported" as const; }
    const answer = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    setPermission(answer);
    return answer;
  };
  const toggle = async () => {
    if (!userId) return;
    const others = alerts.filter(a => !(a.lineId === line.id && a.direction === direction));
    if (enabled) {
      update(others);
      return;
    }
    await askPermission();
    update([...others, { lineId: line.id, direction, offsets: [...BUS_OFFSETS] }]);
  };
  const toggleOffset = (offset: BusOffset) => {
    if (!userId || !enabled) return;
    const has = offsets.includes(offset);
    if (has && offsets.length === 1) return;
    const nextOffsets = BUS_OFFSETS.filter(o => (o === offset ? !has : offsets.includes(o)));
    const others = alerts.filter(a => !(a.lineId === line.id && a.direction === direction));
    update([...others, { lineId: line.id, direction, offsets: nextOffsets }]);
  };
  const test = async () => {
    await askPermission();
    const dest = t(direction === "back" ? RAS_JEBEL : line.to);
    const sample = (direction === "back" ? line.back : line.there)[0]?.time ?? "12:00";
    const sampleOffset = offsets[0] ?? 15;
    const { title, body } = busAlertMessage(dest, sample, sampleOffset, locale);
    void showBusNotification(title, body, `/buses?ligne=${encodeURIComponent(line.id)}`, "rj-bus-test", sampleOffset, sample);
  };
  const chip = (on: boolean) => `h-8 rounded-full border px-3 text-[13px] font-semibold ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white"}`;

  return (
    <section className="nd-card flex flex-col gap-3 p-4 sm:p-5" aria-labelledby="bus-alert-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="bus-alert-title" className="flex items-center gap-2 text-[16px] font-bold">
          <Bell size={17} className="text-[var(--nd-brand)]" aria-hidden />
          {t(["Alertes départ", "تنبيهات الانطلاق", "Departure alerts"])}
        </h2>
        {isAuthenticated && (
          <input type="checkbox" role="switch" className="nd-switch" checked={enabled} onChange={() => void toggle()} aria-label={t(["Activer les alertes pour cette ligne", "تفعيل التنبيهات لهذا الخط", "Turn on alerts for this line"])} />
        )}
      </div>
      {loading ? null : !isAuthenticated ? (
        <div className="flex flex-col gap-2.5 text-[13.5px] text-[var(--nd-muted)]">
          <p>{t(["Connectez-vous pour recevoir des alertes 15 min, 10 min et à l'heure du départ.", "سجّل الدخول لتلقي تنبيهات قبل 15 دق و10 دق وعند الانطلاق.", "Sign in to get alerts 15 min, 10 min, and at departure time."])}</p>
          <Link href="/connexion" className="nd-btn nd-btn--m nd-btn--soft self-start">{t(["Se connecter", "تسجيل الدخول", "Sign in"])}</Link>
        </div>
      ) : (
        <>
          <p className="text-[13px] text-[var(--nd-muted)]">{t(["Notification avant l'arrivée du bus (site ouvert).", "إشعار قبل وصول الحافلة (أثناء فتح الموقع).", "Notification before the bus arrives (while the site is open)."])}</p>
          {permission === "denied" && <p role="status" className="rounded-lg bg-[#fff1e6] p-2.5 text-[12.5px]">{t(["Notifications système bloquées : une alerte s'affichera quand même dans la page.", "إشعارات المتصفح محظورة: سيظهر تنبيه داخل الصفحة.", "Browser notifications are blocked: an in-page alert will still show."])}</p>}
          <div className="flex flex-wrap gap-1.5">
            {BUS_OFFSETS.map(o => (
              <button key={o} type="button" aria-pressed={enabled && offsets.includes(o)} disabled={!enabled} onClick={() => toggleOffset(o)} className={`${chip(enabled && offsets.includes(o))} disabled:opacity-50`}>
                {o ? t([`${o} min`, `قبل ${o} دق`, `${o} min`]) : t(["À l'heure", "في الوقت", "On time"])}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void test()} className="nd-btn nd-btn--m nd-btn--outline self-start">
            <Bell size={15} aria-hidden />
            {t(["Tester", "اختبار", "Test"])}
          </button>
        </>
      )}
    </section>
  );
}

type Agency = { nameAr: string; nameFr: string; nameEn: string; phone: string; lat: number; lng: number };
function Timetable({ line, back, onSwap, locale, minutes, sunday, agency }: { line: BusLine & { n: number }; back: boolean; onSwap: (back: boolean) => void; locale: Locale; minutes: number; sunday: boolean; agency?: Agency }) {
  const t = (x: T3) => tr(x, locale); const from = back ? line.to : RAS_JEBEL; const to = back ? RAS_JEBEL : line.to; const list = back ? line.back : line.there; const next = nextDeparture(line, list, minutes, sunday); const off = sunday && !line.sunday;
  const info: [T3, string][] = [[["Ligne", "الخط", "Line"], String(line.n)], [["Type de trajet", "نوع الخط", "Trip type"], t(line.outside ? OUTSIDE : INSIDE)], [["Départ", "الانطلاق", "From"], t(from)], [["Destination", "الوجهة", "To"], t(to)], [["Sens", "الاتجاه", "Direction"], back ? t(["Retour", "رجوع", "Return"]) : t(["Aller", "ذهاب", "Outbound"])], [["Jours", "الأيام", "Days"], t(line.sunday ? ALL_DAYS : NOT_SUNDAY)]];
  return (
    <>
      <section id="horaires-ligne" className="nd-card min-w-0 scroll-mt-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--nd-line)] pb-4"><div className="flex min-w-0 items-center gap-3"><span className="shrink-0 rounded-full bg-[var(--nd-brand)] px-4 py-2 text-[14px] font-bold text-white">{t(["Ligne", "الخط", "Line"])} {line.n}</span><div className="min-w-0"><h2 className="text-[18px] font-extrabold">{t(from)} <span aria-hidden className="inline-block text-[var(--nd-brand)] rtl:rotate-180">→</span> {t(to)}</h2><p className="text-[13px] text-[var(--nd-muted)]">{t(line.name)}</p></div></div>
          {line.back.length > 0 ? <button type="button" onClick={() => onSwap(!back)} className="nd-btn nd-btn--m nd-btn--soft !rounded-full"><ArrowLeftRight size={16} aria-hidden />{back ? t(["Voir l'aller", "عرض الذهاب", "Show outbound"]) : t(["Voir le retour", "عرض الرجوع", "Show return"])}</button> : <span className="text-[12.5px] text-[var(--nd-muted)]">{t(["Retour non communiqué", "أوقات الرجوع غير متوفّرة", "Return times not available"])}</span>}</div>
        <div className="my-4 flex items-center gap-3 rounded-2xl bg-[var(--nd-bg)] px-4 py-3.5"><p className="shrink-0"><span className="block text-[12px] text-[var(--nd-muted)]">{t(["Départ", "الانطلاق", "From"])}</span><strong className="text-[14.5px]">{t(from)}</strong></p><span aria-hidden className="flex min-w-0 flex-1 items-center gap-2 text-[var(--nd-brand)]"><i className="size-2 shrink-0 rounded-full bg-current" /><i className="flex-1 border-t-2 border-dashed border-current opacity-50" /><Bus size={24} className="shrink-0" /><i className="flex-1 border-t-2 border-dashed border-current opacity-50" /><i className="size-2 shrink-0 rounded-full bg-current" /></span><p className="shrink-0 text-end"><span className="block text-[12px] text-[var(--nd-muted)]">{t(["Destination", "الوجهة", "To"])}</span><strong className="text-[14.5px]">{t(to)}</strong></p></div>
        <h3 className="mb-3 text-[17px] font-bold">{t(["Tous les horaires", "كل الأوقات", "All times"])}</h3>
        <div className="overflow-hidden rounded-xl border border-[var(--nd-line)]"><div className="flex items-center justify-between gap-3 bg-[var(--nd-bg)] px-4 py-3"><span className="rounded-full bg-[var(--nd-brand-soft)] px-3 py-1 text-[13px] font-bold text-[var(--nd-brand)]">{t(["Horaire d'hiver", "أوقات الشتاء", "Winter timetable"])}</span><span className="text-[13.5px] text-[var(--nd-muted)]">{tr([`${list.length} départs`, `${list.length} انطلاقات`, `${list.length} departures`], locale)}</span></div>
          <table className="w-full text-[14.5px]"><thead className="border-t border-[var(--nd-line)] text-[12.5px] text-[var(--nd-muted)]"><tr>{([["#", "#", "#"], ["Heure", "وقت الانطلاق", "Time"], ["Jour", "اليوم", "Day"], ["Note", "ملاحظة", "Note"]] as T3[]).map(h => <th key={h[0]} scope="col" className="px-2 py-2.5 text-start font-semibold first:ps-4 last:pe-4">{t(h)}</th>)}</tr></thead>
            <tbody>{list.map((d, i) => { const on = i === next; const gone = off || minutesOf(d.time) < minutes; return <tr key={d.time} aria-current={on ? "time" : undefined} className={`border-t border-[var(--nd-line-soft)] ${on ? "bg-[var(--nd-brand-soft)]" : gone ? "text-[var(--nd-muted)]" : ""}`}><td className="px-2 py-3 ps-4 text-[13px]">{i + 1}</td><td className="whitespace-nowrap px-2 py-3"><strong dir="ltr" className={`text-[17px] ${on ? "text-[var(--nd-brand)]" : ""}`}>{d.time}</strong></td><td className="px-2 py-3 text-[13.5px]">{t(line.sunday ? ALL_DAYS : NOT_SUNDAY)}</td><td className="px-2 py-3 pe-4 text-[13.5px]">{on && <span className="me-2 inline-block rounded-full bg-[var(--nd-brand)] px-2.5 py-0.5 text-[12px] font-bold text-white">{t(["Prochain", "القادمة", "Next"])} · {wait(minutesOf(d.time) - minutes, locale)}</span>}{d.note ? t(d.note) : !on && "—"}</td></tr>; })}</tbody></table></div>
        {next === -1 && <p role="status" className="mt-3 text-[14px]">{off ? t(["Cette ligne ne circule pas le dimanche.", "هذا الخط لا يعمل يوم الأحد.", "This line does not run on Sundays."]) : t(["Plus de départ aujourd'hui.", "لا رحلات أخرى اليوم.", "No more departures today."])}</p>}
      </section>
      <aside className="flex flex-col gap-4 lg:col-start-2 xl:col-start-auto">
        <BusAlertCard line={line} direction={back ? "back" : "there"} locale={locale} />
        <section className="nd-card p-4 sm:p-5"><h2 className="flex items-center gap-2 border-b border-[var(--nd-line)] pb-3 text-[16px] font-bold"><Info size={19} className="text-[var(--nd-brand)]" aria-hidden />{t(["Informations", "معلومات", "Information"])}</h2><dl className="divide-y divide-[var(--nd-line-soft)] text-[14px]">{info.map(([l, v]) => <div key={l[0]} className="flex justify-between gap-3 py-2.5"><dt className="text-[var(--nd-muted)]">{t(l)}</dt><dd className="text-end font-bold">{v}</dd></div>)}</dl></section>
        {agency && <section className="nd-card flex flex-col gap-3 p-4 sm:p-5"><h2 className="text-[15px] font-bold">{locale === "ar" ? agency.nameAr : locale === "en" ? agency.nameEn : agency.nameFr}</h2><a href={`tel:${agency.phone.replace(/\s+/g, "")}`} className="nd-btn nd-btn--m"><Phone size={15} aria-hidden /><bdi dir="ltr">{agency.phone}</bdi></a><a href={maps(agency.lat, agency.lng)} target="_blank" rel="noreferrer" className="nd-btn nd-btn--m nd-btn--outline"><Navigation size={15} aria-hidden />{t(["Y aller", "الاتجاه", "Directions"])}</a></section>}
      </aside>
    </>
  );
}
