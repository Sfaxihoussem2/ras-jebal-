/** Logique de file d'attente partagée et sans effet de bord (testée dans server/salonQueue.test.ts). */
export type QueueStatus = "waiting" | "called" | "serving" | "done" | "no_show" | "cancelled";
export type QueueTicket = { id: number; barberId: number; status: QueueStatus; durationMin: number; number: number; startedAt: number | null; anyBarber: number };

export const ACTIVE_STATUSES: QueueStatus[] = ["waiting", "called", "serving"];
/** Une coupe qui dépasse sa durée prévue compte encore un peu, au lieu d'annoncer « 0 min ». */
const OVERRUN_MIN = 3;

export function remainingMin(ticket: QueueTicket, now: number) {
  if (ticket.status !== "serving" || !ticket.startedAt) return ticket.durationMin;
  return Math.max(OVERRUN_MIN, ticket.durationMin - (now - ticket.startedAt) / 60_000);
}

/** Minutes d'attente chez un barbier : tickets actifs, ou seulement ceux passant avant `before`. */
export function waitMinutes(tickets: QueueTicket[], barberId: number, now: number, before?: QueueTicket) {
  const ahead = tickets.filter(t => t.barberId === barberId && ACTIVE_STATUSES.includes(t.status) && (!before || (t.id !== before.id && (t.status !== "waiting" || t.number < before.number))));
  return Math.round(ahead.reduce((sum, t) => sum + remainingMin(t, now), 0));
}

/** Barbier le plus vite disponible ; à égalité, le premier de la liste. */
export function fastestBarber(tickets: QueueTicket[], barberIds: number[], now: number) {
  return barberIds.map(id => ({ id, wait: waitMinutes(tickets, id, now) })).sort((a, b) => a.wait - b.wait)[0]?.id ?? null;
}

/** Prochain client : la file du barbier, sinon le plus ancien client « sans préférence » d'une autre file. */
export function nextTicket<T extends QueueTicket>(tickets: T[], barberId: number): T | null {
  const waiting = tickets.filter(t => t.status === "waiting").sort((a, b) => a.number - b.number);
  return waiting.find(t => t.barberId === barberId) ?? waiting.find(t => t.anyBarber) ?? null;
}

export type TicketAction = "call" | "start" | "done" | "no_show" | "cancel" | "requeue";
const TRANSITIONS: Record<TicketAction, { from: QueueStatus[]; to: QueueStatus }> = {
  call: { from: ["waiting", "called"], to: "called" },
  start: { from: ["waiting", "called"], to: "serving" },
  done: { from: ["serving"], to: "done" },
  no_show: { from: ["waiting", "called"], to: "no_show" },
  cancel: { from: ["waiting", "called"], to: "cancelled" },
  requeue: { from: ["called", "serving", "no_show"], to: "waiting" },
};
export const applyAction = (status: QueueStatus, action: TicketAction) => (TRANSITIONS[action].from.includes(status) ? TRANSITIONS[action].to : null);

/** « Nathan Ben Salah » → « Nathan B. » : seul nom montré sur l'écran public. */
export function publicName(name: string) {
  const [first = "", second] = name.trim().split(/\s+/);
  return second ? `${first} ${Array.from(second)[0].toUpperCase()}.` : first;
}

export const ticketLabel = (n: number) => String(n).padStart(3, "0");

/** Coiffeurs et barbiers parmi les commerces (« restaurant barbecue » et « salon de thé » exclus). */
export const isHairBusiness = (b: { name: string; subcategory?: string | null; category?: string | null }) => /coiff|barbier|\bbarbers?\b|\bhair\b|حلاق/i.test(`${b.name} ${b.subcategory ?? ""} ${b.category ?? ""}`);

/* -------------------------------- Couleurs -------------------------------- */
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/** Rapproche la couleur du noir ou du blanc jusqu'à rester lisible (4,5:1) sur le fond donné. */
export function readableAccent(accent: string, background: string) {
  const target = luminance(background) > 0.4 ? 0 : 255;
  let current = accent;
  for (let i = 0; i < 40 && contrast(current, background) < 4.5; i += 1) current = `#${rgb(current).map(v => Math.round(v + (target - v) * 0.12).toString(16).padStart(2, "0")).join("")}`;
  return current;
}
export const textOn = (background: string) => (contrast(background, "#ffffff") >= contrast(background, "#0c1514") ? "#ffffff" : "#0c1514");
