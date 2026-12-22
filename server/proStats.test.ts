import { describe, expect, it } from "vitest";
import { bucketize, change } from "./proStats";

describe("statistiques pro", () => {
  const today = new Date("2026-12-21T15:00:00Z");
  it("compte par jour sur 7 jours et ignore les dates hors période", () => {
    const b = bucketize([{ day: "2026-12-21", type: "view", n: 3 }, { day: "2026-12-15", type: "call", n: 1 }, { day: "2026-12-10", type: "view", n: 9 }], 7, today);
    expect(b).toHaveLength(7);
    expect(b[0]).toMatchObject({ from: "2026-12-15", call: 1, view: 0 });
    expect(b[6]).toMatchObject({ from: "2026-12-21", view: 3 });
  });
  it("regroupe par semaine au-delà de 30 jours", () => {
    const b = bucketize([{ day: "2026-12-21", type: "whatsapp", n: 2 }, { day: "2026-12-20", type: "whatsapp", n: 1 }], 90, today);
    expect(b).toHaveLength(13);
    expect(b.reduce((n, x) => n + x.whatsapp, 0)).toBe(3);
  });
  it("calcule l'évolution sans diviser par zéro", () => {
    expect(change(120, 100)).toBe(20);
    expect(change(5, 0)).toBeNull();
  });
});
