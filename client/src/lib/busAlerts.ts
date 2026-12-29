import { minutesOf, type BusLine } from "@shared/busLines";

/* Alertes de départ de bus par compte, gardées sur l'appareil (15 min, 10 min, à l'heure). */
export const BUS_OFFSETS = [15, 10, 0] as const;
export type BusOffset = (typeof BUS_OFFSETS)[number];
export type BusDirection = "there" | "back";
export type BusAlert = { lineId: string; direction: BusDirection; offsets: BusOffset[] };

const storageKey = (userId: number | string) => `rj-bus-alerts:${userId}`;
const notifiedKey = (userId: number | string) => `rj-bus-notified:${userId}`;
export const BUS_ALERTS_EVENT = "rj-bus-alerts-change";

export function loadBusAlerts(userId: number | string | null | undefined): BusAlert[] {
  if (!userId) return [];
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(userId)) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((item): item is BusAlert => {
      if (!item || typeof item.lineId !== "string") return false;
      if (item.direction !== "there" && item.direction !== "back") return false;
      return Array.isArray(item.offsets) && item.offsets.every((o: unknown) => BUS_OFFSETS.includes(o as BusOffset));
    });
  } catch {
    return [];
  }
}

export function saveBusAlerts(userId: number | string, alerts: BusAlert[]) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(alerts));
  } catch {
    /* stockage facultatif */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BUS_ALERTS_EVENT));
  }
}

/** Retourne le premier départ dû (15 min, 10 min ou à l'heure), avec marge de 2 min pour les onglets ralentis. */
export function busAlertDue(
  line: Pick<BusLine, "sunday" | "there" | "back">,
  direction: BusDirection,
  minutes: number,
  isSunday: boolean,
  offsets: readonly BusOffset[],
): { time: string; offset: BusOffset } | null {
  if (isSunday && !line.sunday) return null;
  const list = direction === "back" ? line.back : line.there;
  for (const dep of list) {
    const depMin = minutesOf(dep.time);
    for (const offset of offsets) {
      const target = ((depMin - offset) % 1440 + 1440) % 1440;
      const late = ((minutes - target) % 1440 + 1440) % 1440;
      if (late >= 0 && late <= 2) {
        return { time: dep.time, offset };
      }
    }
  }
  return null;
}

/** Vrai une seule fois par compte, jour, ligne, sens, horaire et délai. */
export function claimBusNotification(
  userId: number | string,
  date: string,
  lineId: string,
  direction: BusDirection,
  time: string,
  offset: BusOffset,
): boolean {
  const id = `${date}:${lineId}:${direction}:${time}:${offset}`;
  try {
    const seen: string[] = JSON.parse(localStorage.getItem(notifiedKey(userId)) ?? "[]");
    if (Array.isArray(seen) && seen.includes(id)) return false;
    const next = [...(Array.isArray(seen) ? seen.filter(k => k.startsWith(date)) : []), id];
    localStorage.setItem(notifiedKey(userId), JSON.stringify(next));
  } catch {
    /* stockage facultatif */
  }
  return true;
}
