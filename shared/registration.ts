import { z } from "zod";

const t = (max: number) => z.string().trim().max(max).default("");
export const GPS = /^-?\d{1,2}\.\d{3,15},-?\d{1,3}\.\d{3,15}$/;
/** Position « lat,lng » lisible et située dans la région (écarte les fautes de frappe). */
export function parseGps(value?: string | null): { lat: number; lng: number } | null {
  const m = (value ?? "").match(/(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)/);
  const lat = Number(m?.[1]); const lng = Number(m?.[2]);
  return m && lat > 36.8 && lat < 37.6 && lng > 9.3 && lng < 11 ? { lat, lng } : null;
}
/** Informations facultatives de l'inscription pro (07.02), reprises dans la page à l'approbation. */
export const registrationDetails = z.object({
  subcategory: t(300), whatsapp: t(80), facebook: t(300), instagram: t(300), website: t(300),
  gps: z.string().trim().refine(v => !v || GPS.test(v), "Position incorrecte").default(""),
  hours: t(1000), prices: t(500), photos: z.array(z.string().max(500)).max(8).default([]),
});
export type RegistrationDetails = z.infer<typeof registrationDetails>;

export type DayHours = { open: string; close: string } | null;
export const DAYS_FR = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
/** Regroupe les jours qui se suivent avec les mêmes heures : « Lundi – Jeudi : 12:00 – 23:00 ». */
export function hoursText(days: DayHours[]): string {
  const label = (d: DayHours) => (d ? `${d.open} – ${d.close}` : "Fermé"); const lines: string[] = [];
  if (days.every(d => !d)) return "";
  for (let i = 0; i < days.length; ) { let j = i; while (j + 1 < days.length && label(days[j + 1]) === label(days[i])) j++; lines.push(`${i === j ? DAYS_FR[i] : `${DAYS_FR[i]} – ${DAYS_FR[j]}`} : ${label(days[i])}`); i = j + 1; }
  return lines.join("\n");
}
