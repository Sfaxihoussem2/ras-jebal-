/**
 * Bus au départ de Ras Jebel : horaires d'hiver 2026 relevés le 22/12/2026 sur bizerteconnect.com.
 * L'horaire d'été n'y est pas publié. Pour mettre à jour : modifier les heures ci-dessous (« heure » ou « heure|note »).
 */
type Text = [fr: string, ar: string, en: string];
export type Departure = { time: string; note: Text | null };
export type BusLine = { id: string; to: Text; name: Text; outside: boolean; sunday: boolean; there: Departure[]; back: Departure[] };
export const RAS_JEBEL: Text = ["Ras Jebel", "رأس الجبل", "Ras Jebel"];
export const BUS_SOURCE = "https://bizerteconnect.com/bus-schedules";

const via = (fr: string, ar: string): Text => [`Via ${fr}`, `عبر ${ar}`, `Via ${fr}`];
const same = (fr: string, ar: string): Text => [fr, ar, fr];
const NOTES: Record<string, Text> = {
  f: ["Féminin", "نسائي", "Women"], fcz: ["Féminin · Cap Zebib", "نسائي · كاب زبيب", "Women · Cap Zebib"], fs: ["Féminin · via Sounine", "نسائي · عبر صونين", "Women · via Sounine"], fb: ["Féminin · via Bajou", "نسائي · عبر باجو", "Women · via Bajou"],
  garia: same("El Garia", "القرية"), vgaria: via("El Garia", "القرية"), sb: via("Sidi Bouchoucha", "سيدي بوشوشة"), utique: via("Utique", "أوتيك"), garnata: via("Garnata", "قرناطة"), alia: via("El Alia", "العالية"), charguia: via("Charguia", "الشرقية"), bajou: via("Bajou", "باجو"),
  sr: same("Sounine · Rafraf", "صونين · رفراف"), s: same("Sounine", "صونين"), r: same("Rafraf", "رفراف"), hammari: same("El Hammari", "الحماري"), port: ["Le port", "الميناء", "The port"],
  rtu: ["Rafraf – Tunis via Utique", "رفراف – تونس عبر أوتيك", "Rafraf – Tunis via Utique"], rrj: same("Rafraf · Ras Jebel", "رفراف · رأس الجبل"), corr: ["Correspondance Tunis", "مراسلة تونس", "Tunis connection"],
  fac: ["Via la faculté de Menzel Abderrahmane, sauf samedi, dimanche et jours fériés", "عبر كلية منزل عبد الرحمان، ما عدا السبت والأحد والعطل", "Via Menzel Abderrahmane faculty, except weekends and holidays"],
};
const times = (list: string): Departure[] => list.split(" ").filter(Boolean).map(x => { const [time, note] = x.split("|"); if (note && !NOTES[note]) throw new Error(`Note de bus inconnue : ${note}`); return { time, note: note ? NOTES[note] : null }; });
const line = (id: string, to: Text, sunday: boolean, there: string, back: string, extra: { name?: Text; outside?: boolean } = {}): BusLine => ({ id, to, sunday, outside: extra.outside ?? false, name: extra.name ?? [`Ligne ${RAS_JEBEL[0]} – ${to[0]}`, `خط ${RAS_JEBEL[1]} – ${to[1]}`, `${RAS_JEBEL[2]} – ${to[2]} line`], there: times(there), back: times(back) });
const students = (n: number): Text => [`Ligne Ras Jebel – Sounine – Rafraf (réservée aux élèves ${n})`, `خط رأس الجبل – صونين – رفراف (خاص بالتلاميذ ${n})`, `Ras Jebel – Sounine – Rafraf (pupils only ${n})`];
const RAFRAF = same("Rafraf", "رفراف"); const TUNIS = same("Tunis", "تونس");

export const BUS_LINES: BusLine[] = [
  line("bizerte", same("Bizerte", "بنزرت"), true, "05:45 09:15 15:10", "07:15 12:30 17:00|fac"),
  line("tunis-directe", TUNIS, false, "05:45|charguia 12:00|charguia 15:30|charguia", "09:00 14:00 17:00", { outside: true, name: ["Ligne Ras Jebel – Tunis (directe)", "خط رأس الجبل – تونس (مسترسل)", "Ras Jebel – Tunis (direct)"] }),
  line("tunis-garnata", TUNIS, true, "07:00 09:15 13:00|utique 14:00 15:30|rtu", "10:00|utique 11:00 15:00|garnata 15:30|alia 17:30|rrj", { outside: true, name: ["Ligne Ras Jebel – Tunis (via Garnata)", "خط رأس الجبل – تونس (عبر قرناطة)", "Ras Jebel – Tunis (via Garnata)"] }),
  line("rafraf-1", RAFRAF, true, "07:10 08:00 12:00|r 14:00|sr 17:00 18:00|s", "07:30|sr 08:20|sr 13:20|s 14:30 17:25|sr 18:20", { name: students(1) }),
  line("rafraf-2", RAFRAF, true, "07:10 11:00 12:00 13:45|hammari 17:00 18:00|r", "07:30 11:30 13:20 14:15 17:25 18:30", { name: students(2) }),
  line("metline", same("Metline", "الماتلين"), false, "05:50|garia 06:50 08:00 09:00|sb 12:00 17:00 18:00|f", "", { name: ["Ligne Ras Jebel – El Garia – Metline – Ras Jebel", "خط رأس الجبل – القرية – الماتلين – رأس الجبل", "Ras Jebel – El Garia – Metline – Ras Jebel"] }),
  line("ghar-el-melh", same("Ghar El Melh", "غار الملح"), false, "05:50 06:50 08:00 09:15|bajou 10:30 12:00|bajou 17:00|bajou 18:00|bajou", "06:15|fb 07:15|bajou 08:45|port 10:00|bajou 11:10 13:15|bajou 17:30|bajou 18:30"),
  line("hammari", same("El Hammari", "الحماري"), false, "05:45 06:50 08:00 09:30 11:00 12:00 17:00 18:00", "06:15|fs 07:15 08:30 10:15 11:30 13:15 17:30 18:30"),
  line("sidi-bouchoucha", same("Sidi Bouchoucha", "سيدي بوشوشة"), true, "05:50 06:15|fcz 06:50 07:15 08:00 08:15 12:00 13:25 14:00|vgaria 14:20 17:00 17:30 18:00|fcz 18:30", ""),
  line("cap-zebib", same("Cap Zebib", "كاب زبيب"), true, "06:45 11:00 12:00 17:00 18:00", "07:10|f 11:30 13:10 17:25 18:25"),
  line("garnata", same("Garnata", "قرناطة"), true, "05:30|f 06:45 10:30 12:00 17:00 18:10", "06:05|f 07:10 11:00 13:10 17:30 19:20|corr"),
  line("zahana", same("Zahana", "زهانة"), false, "06:20 08:00 12:00 16:15 18:00", "07:10 08:45 13:10 17:10 18:30", { name: ["Ligne Ras Jebel – Zahana – Ras Jebel", "خط رأس الجبل – زهانة – رأس الجبل", "Ras Jebel – Zahana – Ras Jebel"] }),
];

export const minutesOf = (time: string) => { const [h, m] = time.split(":").map(Number); return h * 60 + m; };
/** Premier départ à venir aujourd'hui ; -1 s'il n'y en a plus, ou si la ligne ne circule pas le dimanche. */
export const nextDeparture = (line: Pick<BusLine, "sunday">, list: Departure[], minutes: number, isSunday: boolean) => (isSunday && !line.sunday ? -1 : list.findIndex(d => minutesOf(d.time) >= minutes));
