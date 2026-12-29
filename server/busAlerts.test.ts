import { describe, expect, it } from "vitest";
import { BUS_OFFSETS, busAlertDue } from "../client/src/lib/busAlerts";

const line = {
  sunday: false,
  there: [
    { time: "07:30", note: null },
    { time: "00:05", note: null },
  ],
  back: [{ time: "14:00", note: null }],
};

describe("busAlertDue", () => {
  it("triggers 15 min before departure", () => {
    expect(busAlertDue(line, "there", 7 * 60 + 15, false, BUS_OFFSETS)).toEqual({ time: "07:30", offset: 15 });
  });

  it("triggers 10 min before departure", () => {
    expect(busAlertDue(line, "there", 7 * 60 + 20, false, BUS_OFFSETS)).toEqual({ time: "07:30", offset: 10 });
  });

  it("triggers at departure time (0 min offset)", () => {
    expect(busAlertDue(line, "there", 7 * 60 + 30, false, BUS_OFFSETS)).toEqual({ time: "07:30", offset: 0 });
  });

  it("returns null outside the 2-minute tolerance window", () => {
    expect(busAlertDue(line, "there", 7 * 60 + 14, false, BUS_OFFSETS)).toBeNull();
    expect(busAlertDue(line, "there", 7 * 60 + 33, false, BUS_OFFSETS)).toBeNull();
  });

  it("skips Sundays for lines that do not run on Sunday", () => {
    expect(busAlertDue(line, "there", 7 * 60 + 30, true, BUS_OFFSETS)).toBeNull();
  });

  it("wraps offsets across midnight", () => {
    expect(busAlertDue(line, "there", 23 * 60 + 50, false, BUS_OFFSETS)).toEqual({ time: "00:05", offset: 15 });
    expect(busAlertDue(line, "there", 23 * 60 + 55, false, BUS_OFFSETS)).toEqual({ time: "00:05", offset: 10 });
  });

  it("checks return direction departures", () => {
    expect(busAlertDue(line, "back", 13 * 60 + 50, false, BUS_OFFSETS)).toEqual({ time: "14:00", offset: 10 });
  });
});
