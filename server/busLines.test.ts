import { describe, expect, it } from "vitest";
import { BUS_LINES, minutesOf, nextDeparture } from "../shared/busLines";

describe("lignes de bus", () => {
  it("a des heures valides, dans l'ordre et sans doublon", () => {
    expect(new Set(BUS_LINES.map(l => l.id)).size).toBe(BUS_LINES.length);
    for (const l of BUS_LINES) for (const list of [l.there, l.back]) {
      for (const d of list) expect(d.time).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      const m = list.map(d => minutesOf(d.time)); expect(m, l.id).toEqual([...new Set(m)].sort((a, b) => a - b));
    }
  });
  it("trouve le prochain départ, et aucun le dimanche si la ligne ne circule pas", () => {
    const direct = BUS_LINES.find(l => l.id === "tunis-directe")!;
    expect(nextDeparture(direct, direct.there, minutesOf("06:00"), false)).toBe(1);
    expect(nextDeparture(direct, direct.there, minutesOf("16:00"), false)).toBe(-1);
    expect(nextDeparture(direct, direct.there, minutesOf("06:00"), true)).toBe(-1);
  });
});
