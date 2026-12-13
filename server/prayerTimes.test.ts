import { describe, expect, it } from "vitest";
import { parseAladhanPrayerResponse } from "./externalData";

describe("parseAladhanPrayerResponse", () => {
  it("accepts a complete live AlAdhan response", () => {
    const data = parseAladhanPrayerResponse({
      data: {
        timings: {
          Fajr: "05:38 (CET)",
          Sunrise: "07:13 (CET)",
          Dhuhr: "12:12 (CET)",
          Asr: "14:49 (CET)",
          Maghrib: "17:10 (CET)",
          Isha: "18:40 (CET)",
        },
        date: {
          readable: "12 Dec 2026",
          hijri: { day: "2", month: { ar: "جمادى الآخرة" }, year: "1448" },
        },
        meta: { method: { name: "Tunisia" } },
      },
    });

    expect(data.liveFetched).toBe(true);
    expect(data.timings).toMatchObject({
      Fajr: "05:38",
      Dhuhr: "12:12",
      Asr: "14:49",
      Maghrib: "17:10",
      Isha: "18:40",
    });
  });

  it("returns unavailable instead of static times for an incomplete response", () => {
    const data = parseAladhanPrayerResponse({
      data: {
        timings: {
          Fajr: "05:38",
          Dhuhr: "12:12",
          Maghrib: "17:10",
        },
      },
    });

    expect(data.liveFetched).toBe(false);
    expect(data.timings).toBeNull();
    expect(data.fallbackReason).not.toBe("");
  });

  it("returns unavailable when the API response is missing", () => {
    const data = parseAladhanPrayerResponse(null);

    expect(data.liveFetched).toBe(false);
    expect(data.timings).toBeNull();
    expect(data.fallbackReason).not.toBe("");
  });
});
