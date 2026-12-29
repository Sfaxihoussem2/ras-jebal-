import { describe, expect, it } from "vitest";
import { formatCountdown, getAfricaTunisDateParts, getNextPrayer } from "../client/src/lib/prayerTimes";

const timings = {
  Fajr: "05:38",
  Sunrise: "07:13",
  Dhuhr: "12:12",
  Asr: "14:49",
  Maghrib: "17:10",
  Isha: "18:40",
};

describe("getNextPrayer", () => {
  it("selects Fajr after midnight", () => {
    expect(getNextPrayer(new Date("2026-12-12T02:00:00+01:00"), timings).key).toBe("Fajr");
  });

  it("selects Dhuhr after Fajr", () => {
    expect(getNextPrayer(new Date("2026-12-12T06:00:00+01:00"), timings).key).toBe("Dhuhr");
  });

  it("moves from Isha to next-day Fajr", () => {
    const result = getNextPrayer(new Date("2026-12-12T19:00:00+01:00"), timings);
    expect(result.key).toBe("Fajr");
    expect(result.isNextDay).toBe(true);
  });

  it("returns next-day Fajr at 20:06 after Isha", () => {
    const result = getNextPrayer(new Date("2026-12-29T20:06:00+01:00"), timings);
    expect(result.key).toBe("Fajr");
    expect(result.time).toBe("05:38");
    expect(result.isNextDay).toBe(true);
  });

  it("enters the next prayer exactly at a prayer time", () => {
    expect(getNextPrayer(new Date("2026-12-12T12:12:00+01:00"), timings).key).toBe("Asr");
  });

  it("uses Africa/Tunis wall-clock time on a device in another timezone", () => {
    const result = getNextPrayer(new Date("2026-12-11T23:30:00Z"), timings);
    expect(result.key).toBe("Fajr");
    expect(result.isNextDay).toBe(false);
  });
});

describe("formatCountdown", () => {
  it("formats hours, minutes, and seconds", () => {
    expect(formatCountdown(3_661_000)).toBe("01:01:01");
  });

  describe("Africa/Tunis wall clock", () => {
    it("maps 23:30 UTC to the same next local date", () => {
      expect(getAfricaTunisDateParts(new Date("2026-12-11T23:30:00Z"))).toEqual({
        year: 2026,
        month: 12,
        day: 12,
        hour: 0,
        minute: 30,
      });
    });
  });

  it("never returns a negative countdown", () => {
    expect(formatCountdown(-10_000)).toBe("00:00:00");
  });
});
