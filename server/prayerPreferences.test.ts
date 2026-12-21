import { describe, expect, it } from "vitest";
import { validatePrayerPreferences } from "./prayerPreferences";

describe("validatePrayerPreferences", () => {
  it("accepts valid preferences", () => {
    expect(validatePrayerPreferences({
      enabled: true,
      prayers: ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"],
      offsetMinutes: 10,
      soundEnabled: true,
      locale: "ar",
    })).toMatchObject({ offsetMinutes: 10, soundEnabled: true });
  });

  it("rejects invalid offsets", () => {
    expect(() => validatePrayerPreferences({
      enabled: true,
      prayers: ["Fajr"],
      offsetMinutes: 7,
      soundEnabled: false,
      locale: "fr",
    })).toThrow();
  });

  it("rejects unknown prayer names", () => {
    expect(() => validatePrayerPreferences({
      enabled: true,
      prayers: ["Sunrise"],
      offsetMinutes: 0,
      soundEnabled: false,
      locale: "en",
    })).toThrow();
  });
});
