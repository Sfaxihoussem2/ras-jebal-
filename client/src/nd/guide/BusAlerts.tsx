import { useEffect, useRef, useState } from "react";
import { BellRing, Volume2, X } from "lucide-react";
import { toast } from "sonner";
import { BUS_LINES, RAS_JEBEL } from "@shared/busLines";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  BUS_ALERTS_EVENT,
  busAlertDue,
  claimBusNotification,
  loadBusAlerts,
  type BusAlert,
  type BusOffset,
} from "@/lib/busAlerts";
import type { Locale } from "@/lib/i18n";
import { getAfricaTunisDateParts } from "@/lib/prayerTimes";
import { tr } from "@/lib/verticals";

/* Notifications + alarme sonore de départ de bus (15 min, 10 min, à l'heure) pour le compte connecté. */

type AlarmPayload = { title: string; body: string; url: string; offset: BusOffset; time: string };
const BUS_ALARM_EVENT = "rj-bus-alarm";

const currentLocale = (): Locale => {
  try { return (localStorage.getItem("rj-locale") as Locale) || "ar"; } catch { return "ar"; }
};

/** Carillon doux via Web Audio API (aucun fichier audio externe requis). */
function playBusChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 783.99, 1046.5]; // D5 → G5 → C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.3);
    });
    window.setTimeout(() => { void ctx.close(); }, 1000);
  } catch {
    /* audio bloqué par le navigateur avant interaction */
  }
}

export function busAlertMessage(destination: string, time: string, offset: BusOffset, locale: Locale) {
  const title = tr(
    [`🚌 Bus vers ${destination}`, `🚌 حافلة نحو ${destination}`, `🚌 Bus to ${destination}`],
    locale,
  );
  const body = offset
    ? tr(
      [`Départ dans ${offset} min (à ${time}).`, `الانطلاق بعد ${offset} دق (على الساعة ${time}).`, `Departs in ${offset} min (at ${time}).`],
      locale,
    )
    : tr(
      [`C'est l'heure du départ (${time}).`, `حان وقت الانطلاق (${time}).`, `It is departure time (${time}).`],
      locale,
    );
  return { title, body };
}

export async function showBusNotification(title: string, body: string, url: string, tag: string, offset: BusOffset = 15, time = "") {
  toast.info(`${title} — ${body}`);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<AlarmPayload>(BUS_ALARM_EVENT, { detail: { title, body, url, offset, time } }));
  }
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const options: NotificationOptions = {
    body,
    icon: "/rj-digital-icon.svg",
    badge: "/rj-digital-icon.svg",
    tag,
    data: { url },
  };
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return;
      }
    }
    new Notification(title, options);
  } catch {
    /* notification système facultative si bloquée par le navigateur */
  }
}

export function BusAlerts() {
  const { user } = useAuth();
  const userId = user?.id;
  const [alerts, setAlerts] = useState<BusAlert[]>(() => loadBusAlerts(userId));
  const [alarm, setAlarm] = useState<AlarmPayload | null>(null);
  const repeatRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => setAlerts(loadBusAlerts(userId));
    sync();
    window.addEventListener(BUS_ALERTS_EVENT, sync);
    return () => window.removeEventListener(BUS_ALERTS_EVENT, sync);
  }, [userId]);

  useEffect(() => {
    const onAlarm = (e: Event) => {
      const detail = (e as CustomEvent<AlarmPayload>).detail;
      setAlarm(detail);
      playBusChime();
      if (repeatRef.current) window.clearInterval(repeatRef.current);
      let count = 1;
      repeatRef.current = window.setInterval(() => {
        if (count >= 5) {
          if (repeatRef.current) window.clearInterval(repeatRef.current);
          repeatRef.current = null;
          return;
        }
        count += 1;
        playBusChime();
      }, 4000);
    };
    window.addEventListener(BUS_ALARM_EVENT, onAlarm);
    return () => {
      window.removeEventListener(BUS_ALARM_EVENT, onAlarm);
      if (repeatRef.current) window.clearInterval(repeatRef.current);
    };
  }, []);

  const dismiss = () => {
    if (repeatRef.current) {
      window.clearInterval(repeatRef.current);
      repeatRef.current = null;
    }
    setAlarm(null);
  };

  useEffect(() => {
    if (!userId || !alerts.length) return;
    const check = () => {
      const now = new Date();
      const p = getAfricaTunisDateParts(now);
      const pad = (n: number) => String(n).padStart(2, "0");
      const date = `${p.year}-${pad(p.month)}-${pad(p.day)}`;
      const minutes = p.hour * 60 + p.minute;
      const isSunday = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Tunis", weekday: "short" }).format(now) === "Sun";
      const locale = currentLocale();

      for (const alert of alerts) {
        if (!alert.offsets.length) continue;
        const line = BUS_LINES.find(l => l.id === alert.lineId);
        if (!line) continue;
        const due = busAlertDue(line, alert.direction, minutes, isSunday, alert.offsets);
        if (!due) continue;
        if (!claimBusNotification(userId, date, alert.lineId, alert.direction, due.time, due.offset)) continue;
        const destination = tr(alert.direction === "back" ? RAS_JEBEL : line.to, locale);
        const { title, body } = busAlertMessage(destination, due.time, due.offset, locale);
        const url = `/buses?ligne=${encodeURIComponent(alert.lineId)}${alert.direction === "back" ? "&sens=retour" : ""}`;
        void showBusNotification(title, body, url, `rj-bus:${date}:${alert.lineId}:${alert.direction}:${due.time}:${due.offset}`, due.offset, due.time);
      }
    };
    check();
    const timer = setInterval(check, 10_000);
    return () => clearInterval(timer);
  }, [userId, alerts]);

  if (!alarm) return null;
  const locale = currentLocale();
  const badge = alarm.offset
    ? tr([`Dans ${alarm.offset} min`, `بعد ${alarm.offset} دق`, `In ${alarm.offset} min`], locale)
    : tr(["Départ maintenant", "الانطلاق الآن", "Departing now"], locale);

  return (
    <section
      role="alertdialog"
      aria-label={alarm.title}
      dir={locale === "ar" ? "rtl" : "ltr"}
      style={{ fontFamily: '"Cairo", "Noto Sans Arabic", "Inter", sans-serif' }}
      onKeyDown={e => { if (e.key === "Escape") dismiss(); }}
      className="fixed bottom-4 start-4 z-[101] w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-2xl bg-[#0b3742] p-4 text-white shadow-2xl ring-2 ring-[#27c4c4]/60"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-l from-[#27c4c4] to-[#1f6bff] text-white animate-pulse">
            <BellRing size={22} aria-hidden />
          </span>
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11.5px] font-bold text-[#ffd27a]">{badge}</span>
            <p className="mt-1 text-[16px] font-extrabold leading-snug">{alarm.title}</p>
            <p className="mt-0.5 text-[13px] text-white/85">{alarm.body}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label={tr(["Arrêter l'alarme", "إيقاف المنبّه", "Stop alarm"], locale)}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={playBusChime} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-[13px] font-semibold hover:bg-white/25">
          <Volume2 size={15} aria-hidden />
          {tr(["Rejouer le son", "إعادة الصوت", "Replay sound"], locale)}
        </button>
        <button type="button" onClick={dismiss} className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-gradient-to-l from-[#27c4c4] to-[#1f6bff] px-3 text-[13px] font-bold text-white">
          {tr(["Arrêter l'alarme", "إيقاف المنبّه", "Stop alarm"], locale)}
        </button>
      </div>
    </section>
  );
}
