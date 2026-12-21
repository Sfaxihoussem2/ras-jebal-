import { describe, expect, it } from "vitest";
import { applyAction, contrast, fastestBarber, isHairBusiness, nextTicket, publicName, readableAccent, waitMinutes, type QueueTicket } from "@shared/salon";
import { isQueueRead } from "./_core/security";
import { computeStats, openState } from "./salonQueue";

const NOW = Date.parse("2026-12-21T10:00:00Z");
const ticket = (number: number, barberId: number, over: Partial<QueueTicket> = {}): QueueTicket => ({ id: number, number, barberId, status: "waiting", durationMin: 20, startedAt: null, anyBarber: 0, ...over });

describe("file d'attente des salons", () => {
  it("additionne le reste de la coupe en cours et les clients devant", () => {
    const cut = ticket(1, 1, { status: "serving", startedAt: NOW - 15 * 60_000 });
    const list = [cut, ticket(2, 1, { durationMin: 30 }), ticket(3, 1), ticket(4, 2)];
    expect(waitMinutes(list, 1, NOW)).toBe(5 + 30 + 20);
    expect(waitMinutes(list, 1, NOW, list[2])).toBe(5 + 30);
    expect(waitMinutes([{ ...cut, startedAt: NOW - 60 * 60_000 }], 1, NOW)).toBe(3);
  });

  it("affecte « sans préférence » au barbier le plus rapide", () => {
    expect(fastestBarber([ticket(1, 1), ticket(2, 2, { durationMin: 10 })], [1, 2], NOW)).toBe(2);
    expect(fastestBarber([], [], NOW)).toBeNull();
  });

  it("appelle sa propre file avant les clients sans préférence des autres", () => {
    expect(nextTicket([ticket(1, 2, { anyBarber: 1 }), ticket(2, 1)], 1)?.number).toBe(2);
    expect(nextTicket([ticket(1, 2), ticket(3, 2, { anyBarber: 1 })], 1)?.number).toBe(3);
    expect(nextTicket([ticket(1, 2)], 1)).toBeNull();
  });

  it("refuse les changements d'état incohérents", () => {
    expect(applyAction("waiting", "call")).toBe("called");
    expect(applyAction("called", "start")).toBe("serving");
    expect(applyAction("waiting", "done")).toBeNull();
    expect(applyAction("done", "requeue")).toBeNull();
  });

  it("n'affiche que le prénom et l'initiale", () => {
    expect(publicName("  Nathan  Ben Salah ")).toBe("Nathan B.");
    expect(publicName("محمد علي")).toBe("محمد ع.");
    expect(publicName("Sami")).toBe("Sami");
  });

  it("garde une couleur lisible sur fond clair et sombre", () => {
    for (const color of ["#ffffff", "#000000", "#c9a84c", "#ff6b35"]) for (const bg of ["#ffffff", "#0c1514"]) expect(contrast(readableAccent(color, bg), bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("ouvre selon l'activation, la pause, les horaires et les congés", () => {
    const hours = [{ weekday: 0, openMin: 540, closeMin: 1140 }];
    const monday = { date: "2026-12-21", minutes: 600 };
    const on = { enabled: 1, paused: 0 };
    expect(openState(undefined, hours, [], monday)).toBe("disabled");
    expect(openState({ enabled: 1, paused: 1 }, hours, [], monday)).toBe("paused");
    expect(openState(on, hours, [], monday)).toBe("open");
    expect(openState(on, hours, [], { ...monday, minutes: 1140 })).toBe("closed");
    expect(openState(on, hours, ["2026-12-21"], monday)).toBe("closed");
    expect(openState(on, [], [], monday)).toBe("open");
  });

  it("calcule les statistiques", () => {
    const base = { day: "2026-12-21", barberId: 1, serviceName: "Coupe", createdAt: NOW, calledAt: null, startedAt: null, finishedAt: null };
    const min = 60_000;
    const s = computeStats([
      { ...base, status: "done", calledAt: NOW + 10 * min, startedAt: NOW + 10 * min, finishedAt: NOW + 30 * min },
      { ...base, status: "no_show", calledAt: NOW + 20 * min }, { ...base, status: "waiting" },
    ], ["2026-12-20", "2026-12-21"], new Map([[1, "Mehdi"]]));
    expect(s).toMatchObject({ total: 3, done: 1, noShow: 1, completionRate: 50, serviceMin: 20, waitMin: 15, barbers: [{ name: "Mehdi", n: 1 }] });
    expect(s.hours[11].n).toBe(3); // 10 h UTC = 11 h à Tunis
    expect(s.table[0]).toMatchObject({ day: "2026-12-21", total: 1, byService: [1] });
    expect(computeStats([], [], new Map()).completionRate).toBeNull();
  });

  it("reconnaît les coiffeurs parmi les commerces", () => {
    expect(isHairBusiness({ name: "Coiffeur Barber" })).toBe(true);
    expect(isHairBusiness({ name: "Centre T", subcategory: "Salon de coiffure / esthétique" })).toBe(true);
    expect(isHairBusiness({ name: "Fruits de Mer", subcategory: "Restaurant barbecue / fruits de mer" })).toBe(false);
    expect(isHairBusiness({ name: "Arabesque", subcategory: "Salon de thé" })).toBe(false);
  });

  it("réserve la limite élargie aux seules lectures de la file", () => {
    expect(isQueueRead({ method: "GET", path: "/salon.board,salon.ticket" })).toBe(true);
    expect(isQueueRead({ method: "POST", path: "/salon.join" })).toBe(false);
    expect(isQueueRead({ method: "GET", path: "/salon.page,booking.config" })).toBe(false);
  });
});
