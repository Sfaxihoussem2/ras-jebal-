import { describe, expect, it } from "vitest";
import { NIGHT, skyTime } from "../client/src/nd/guide/skyTime";

const at = (h: number, m = 0) => skyTime(h * 60 + m, 7 * 60 + 30, 17 * 60 + 5);

describe("skyTime", () => {
  it("nomme chaque moment de la journée", () => {
    expect([at(3), at(7, 30), at(9), at(12, 30), at(15), at(17), at(19), at(23)].map(s => s.name[0])).toEqual(["Nuit", "Lever du soleil", "Matin", "Midi", "Après-midi", "Coucher du soleil", "Soir", "Nuit"]);
  });
  it("bascule jour et nuit au lever et au coucher réels", () => {
    expect([at(7, 29), at(7, 30), at(17, 4), at(17, 5)].map(s => s.day)).toEqual([false, true, true, false]);
  });
  it("reste valide et sans saut de couleur à chaque minute", () => {
    const red = (hex: string) => parseInt(hex.slice(1, 3), 16);
    for (let m = 0; m < 1440; m++) {
      const a = skyTime(m, 450, 1025); const b = skyTime((m + 1) % 1440, 450, 1025);
      expect(a.progress).toBeGreaterThanOrEqual(0); expect(a.progress).toBeLessThanOrEqual(1);
      a.tones.forEach((c, i) => { expect(c).toMatch(/^#[0-9a-f]{6}$/); expect(Math.abs(red(c) - red(b.tones[i]))).toBeLessThan(12); });
    }
    expect(at(0).tones).toEqual(NIGHT); expect(at(0).darkness).toBe(1); expect(at(12).darkness).toBe(0);
  });
});
