import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { addDays, computeSlots, DEFAULT_SETTINGS, formatMinutes, isDate, parseTime, tunisNow, weekdayOf, type Settings } from "./booking";
import type { TrpcContext } from "./_core/context";

const MON_TO_SAT = [0, 1, 2, 3, 4, 5].map(weekday => ({ weekday, openMin: 9 * 60, closeMin: 12 * 60 }));
const base = { durationMin: 30, settings: DEFAULT_SETTINGS, hours: MON_TO_SAT, daysOff: [] as string[], busy: [], now: { date: "2026-12-14", minutes: 8 * 60 } };
// 2026-12-21 est un lundi ; 2026-12-20 un dimanche.
const MONDAY = "2026-12-21";
const SUNDAY = "2026-12-20";

describe("dates et heures", () => {
  it("calcule le jour de la semaine (lundi = 0)", () => {
    expect(weekdayOf(MONDAY)).toBe(0);
    expect(weekdayOf(SUNDAY)).toBe(6);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("valide les dates et les heures", () => {
    expect(isDate("2026-02-30")).toBe(false);
    expect(isDate("2026-12-21")).toBe(true);
    expect(parseTime("09:30")).toBe(570);
    expect(parseTime("24:00")).toBeNull();
    expect(formatMinutes(570)).toBe("09:30");
    expect(tunisNow(new Date("2026-12-21T10:30:00Z"))).toEqual({ date: "2026-12-21", minutes: 11 * 60 + 30 });
  });
});

describe("computeSlots", () => {
  it("génère les créneaux dans la plage d'ouverture, sans dépasser la fermeture", () => {
    const slots = computeSlots({ ...base, date: MONDAY });
    expect(slots[0]).toBe(540);
    expect(slots[slots.length - 1]).toBe(12 * 60 - 30);
    expect(slots).toHaveLength(((3 * 60 - 30) / 15) + 1);
  });
  it("ferme le dimanche, les jours de congé, le passé et au-delà de l'horizon", () => {
    expect(computeSlots({ ...base, date: SUNDAY })).toEqual([]);
    expect(computeSlots({ ...base, date: MONDAY, daysOff: [MONDAY] })).toEqual([]);
    expect(computeSlots({ ...base, date: "2026-12-13" })).toEqual([]);
    expect(computeSlots({ ...base, date: addDays(base.now.date, 31) })).toEqual([]);
  });
  it("respecte le préavis minimum le jour même", () => {
    const today = "2026-12-14"; // lundi
    expect(weekdayOf(today)).toBe(0);
    const slots = computeSlots({ ...base, date: today, now: { date: today, minutes: 9 * 60 + 10 } });
    expect(slots[0]).toBe(10 * 60 + 15); // 9h10 + 60 min = 10h10 → premier pas de 15 min ≥ 10h10
  });
  it("exclut les créneaux qui chevauchent un rendez-vous existant (capacité 1)", () => {
    const slots = computeSlots({ ...base, date: MONDAY, busy: [{ startMin: 9 * 60 + 30, endMin: 10 * 60 }] });
    expect(slots).not.toContain(9 * 60 + 15); // 9h15–9h45 chevauche
    expect(slots).not.toContain(9 * 60 + 30);
    expect(slots).toContain(9 * 60);          // 9h00–9h30 finit au début du rendez-vous
    expect(slots).toContain(10 * 60);
  });
  it("accepte plusieurs clients en parallèle selon la capacité", () => {
    const settings: Settings = { ...DEFAULT_SETTINGS, capacity: 2 };
    const busy = [{ startMin: 540, endMin: 570 }];
    expect(computeSlots({ ...base, settings, date: MONDAY, busy })).toContain(540);
    expect(computeSlots({ ...base, settings, date: MONDAY, busy: [...busy, { startMin: 540, endMin: 570 }] })).not.toContain(540);
  });
  it("gère une pause déjeuner (deux plages le même jour)", () => {
    const hours = [{ weekday: 0, openMin: 540, closeMin: 720 }, { weekday: 0, openMin: 840, closeMin: 960 }];
    const slots = computeSlots({ ...base, hours, date: MONDAY, durationMin: 60 });
    expect(slots).toContain(660);
    expect(slots).not.toContain(720);
    expect(slots).toContain(840);
    expect(slots[slots.length - 1]).toBe(900);
  });
});

const anon = (): TrpcContext => ({ user: null, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] });

describe("routeur booking", () => {
  it("réserve l'agenda et la configuration aux comptes connectés", async () => {
    const c = appRouter.createCaller(anon());
    await expect(c.booking.mine()).rejects.toThrow();
    await expect(c.booking.agenda({ entryId: 1 })).rejects.toThrow();
    await expect(c.booking.setStatus({ id: 1, status: "confirmed" })).rejects.toThrow();
    await expect(c.booking.saveSetup({ entryId: 1, settings: { slotStepMin: 15, minNoticeMin: 60, maxDaysAhead: 30, capacity: 1, autoConfirm: false }, services: [], hours: [] })).rejects.toThrow();
  });
  it("valide les entrées publiques avant tout accès à la base", async () => {
    const c = appRouter.createCaller(anon());
    await expect(c.booking.create({ entryId: 1, serviceId: 1, date: "demain", time: "10:00", name: "Ali", phone: "22123456" })).rejects.toThrow();
    await expect(c.booking.create({ entryId: 1, serviceId: 1, date: "2026-12-21", time: "10h", name: "Ali", phone: "22123456" })).rejects.toThrow();
    await expect(c.booking.create({ entryId: 1, serviceId: 1, date: "2026-12-21", time: "10:00", name: "A", phone: "1" })).rejects.toThrow();
    await expect(c.booking.days({ entryId: 1, serviceId: 1, month: "2026-13x" })).rejects.toThrow();
  });
});
