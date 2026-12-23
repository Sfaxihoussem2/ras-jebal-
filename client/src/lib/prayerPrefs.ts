import type { PrayerKey, PrayerTimings } from "./prayerTimes";

/* Réglages des rappels de prière, gardés sur l'appareil. */
const KEY = "rj-prayer-preferences";
const PLAYED = "rj-adhan-played";
export const PRAYER_KEYS: PrayerKey[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
export const OFFSETS = [0, 5, 10, 15] as const;
/** `adhan` : l'adhan joué dans le site ouvert, seulement si la personne l'a choisi. */
export type Prefs = { enabled: boolean; prayers: PrayerKey[]; offsetMinutes: (typeof OFFSETS)[number]; adhan: boolean };
const DEFAULTS: Prefs = { enabled: false, prayers: PRAYER_KEYS, offsetMinutes: 0, adhan: false };

export function loadPrefs(): Prefs {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (!s) return DEFAULTS;
    return { enabled: Boolean(s.enabled), prayers: Array.isArray(s.prayers) ? PRAYER_KEYS.filter(k => s.prayers.includes(k)) : PRAYER_KEYS, offsetMinutes: OFFSETS.includes(s.offsetMinutes) ? s.offsetMinutes : 0, adhan: s.adhan === true };
  } catch { return DEFAULTS; }
}
export function savePrefs(prefs: Prefs) { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* stockage facultatif */ } }

/** Prière dont l'heure vient d'arriver. Deux minutes de marge : un onglet en arrière-plan est ralenti par le navigateur. */
export function prayerDue(timings: PrayerTimings, minutes: number, prayers: PrayerKey[]): PrayerKey | null {
  return prayers.find(k => { const [h, m] = timings[k].split(":").map(Number); const late = minutes - (h * 60 + m); return late >= 0 && late <= 2; }) ?? null;
}
/** Vrai une seule fois par prière et par jour, même avec plusieurs onglets ouverts. */
export function claimAdhan(date: string, prayer: PrayerKey) {
  try { const id = `${date}:${prayer}`; if (localStorage.getItem(PLAYED) === id) return false; localStorage.setItem(PLAYED, id); } catch { /* stockage facultatif */ }
  return true;
}

export const ADHAN_EVENT = "rj-adhan";
export const playAdhan = (prayer?: PrayerKey) => window.dispatchEvent(new CustomEvent(ADHAN_EVENT, { detail: prayer ?? null }));
