import type { T3 } from "@/lib/verticals";

/* L'heure du ciel, calculée minute par minute à partir du lever et du coucher réels du soleil. */
export type Tones = [from: string, mid: string, to: string];
export const NIGHT: Tones = ["#0e1756", "#1d3596", "#3a6fe0"];
const DAWN: Tones = ["#6d3bd8", "#e0527a", "#ffae3d"];
const MORNING: Tones = ["#1a6fe0", "#3aa3ee", "#ffdf9e"];
const NOON: Tones = ["#0b62e6", "#0a8df0", "#19cdf7"];
const AFTERNOON: Tones = ["#1561d8", "#2f97ea", "#ffd27f"];
const SUNSET: Tones = ["#6a2fc4", "#dd4a63", "#ff9a3d"];
const DUSK: Tones = ["#2b2380", "#6a3fa8", "#d0688f"];

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const blend = (a: string, b: string, k: number) => `#${[0, 1, 2].map(i => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * k).toString(16).padStart(2, "0")).join("")}`;
export const mix = (a: Tones, b: Tones, k: number): Tones => [blend(a[0], b[0], k), blend(a[1], b[1], k), blend(a[2], b[2], k)];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export type SkyTime = { name: T3; day: boolean; low: boolean; progress: number; darkness: number; tones: Tones };

/** Toutes les valeurs sont en minutes depuis minuit, heure de Tunis. */
export function skyTime(now: number, rise: number, set: number): SkyTime {
  const stops: [number, Tones][] = [[rise - 70, NIGHT], [rise - 5, DAWN], [rise + 20, DAWN], [rise + 80, MORNING], [rise + 180, NOON], [set - 180, NOON], [set - 90, AFTERNOON], [set - 25, SUNSET], [set + 5, SUNSET], [set + 35, DUSK], [set + 75, NIGHT]];
  const next = stops.findIndex(([at]) => at > now);
  const tones = next <= 0 ? NIGHT : mix(stops[next - 1][1], stops[next][1], (now - stops[next - 1][0]) / (stops[next][0] - stops[next - 1][0]));
  const day = now >= rise && now < set;
  const progress = day ? (now - rise) / (set - rise) : ((now - set + 1440) % 1440) / (1440 - set + rise);
  const darkness = now < (rise + set) / 2 ? clamp((rise + 10 - now) / 70) : clamp((now - set + 10) / 70);
  const name: T3 = now >= rise - 45 && now < rise + 30 ? ["Lever du soleil", "شروق الشمس", "Sunrise"] : now >= set - 30 && now < set + 30 ? ["Coucher du soleil", "غروب الشمس", "Sunset"]
    : day ? (now < 690 ? ["Matin", "صباحًا", "Morning"] : now < 840 ? ["Midi", "ظهرًا", "Midday"] : ["Après-midi", "بعد الظهر", "Afternoon"])
    : now >= set && now < 1320 ? ["Soir", "مساءً", "Evening"] : ["Nuit", "ليلًا", "Night"];
  return { name, day, low: now < rise + 45 && day || now >= set - 45 && day, progress, darkness, tones };
}
