import { useState } from "react";
import { Link } from "wouter";
import { Flag, Info, MapPin, Moon, Navigation, Phone, Search, Siren, Sun } from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../../server/routers";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { formatDate } from "@/pages/directory/shared";
import { EmptyState, Skeleton } from "../listing";
import { TileMap } from "../TileMap";
import { CityNotice, Page, Source, maps, tunisMinutes, useNow } from "./Guide";

/* Pharmacies : laquelle est ouverte maintenant, sur la carte et dans la liste. */
type P = inferRouterOutputs<AppRouter>["catalog"]["pharmacies"]["items"][number];
type State = "open" | "closed" | "ask";
const OPEN = 8 * 60 + 30; const CLOSE = 19 * 60 + 30;
/** D'après les horaires habituels. Le week-end, la garde de jour tourne : il faut appeler. */
export function stateOf(p: Pick<P, "type">, minutes: number, weekend: boolean): State {
  const daytime = minutes >= OPEN && minutes < CLOSE;
  return p.type === "nuit" ? (daytime ? "closed" : "open") : !daytime ? "closed" : weekend ? "ask" : "open";
}
const STATE: Record<State, [T3, string]> = { open: [["Ouverte maintenant", "مفتوحة الآن", "Open now"], "bg-[#e7f6ec] text-[#067647]"], ask: [["À confirmer par téléphone", "تأكّد بالهاتف", "Call to confirm"], "bg-[#fef6e4] text-[#a15c07]"], closed: [["Fermée maintenant", "مغلقة الآن", "Closed now"], "bg-[var(--nd-line-soft)] text-[var(--nd-ink-2)]"] };
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const dial = (phone: string) => `tel:${phone.replace(/\s+/g, "")}`;

export function NdPharmacies() {
  const q = trpc.catalog.pharmacies.useQuery(); const now = useNow(60_000); const minutes = tunisMinutes(now); const [search, setSearch] = useState(""); const [onlyOpen, setOnlyOpen] = useState(false); const [chosen, setChosen] = useState<number | null>(null);
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Tunis", weekday: "short" }).format(now); const weekend = weekday === "Sat" || weekday === "Sun"; const night = minutes < OPEN || minutes >= CLOSE;
  return (
    <Page here={["Pharmacies de garde", "صيدليات الاستمرار", "On-duty pharmacies"]} title={["Pharmacies de garde", "صيدليات الاستمرار", "On-duty pharmacies"]} intro={["Trouvez la pharmacie ouverte maintenant à Ras Jebel, appelez-la et allez-y.", "اعثر على الصيدلية المفتوحة الآن في رأس الجبل، اتصل بها واذهب إليها.", "Find the pharmacy open now in Ras Jebel, call it and go."]}>
      {locale => {
        const t = (x: T3) => tr(x, locale); const name = (p: P) => (locale === "ar" ? p.nameAr : p.nameFr); const address = (p: P) => (locale === "ar" ? p.addressAr : p.addressFr); const hours = (p: P) => (locale === "ar" ? p.hoursAr : p.hoursFr);
        if (q.isLoading) return <Skeleton h="h-96" />;
        const all = (q.data?.items ?? []).map((p, i) => ({ ...p, n: i + 1, state: stateOf(p, minutes, weekend) })).sort((a, b) => ["open", "ask", "closed"].indexOf(a.state) - ["open", "ask", "closed"].indexOf(b.state)); if (!all.length) return <EmptyState text={t(["La liste est indisponible pour le moment.", "القائمة غير متاحة حاليًا.", "The list is unavailable right now."])} locale={locale} />;
        const best = all[0]; const items = all.filter(p => (!onlyOpen || p.state !== "closed") && plain(`${p.nameFr} ${p.nameAr} ${p.addressFr} ${p.addressAr}`).includes(plain(search.trim()))); const Time = night ? Moon : Sun;
        const pick = (id: number) => { setChosen(id); const box = document.getElementById("ph-liste"); const el = document.getElementById(`ph-${id}`); if (box && el) box.scrollTo({ top: el.offsetTop - box.offsetTop - 8, behavior: "smooth" }); };
        const badge = (s: State) => <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ${STATE[s][1]}`}><span aria-hidden className="size-1.5 rounded-full bg-current" />{t(STATE[s][0])}</span>;
        return (
          <>
            <CityNotice kind="pharmacyGuards" locale={locale} />
            {best.state !== "closed" && <section className="grid items-center gap-5 rounded-2xl bg-[linear-gradient(120deg,#0b4a57,#0e5e6f)] p-6 text-white sm:p-8 md:grid-cols-[1fr_auto]"><div className="flex items-start gap-4"><span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15"><Time size={28} aria-hidden /></span><div><p className="text-[14px] font-semibold text-white/80">{best.state === "open" ? t(night ? ["Ouverte cette nuit", "مفتوحة هذه الليلة", "Open tonight"] : ["Ouverte maintenant", "مفتوحة الآن", "Open now"]) : t(["Week-end : appelez avant de partir", "نهاية الأسبوع: اتصل قبل التنقّل", "Weekend: call before going"])}</p><h2 className="text-[23px] font-extrabold sm:text-[27px]"><bdi>{name(best)}</bdi></h2><p className="mt-0.5 flex items-center gap-1.5 text-[15px] text-white/85"><MapPin size={16} aria-hidden /><bdi>{address(best)}</bdi></p><p className="text-[14px] text-white/85"><bdi>{hours(best)}</bdi></p></div></div><div className="flex flex-wrap gap-3 md:flex-col"><a href={dial(best.phone)} className="nd-btn !border-white !bg-white !text-[var(--nd-brand)]"><Phone size={18} aria-hidden /><bdi dir="ltr">{best.phone}</bdi></a><a href={maps(best.lat, best.lng)} target="_blank" rel="noreferrer" className="nd-btn !border-white/50 !bg-transparent"><Navigation size={18} aria-hidden />{t(["Itinéraire", "الاتجاه", "Directions"])}</a></div></section>}
            <section className="grid overflow-hidden rounded-2xl border border-[var(--nd-line)] bg-white lg:h-[560px] lg:grid-cols-[400px_1fr]" aria-label={t(["Toutes les pharmacies", "كل الصيدليات", "All pharmacies"])}>
              <div className="order-2 flex min-h-0 flex-col lg:order-1"><div className="flex flex-col gap-3 border-b border-[var(--nd-line)] p-4"><label className="flex h-11 items-center gap-2 rounded-[10px] border-[1.5px] border-[var(--nd-field)] px-3 focus-within:border-[var(--nd-brand)]"><Search size={16} aria-hidden /><input type="search" value={search} onChange={e => setSearch(e.target.value)} aria-label={t(["Rechercher une pharmacie", "ابحث عن صيدلية", "Search a pharmacy"])} placeholder={t(["Nom ou rue", "الاسم أو النهج", "Name or street"])} className="min-w-0 flex-1 bg-transparent outline-none" /></label><label className="flex items-center justify-between text-[14.5px] font-semibold">{t(["Masquer celles qui sont fermées", "إخفاء المغلقة", "Hide closed ones"])}<input type="checkbox" role="switch" className="nd-switch" checked={onlyOpen} onChange={e => setOnlyOpen(e.target.checked)} /></label></div>
                <ul id="ph-liste" className="min-h-0 flex-1 divide-y divide-[var(--nd-line-soft)] overflow-y-auto">{items.map(p => <li key={p.id} id={`ph-${p.n}`} className={`p-4 ${chosen === p.n ? "bg-[var(--nd-brand-soft)]" : ""}`}><button type="button" onClick={() => setChosen(p.n)} aria-pressed={chosen === p.n} className="block w-full text-start"><span className="flex flex-wrap items-center justify-between gap-2"><bdi className="font-bold">{name(p)}</bdi>{badge(p.state)}</span><bdi className="mt-1 block text-[13.5px] text-[var(--nd-muted)]">{address(p)}</bdi><bdi className="block text-[13px] text-[var(--nd-ink-2)]">{hours(p)}</bdi></button><span className="mt-2.5 flex gap-2"><a href={dial(p.phone)} className="nd-btn nd-btn--m nd-btn--soft !h-9 flex-1"><Phone size={15} aria-hidden /><bdi dir="ltr">{p.phone.replace("+216 ", "")}</bdi></a><a href={maps(p.lat, p.lng)} target="_blank" rel="noreferrer" aria-label={`${t(["Itinéraire", "الاتجاه", "Directions"])} · ${name(p)}`} className="nd-btn nd-btn--m nd-btn--outline !h-9 !px-3"><Navigation size={16} aria-hidden /></a></span></li>)}{!items.length && <li className="p-8 text-center text-[14px] text-[var(--nd-muted)]">{t(["Aucune pharmacie trouvée.", "لم يتم العثور على صيدلية.", "No pharmacy found."])}</li>}</ul></div>
              <TileMap locale={locale} pins={items.map(p => ({ id: p.n, lat: p.lat, lng: p.lng, label: name(p) }))} selected={chosen} onSelect={pick} className="order-1 h-[280px] !rounded-none !border-0 lg:order-2 lg:h-full" />
            </section>
            <div className="grid gap-4 md:grid-cols-3">
              <section className="nd-card flex flex-col gap-2 p-5"><Info size={22} className="text-[var(--nd-brand)]" aria-hidden /><h2 className="font-bold">{t(["Avant de partir", "قبل التنقّل", "Before you go"])}</h2><p className="text-[14px] text-[var(--nd-ink-2)]">{t(["Les états affichés suivent les horaires habituels. La garde peut changer : appelez toujours.", "الحالات المعروضة حسب الأوقات المعتادة. قد تتغيّر المناوبة: اتصل دائمًا.", "Statuses follow usual hours. Duty can change: always call first."])}</p></section>
              <section className="nd-card flex flex-col gap-2 p-5"><Flag size={22} className="text-[var(--nd-brand)]" aria-hidden /><h2 className="font-bold">{t(["Une erreur ?", "هل من خطأ؟", "Something wrong?"])}</h2><p className="text-[14px] text-[var(--nd-ink-2)]">{t(["Numéro faux ou pharmacie fermée : dites-le nous.", "رقم خاطئ أو صيدلية مغلقة: أعلمنا.", "Wrong number or closed pharmacy: tell us."])}</p><Link href="/contact" className="nd-link mt-auto text-[14px]">{t(["Signaler une erreur", "الإبلاغ عن خطأ", "Report an error"])}</Link></section>
              <section className="flex flex-col gap-2 rounded-2xl border border-[#fecdca] bg-[#fef3f2] p-5"><Siren size={22} className="text-[var(--nd-danger)]" aria-hidden /><h2 className="font-bold text-[var(--nd-danger)]">{t(["Urgence vitale", "حالة طارئة", "Emergency"])}</h2><div className="mt-auto grid grid-cols-2 gap-2">{([["190", ["SAMU", "الإسعاف", "Ambulance"]], ["198", ["Protection civile", "الحماية المدنية", "Civil protection"]]] as [string, T3][]).map(([n, l]) => <a key={n} href={`tel:${n}`} className="flex flex-col items-center rounded-xl bg-white p-3 text-center hover:outline hover:outline-2 hover:outline-[var(--nd-danger)]"><strong className="text-[25px] leading-none text-[var(--nd-danger)]">{n}</strong><span className="text-[12.5px]">{t(l)}</span></a>)}</div></section>
            </div>
            {q.data && <Source>{t(["Source", "المصدر", "Source"])} : <a href={q.data.medTnUrl} target="_blank" rel="noreferrer" className="nd-link">med.tn</a> · {t(["mise à jour", "آخر تحديث", "updated"])} {formatDate(q.data.updatedAt, locale)}</Source>}
          </>
        );
      }}
    </Page>
  );
}
