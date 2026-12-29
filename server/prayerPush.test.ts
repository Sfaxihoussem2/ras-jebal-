import { readFileSync } from "node:fs";
import { prayerDue, reminderDue } from "../client/src/lib/prayerPrefs";
import { describe, expect, it } from "vitest";
import {
  claimPrayerNotificationKey,
  isPrayerSendDue,
  prayerMessage,
  prayerNotificationKey,
  shouldRemoveExpiredSubscription,
} from "./prayerPush";

describe("prayer PWA assets", () => {
  it("uses compatible named web-push imports", () => {
    const source = readFileSync("server/prayerPush.ts", "utf8");
    expect(source).not.toContain('import webpush from "web-push"');
  });

  it("links the manifest and has service-worker assets", () => {
    const html = readFileSync("client/index.html", "utf8");
    const manifest = readFileSync("client/public/manifest.webmanifest", "utf8");
    const sw = readFileSync("client/public/sw.js", "utf8");

    expect(html).toContain('rel="manifest"');
    expect(manifest).toContain('"name": "RAS JEBEL DIGITAL"');
    expect(sw).toContain("addEventListener(\"push\"");
    expect(sw).toContain("notificationclick");
  });

  describe("prayer push scheduling", () => {
    it("creates one key per date, prayer, offset, and subscription", () => {
      expect(prayerNotificationKey("2026-12-12", "Maghrib", 10, "sub-1"))
        .toBe("2026-12-12:Maghrib:10:sub-1");
    });

    it("marks exact prayer time as due", () => {
      expect(isPrayerSendDue("17:10", 0, new Date("2026-12-12T17:10:30+01:00"), "Africa/Tunis")).toBe(true);
    });

    it("marks a 15-minute offset as due", () => {
      expect(isPrayerSendDue("18:40", 15, new Date("2026-12-12T18:25:30+01:00"), "Africa/Tunis")).toBe(true);
    });

    it("does not mark a wrong minute as due", () => {
      expect(isPrayerSendDue("18:40", 10, new Date("2026-12-12T18:31:00+01:00"), "Africa/Tunis")).toBe(false);
    });

    it("wraps negative offset across midnight", () => {
      expect(isPrayerSendDue("00:05", 15, new Date("2026-12-12T23:50:00+01:00"), "Africa/Tunis")).toBe(true);
    });

    it("announces the delay instead of the prayer when the reminder is early", () => {
      expect(prayerMessage("Asr", 10, "fr").body).toContain("10 minutes");
      expect(prayerMessage("Asr", 0, "fr").body).toContain("C'est l'heure");
      expect(prayerMessage("Asr", 0, "ar").title).toContain("العصر");
    });

    it("plays the adhan at prayer time, for chosen prayers only", () => {
      const timings = { Fajr: "05:57", Sunrise: "07:30", Dhuhr: "12:19", Asr: "14:51", Maghrib: "17:08", Isha: "18:36" };
      expect(prayerDue(timings, 17 * 60 + 7, ["Maghrib"])).toBeNull();
      expect(prayerDue(timings, 17 * 60 + 8, ["Maghrib"])).toBe("Maghrib");
      expect(prayerDue(timings, 17 * 60 + 10, ["Maghrib"])).toBe("Maghrib");
      expect(prayerDue(timings, 17 * 60 + 11, ["Maghrib"])).toBeNull();
      expect(prayerDue(timings, 17 * 60 + 8, ["Isha"])).toBeNull();
    });

    it("triggers local reminders with offset and wraps across midnight", () => {
      const timings = { Fajr: "00:05", Sunrise: "07:30", Dhuhr: "12:19", Asr: "14:51", Maghrib: "17:08", Isha: "18:36" };
      expect(reminderDue(timings, 17 * 60 - 2, ["Maghrib"], 10)).toBe("Maghrib");
      expect(reminderDue(timings, 17 * 60 - 3, ["Maghrib"], 10)).toBeNull();
      expect(reminderDue(timings, 23 * 60 + 50, ["Fajr"], 15)).toBe("Fajr");
    });

    it("claims a notification key only once", () => {
      expect(claimPrayerNotificationKey("unique-2026-12-12-Maghrib")).toBe(true);
      expect(claimPrayerNotificationKey("unique-2026-12-12-Maghrib")).toBe(false);
    });

    it("removes expired Web Push subscriptions", () => {
      expect(shouldRemoveExpiredSubscription(410)).toBe(true);
      expect(shouldRemoveExpiredSubscription(404)).toBe(true);
      expect(shouldRemoveExpiredSubscription(500)).toBe(false);
    });
  });
});
