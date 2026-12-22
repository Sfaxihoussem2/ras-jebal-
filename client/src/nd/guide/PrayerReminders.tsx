import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { PrayerKey } from "@/lib/prayerTimes";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";

/* Rappels de prière par notification : mêmes réglages et même clé de stockage que l'ancienne page. */

const KEY = "rj-prayer-preferences";
const PRAYERS: [PrayerKey, T3][] = [["Fajr", ["Fajr", "الفجر", "Fajr"]], ["Dhuhr", ["Dhuhr", "الظهر", "Dhuhr"]], ["Asr", ["Asr", "العصر", "Asr"]], ["Maghrib", ["Maghrib", "المغرب", "Maghrib"]], ["Isha", ["Isha", "العشاء", "Isha"]]];
const OFFSETS = [0, 5, 10, 15] as const;
type Prefs = { enabled: boolean; prayers: PrayerKey[]; offsetMinutes: (typeof OFFSETS)[number]; soundEnabled: boolean };
const DEFAULTS: Prefs = { enabled: false, prayers: PRAYERS.map(([k]) => k), offsetMinutes: 0, soundEnabled: true };

function load(): Prefs {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (!s) return DEFAULTS;
    return { enabled: Boolean(s.enabled), prayers: Array.isArray(s.prayers) ? PRAYERS.map(([k]) => k).filter(k => s.prayers.includes(k)) : DEFAULTS.prayers, offsetMinutes: OFFSETS.includes(s.offsetMinutes) ? s.offsetMinutes : 0, soundEnabled: s.soundEnabled !== false };
  } catch { return DEFAULTS; }
}
const supported = () => "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
const keyBytes = (value: string) => Uint8Array.from(atob((value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
/** Sans service worker actif, `ready` n'aboutit jamais : on abandonne après 5 s. */
const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error("service worker")), 5000))]);

export function PrayerReminders({ locale }: { locale: Locale }) {
  const [prefs, setPrefs] = useState<Prefs>(load); const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false);
  const [permission, setPermission] = useState(() => (supported() ? Notification.permission : "unsupported"));
  const key = trpc.catalog.prayerPushPublicKey.useQuery(); const save = trpc.catalog.savePrayerPreferences.useMutation(); const remove = trpc.catalog.removePrayerSubscription.useMutation();
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* stockage facultatif */ } }, [prefs]);

  const sendTo = async (sub: PushSubscription, p: Prefs) => {
    const j = sub.toJSON(); if (!j.endpoint || !j.keys?.p256dh || !j.keys.auth) throw new Error("subscription");
    await save.mutateAsync({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, enabled: true, prayers: p.prayers, offsetMinutes: p.offsetMinutes, soundEnabled: p.soundEnabled, locale });
  };
  const toggle = async () => {
    setBusy(true); setFailed(false);
    try {
      if (prefs.enabled) {
        setPrefs(p => ({ ...p, enabled: false })); const sub = await (await worker()).pushManager.getSubscription();
        if (sub) { await remove.mutateAsync({ endpoint: sub.endpoint }); await sub.unsubscribe(); }
      } else {
        const answer = await Notification.requestPermission(); setPermission(answer);
        if (answer !== "granted" || !key.data?.configured || !key.data.publicKey) return;
        const sub = await (await worker()).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key.data.publicKey) });
        await sendTo(sub, prefs); setPrefs(p => ({ ...p, enabled: true }));
      }
    } catch { setFailed(true); } finally { setBusy(false); }
  };
  const change = async (next: Prefs) => {
    setPrefs(next); if (!next.enabled) return; setFailed(false);
    try { const sub = await (await worker()).pushManager.getSubscription(); if (sub) await sendTo(sub, next); } catch { setFailed(true); }
  };

  const ready = Boolean(key.data?.configured && key.data.publicKey);
  const note: T3 | null = permission === "unsupported" ? ["Ce navigateur ne gère pas les notifications.", "هذا المتصفح لا يدعم الإشعارات.", "This browser does not support notifications."]
    : permission === "denied" ? ["Notifications bloquées : autorisez-les dans les réglages du navigateur.", "الإشعارات محظورة: اسمح بها من إعدادات المتصفح.", "Notifications are blocked: allow them in your browser settings."]
    : key.data && !ready ? ["Les rappels ne sont pas encore activés sur le site.", "التذكيرات غير مفعّلة على الموقع بعد.", "Reminders are not enabled on the site yet."]
    : failed ? ["Le réglage n'a pas pu être enregistré. Réessayez.", "تعذّر حفظ الإعداد. أعد المحاولة.", "The setting could not be saved. Try again."] : null;
  const chip = (on: boolean) => `h-9 rounded-full border px-3.5 text-[14px] font-semibold ${on ? "border-[var(--nd-brand)] bg-[var(--nd-brand)] text-white" : "border-[var(--nd-line)] bg-white"}`;
  return (
    <section aria-labelledby="nd-reminders" className="nd-card flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3"><h2 id="nd-reminders" className="flex items-center gap-2 text-[17px] font-bold"><Bell size={17} className="text-[var(--nd-brand)]" aria-hidden />{tr(["Rappels", "التذكيرات", "Reminders"], locale)}</h2><input type="checkbox" role="switch" className="nd-switch" checked={prefs.enabled} disabled={busy || (!prefs.enabled && (!ready || permission === "unsupported" || permission === "denied"))} onChange={() => void toggle()} aria-label={tr(["Activer les rappels de prière", "تفعيل تذكيرات الصلاة", "Turn on prayer reminders"], locale)} /></div>
      {note && <p role="status" className="rounded-lg bg-[#fff1e6] p-3 text-[13.5px]">{tr(note, locale)}</p>}
      <fieldset><legend className="nd-label mb-2">{tr(["Prières", "الصلوات", "Prayers"], locale)}</legend><div className="flex flex-wrap gap-2">{PRAYERS.map(([k, l]) => { const on = prefs.prayers.includes(k); return <button key={k} type="button" aria-pressed={on} disabled={on && prefs.prayers.length === 1} onClick={() => void change({ ...prefs, prayers: PRAYERS.map(([x]) => x).filter(x => (x === k ? !on : prefs.prayers.includes(x))) })} className={chip(on)}>{tr(l, locale)}</button>; })}</div></fieldset>
      <fieldset><legend className="nd-label mb-2">{tr(["Prévenir", "التنبيه", "Notify"], locale)}</legend><div className="flex flex-wrap gap-2">{OFFSETS.map(o => <button key={o} type="button" aria-pressed={prefs.offsetMinutes === o} onClick={() => void change({ ...prefs, offsetMinutes: o })} className={chip(prefs.offsetMinutes === o)}>{o ? tr([`${o} min avant`, `قبل ${o} دق`, `${o} min before`], locale) : tr(["À l'heure", "في الوقت", "On time"], locale)}</button>)}</div></fieldset>
      <label className="flex items-center justify-between gap-3 text-[14px] font-semibold">{tr(["Avec un son", "مع صوت", "With sound"], locale)}<input type="checkbox" role="switch" className="nd-switch" checked={prefs.soundEnabled} onChange={e => void change({ ...prefs, soundEnabled: e.target.checked })} /></label>
    </section>
  );
}
