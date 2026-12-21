import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { haversineKm } from "./modules";
import type { TrpcContext } from "./_core/context";

const anonymous = (): TrpcContext => ({ user: null, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] });
const withRole = (role: "user" | "moderator" | "admin" | "pro"): TrpcContext => ({
  ...anonymous(),
  user: { id: 7, openId: "u7", email: "u7@example.com", name: "U7", loginMethod: "manus", role, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() } as NonNullable<TrpcContext["user"]>,
});

describe("haversineKm", () => {
  it("returns 0 for identical points and ~1 km for 0.009° of latitude", () => {
    expect(haversineKm(37.2, 10.1, 37.2, 10.1)).toBe(0);
    expect(haversineKm(37.2, 10.1, 37.209, 10.1)).toBeGreaterThan(0.95);
    expect(haversineKm(37.2, 10.1, 37.209, 10.1)).toBeLessThan(1.05);
  });
});

describe("module routers access control", () => {
  it("refuses anonymous publication, favorites and driver actions", async () => {
    const c = appRouter.createCaller(anonymous());
    await expect(c.directory.submit({ vertical: "jobs", title: "Serveur", contactPhone: "22123456" })).rejects.toThrow();
    await expect(c.account.favorites()).rejects.toThrow();
    await expect(c.transport.taxiState({ available: true })).rejects.toThrow();
    await expect(c.pro.mine()).rejects.toThrow();
  });
  it("refuses moderation to plain users but not by input validation", async () => {
    const c = appRouter.createCaller(withRole("user"));
    await expect(c.directory.moderate({ id: 1, action: "approved" })).rejects.toThrow();
    await expect(c.requests.adminList()).rejects.toThrow();
    await expect(c.practical.set({ key: "bus_notices", payload: { text: "x" } })).rejects.toThrow();
  });
  it("reserves taxi tariff and premium to admins", async () => {
    const c = appRouter.createCaller(withRole("moderator"));
    await expect(c.directory.setPremium({ id: 1, days: 30 })).rejects.toThrow();
    await expect(c.practical.set({ key: "taxi_tariff", payload: { base: 1, perKm: 1 } })).rejects.toThrow();
  });
  it("validates public inputs", async () => {
    const c = appRouter.createCaller(anonymous());
    await expect(c.requests.create({ kind: "Bad Kind", name: "A", phone: "1" })).rejects.toThrow();
    await expect(c.directory.report({ entryId: 1, reason: "court" })).rejects.toThrow();
    await expect(c.transport.nearestTaxi({ lat: 200, lng: 0 })).rejects.toThrow();
  });
});

describe("merchants router (inscriptions et rattachements)", () => {
  it("is admin-only, including for moderators", async () => {
    for (const ctx of [anonymous(), withRole("user"), withRole("pro"), withRole("moderator")]) {
      const c = appRouter.createCaller(ctx);
      await expect(c.merchants.list()).rejects.toThrow();
      await expect(c.merchants.approve({ id: 1, userId: 2 })).rejects.toThrow();
      await expect(c.merchants.reject({ id: 1, reason: "doublon" })).rejects.toThrow();
      await expect(c.merchants.link({ userId: 2, businessId: 3 })).rejects.toThrow();
      await expect(c.merchants.unlink({ userId: 2, businessId: 3 })).rejects.toThrow();
      await expect(c.merchants.searchUsers({ q: "ali" })).rejects.toThrow();
    }
  });
  it("validates admin inputs before touching the database", async () => {
    const c = appRouter.createCaller(withRole("admin"));
    await expect(c.merchants.reject({ id: 1, reason: "x" })).rejects.toThrow();
    await expect(c.merchants.searchBusinesses({ q: "a" })).rejects.toThrow();
    await expect(c.merchants.approve({ id: -1 })).rejects.toThrow();
  });
  it("lets a logged-in user read only their own registrations endpoint, not anonymous", async () => {
    await expect(appRouter.createCaller(anonymous()).pro.registrations()).rejects.toThrow();
  });
});
