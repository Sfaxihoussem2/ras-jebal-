import { afterEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import { channelStatus, contactKind, isEmail, isPhone, louageTopic, normalizeLine, toE164, topicLabel } from "./notify";
import type { TrpcContext } from "./_core/context";

const ctx = (role?: "user" | "admin"): TrpcContext => ({
  user: role ? ({ id: 3, openId: "u3", email: "u3@example.com", name: "U3", loginMethod: "manus", role, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() } as NonNullable<TrpcContext["user"]>) : null,
  req: { protocol: "https", headers: {} } as TrpcContext["req"],
  res: {} as TrpcContext["res"],
});

afterEach(() => vi.unstubAllEnvs());

describe("normalisation des contacts et des lignes", () => {
  it("classe e-mail, téléphone et application", () => {
    expect(contactKind("a@b.tn")).toBe("email");
    expect(contactKind("22 123 456")).toBe("phone");
    expect(contactKind("app:12")).toBe("app");
    expect(isEmail("pas-un-mail")).toBe(false);
    expect(isPhone("12")).toBe(false);
  });
  it("met les numéros tunisiens au format E.164", () => {
    expect(toE164("22 123 456")).toBe("+21622123456");
    expect(toE164("0021622123456")).toBe("+21622123456");
    expect(toE164("+33 6 12 34 56 78")).toBe("+33612345678");
  });
  it("fait correspondre les écritures d'une même ligne de louage", () => {
    expect(louageTopic("Ras Jebel → Bizerte")).toBe(louageTopic("  ras  jebel   bizerte "));
    expect(normalizeLine("Tunis – Bizerte")).toBe("tunis bizerte");
    expect(topicLabel("louage:ras jebel bizerte")).toContain("ras jebel bizerte");
  });
});

describe("canaux disponibles", () => {
  it("n'annonce e-mail et SMS que si tout est configuré, URL publique comprise", () => {
    vi.stubEnv("RESEND_API_KEY", ""); vi.stubEnv("TWILIO_ACCOUNT_SID", ""); vi.stubEnv("PUBLIC_BASE_URL", "");
    expect(channelStatus()).toMatchObject({ inApp: true, email: false, sms: false });
    vi.stubEnv("RESEND_API_KEY", "k"); vi.stubEnv("MAIL_FROM", "RJ <no-reply@example.com>");
    expect(channelStatus().email).toBe(false);
    vi.stubEnv("PUBLIC_BASE_URL", "https://rasjebel.example/");
    expect(channelStatus().email).toBe(true);
    expect(channelStatus().sms).toBe(false);
  });
});

describe("routeurs de notification", () => {
  it("exige un compte pour la boîte de réception, le push et les demandes pro", async () => {
    const c = appRouter.createCaller(ctx());
    await expect(c.account.inbox()).rejects.toThrow();
    await expect(c.account.markRead()).rejects.toThrow();
    await expect(c.account.registerPush({ endpoint: "https://push.example/abc", p256dh: "x".repeat(20), auth: "y".repeat(12) })).rejects.toThrow();
    await expect(c.pro.requests()).rejects.toThrow();
    await expect(c.pro.setRequestStatus({ id: 1, status: "closed" })).rejects.toThrow();
  });
  it("refuse les sujets d'alerte inconnus et les jetons mal formés", async () => {
    const c = appRouter.createCaller(ctx("user"));
    await expect(c.account.subscribeAlert({ topic: "n-importe-quoi" })).rejects.toThrow(/inconnu/);
    await expect(c.account.subscribeAlert({ topic: "louage:" })).rejects.toThrow();
    await expect(appRouter.createCaller(ctx()).account.confirmAlert({ token: "court" })).rejects.toThrow();
    await expect(appRouter.createCaller(ctx()).account.unsubscribe({ token: "Z".repeat(48) })).rejects.toThrow();
  });
  it("refuse un contact e-mail ou SMS quand le canal n'est pas activé (pas de fausse promesse)", async () => {
    vi.stubEnv("RESEND_API_KEY", ""); vi.stubEnv("TWILIO_ACCOUNT_SID", "");
    const anon = appRouter.createCaller(ctx());
    await expect(anon.account.subscribeAlert({ topic: "emploi" })).rejects.toThrow();
  });
});
