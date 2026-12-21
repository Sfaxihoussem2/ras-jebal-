import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  claimPrayerNotificationKey,
  isPrayerSendDue,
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
