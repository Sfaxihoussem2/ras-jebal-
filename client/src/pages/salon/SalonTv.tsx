import { useEffect, useRef, useState } from "react";
import { useRoute, useSearch } from "wouter";
import { Baby, Bell } from "lucide-react";
import { ticketLabel } from "@shared/salon";
import { useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Avatar, STATE_LABEL, brandStyle, chime, enableSound, useQr } from "./common";

const CALL_SECONDS = 12;
type Call = { key: string; number: number; name: string; barber: string };
const clock = () => new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis" }).format(new Date());

export function SalonTv() {
  const [, params] = useRoute<{ slug: string }>("/beaute/:slug/ecran");
  const slug = params?.slug ?? "";
  const token = new URLSearchParams(useSearch()).get("t") ?? "";
  const { locale } = useLocale();
  const board = trpc.salon.board.useQuery({ slug, token }, { enabled: Boolean(slug && token), refetchInterval: 4_000, refetchIntervalInBackground: true, retry: false });
  const [time, setTime] = useState(clock);
  const [sound, setSound] = useState(false);
  const [calls, setCalls] = useState<Call[]>([]);
  const [slide, setSlide] = useState(0);
  const seen = useRef<Set<string> | null>(null);
  const qr = useQr(`${location.origin}/beaute/${slug}/file`);
  const d = board.data;

  useEffect(() => { const timer = setInterval(() => setTime(clock()), 5_000); return () => clearInterval(timer); }, []);

  // Chaque nouvel appel (ou rappel) passe en grand, l'un après l'autre.
  useEffect(() => {
    if (!d) return;
    const current: Call[] = d.barbers.flatMap(b => b.called.map(t => ({ key: `${t.id}-${t.calledAt}`, number: t.number, name: t.name, barber: b.name })));
    const before = seen.current;
    seen.current = new Set([...Array.from(before ?? []), ...current.map(c => c.key)]);
    const fresh = before ? current.filter(c => !before.has(c.key)) : [];
    if (fresh.length) setCalls(list => [...list, ...fresh]);
  }, [d]);
  const call = calls[0];
  useEffect(() => {
    if (!call) return;
    chime();
    const timer = setTimeout(() => setCalls(list => list.slice(1)), CALL_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [call?.key]);

  const slides = d?.slides.filter(s => s.kind !== "ticker") ?? [];
  const ticker = d?.slides.filter(s => s.kind === "ticker").map(s => [s.title, s.body].filter(Boolean).join(" — ")).join("   •   ");
  const waiting = d?.barbers.reduce((n, b) => n + b.waiting.length, 0) ?? 0;
  const serving = d?.barbers.reduce((n, b) => n + b.serving.length, 0) ?? 0;
  const calm = Boolean(d) && waiting === 0 && !d!.barbers.some(b => b.called.length) && slides.length > 0;
  const shown = calm ? slides[slide % slides.length] : null;
  useEffect(() => { if (!shown) return; const timer = setTimeout(() => setSlide(i => i + 1), shown.seconds * 1000); return () => clearTimeout(timer); }, [shown?.id, slide]);

  const theme = d?.theme ?? "dark";
  const wrapper = { className: "salon salon-tv", "data-theme": theme, dir: locale === "ar" ? "rtl" : "ltr", style: brandStyle(d?.accent ?? "#004e89", theme) } as const;
  if (!d) {
    const invalid = !token || board.error?.data?.code === "FORBIDDEN" || board.error?.data?.code === "NOT_FOUND";
    return <main {...wrapper}><p role="status" className="tv-mid m-auto max-w-3xl p-8 text-center">{invalid ? tr(["Ce lien d'écran n'est plus valable. Ouvrez le nouveau lien depuis l'espace salon.", "رابط الشاشة لم يعد صالحاً. افتح الرابط الجديد من فضاء الصالون.", "This screen link is no longer valid. Open the new one from the salon space."], locale) : board.error ? tr(["Connexion impossible. Nouvel essai…", "تعذّر الاتصال. إعادة المحاولة…", "Cannot connect. Retrying…"], locale) : "…"}</p></main>;
  }

  const turnOn = () => { void enableSound().then(chime); setSound(true); document.documentElement.requestFullscreen?.().catch(() => undefined); };
  return (
    <main {...wrapper}>
      <header className="flex items-center gap-[2vw] border-b px-[2vw] py-[1.2vw]" style={{ borderColor: "var(--s-line)" }}>
        <Avatar name={d.title} photo={d.logo} className="h-[5vw] min-h-12 w-[5vw] min-w-12" />
        <div className="min-w-0 flex-1"><h1 className="tv-title truncate"><bdi>{d.title}</bdi></h1>{d.state !== "open" && <p className="tv-small font-bold s-accent">{tr(STATE_LABEL[d.state], locale)}</p>}</div>
        {[[tr(["En attente", "في الانتظار", "Waiting"], locale), waiting], [tr(["En cours", "جارٍ", "Serving"], locale), serving]].map(([label, n]) => <div key={label} className="text-center"><div className="tv-title s-accent">{n}</div><div className="tv-small s-muted">{label}</div></div>)}
        {d.weather && <div className="hidden text-center md:block"><div className="tv-title" dir="ltr">{d.weather.temperature}°</div><div className="tv-small s-muted">{d.weather[locale]}</div></div>}
        <time className="tv-big" dir="ltr">{time}</time>
      </header>

      {board.isRefetchError && <p role="alert" className="tv-small bg-red-700 p-2 text-center font-bold text-white">{tr(["Connexion perdue : affichage en attente de mise à jour.", "انقطع الاتصال: في انتظار التحديث.", "Connection lost: waiting for an update."], locale)}</p>}

      {shown ? (
        <section className={`grid min-h-0 flex-1 ${shown.layout === "split" && shown.image ? "grid-cols-2" : ""}`}>
          {shown.image && <img src={shown.image} alt="" className={`h-full min-h-0 w-full ${shown.layout === "full" ? "col-start-1 row-start-1 object-cover" : "object-cover"}`} />}
          <div className={`flex min-h-0 flex-col justify-center gap-[1.5vw] p-[4vw] ${shown.image && shown.layout === "full" ? "col-start-1 row-start-1 self-end bg-black/70 text-white" : ""}`}>
            {shown.kind === "partner" && <p className="tv-small font-bold uppercase">{tr(["Partenaire", "شريك", "Partner"], locale)}</p>}
            <h2 className="tv-big"><bdi>{shown.title}</bdi></h2>{shown.body && <p className="tv-mid whitespace-pre-line"><bdi>{shown.body}</bdi></p>}
          </div>
        </section>
      ) : (
        <section className="grid min-h-0 flex-1 gap-[1.2vw] p-[1.5vw]" style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(d.barbers.length, 1), 5)}, minmax(0, 1fr))` }}>
          {d.barbers.map(b => {
            const now = b.called[0] ?? b.serving[0];
            return (
              <article key={b.id} className="s-card flex min-h-0 flex-col overflow-hidden">
                <div className="flex items-center gap-[1vw] p-[1.2vw]"><Avatar name={b.name} photo={b.photo} className="h-[4vw] min-h-10 w-[4vw] min-w-10" /><div className="min-w-0"><h2 className="tv-mid truncate"><bdi>{b.name}</bdi></h2><p className="tv-small s-muted">{b.waiting.length} {tr(["en attente", "في الانتظار", "waiting"], locale)}</p></div></div>
                <div className="border-y p-[1.2vw]" style={b.called[0] ? { background: "var(--s-brand)", color: "var(--s-on-brand)", borderColor: "transparent" } : { borderColor: "var(--s-line)" }}>
                  <p className="tv-small font-bold">{b.called[0] ? tr(["Appelé", "تم النداء", "Called"], locale) : now ? tr(["En coupe", "يحلق الآن", "In the chair"], locale) : tr(["Disponible", "متاح", "Available"], locale)}</p>
                  {now ? <><p className="tv-big" dir="ltr">N°{ticketLabel(now.number)}</p><p className="tv-mid truncate"><bdi>{now.name}</bdi></p></> : <p className="tv-big s-muted">—</p>}
                </div>
                <ol className="min-h-0 flex-1 overflow-hidden">
                  {b.waiting.map((t, i) => <li key={t.id} className="flex items-center gap-[1vw] border-b px-[1.2vw] py-[.8vw]" style={{ borderColor: "var(--s-line)" }}><span className="tv-mid w-[2.2em] shrink-0 s-accent">{i + 1}</span><span className="tv-mid min-w-0 flex-1 truncate" dir="auto">{t.name}{t.child && <Baby className="ms-2 inline" size="1em" aria-label={tr(["enfant", "طفل", "child"], locale)} />}</span><span className="tv-small s-muted" dir="ltr">N°{ticketLabel(t.number)}</span></li>)}
                </ol>
              </article>
            );
          })}
          {!d.barbers.length && <p className="tv-mid m-auto text-center s-muted">{tr(["Aucun barbier actif.", "لا يوجد حلاق نشط.", "No active barber."], locale)}</p>}
        </section>
      )}

      {ticker && <div className="tv-ticker tv-mid py-[.6vw]"><span><bdi>{ticker}</bdi></span></div>}
      <footer className="flex items-center gap-[1.5vw] border-t px-[2vw] py-[.8vw]" style={{ borderColor: "var(--s-line)" }}>
        {qr && <img src={qr} alt={tr(["QR code pour prendre un ticket", "رمز QR لأخذ تذكرة", "QR code to get a ticket"], locale)} className="h-[7vw] min-h-16 rounded bg-white" />}
        <p className="tv-mid flex-1">{tr(["Scannez pour rejoindre la file", "امسح الرمز للانضمام إلى الطابور", "Scan to join the queue"], locale)}</p>
        {!sound && <button type="button" className="s-primary" onClick={turnOn}><Bell size={20} />{tr(["Activer le son et le plein écran", "تفعيل الصوت وملء الشاشة", "Turn on sound and full screen"], locale)}</button>}
      </footer>

      {call && (
        <div role="alert" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-[2vw] p-[4vw] text-center" style={{ background: "var(--s-brand)", color: "var(--s-on-brand)" }}>
          <p className="tv-title">{tr(["C'est votre tour", "حان دورك", "It's your turn"], locale)}</p>
          <p className="font-black leading-none" style={{ fontSize: "min(20vw, 38vh)" }} dir="ltr">N°{ticketLabel(call.number)}</p>
          <p className="tv-big"><bdi>{call.name}</bdi></p><p className="tv-title"><bdi>{call.barber}</bdi></p>
        </div>
      )}
    </main>
  );
}
