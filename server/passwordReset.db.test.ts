/** Mot de passe oublié sur une vraie base (voir integration.db.test.ts pour TEST_DATABASE_URL). */
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) { process.env.DATABASE_URL = url; process.env.AUTH_SECRET ||= "secret-reserve-aux-tests-automatiques"; }

run("mot de passe oublié", () => {
  let p: typeof import("./passwordReset"); let a: typeof import("./_core/emailAuth"); let s: typeof import("../drizzle/schema");
  let db: NonNullable<Awaited<ReturnType<typeof import("./db").getDb>>>;
  let email = ""; let user = 0; let n = 0; let mails: string[] = [];
  const send = async (_to: string, subject: string) => { mails.push(subject); };
  const lastCode = () => mails.at(-1)!.slice(0, 6);
  const wrong = () => String((Number(lastCode()) + 1) % 1_000_000).padStart(6, "0");
  const patch = (set: Record<string, unknown>) => db.update(s.passwordResets).set(set).where(eq(s.passwordResets.userId, user));
  const stored = async () => (await db.select().from(s.emailCredentials).where(eq(s.emailCredentials.userId, user)))[0].passwordHash;
  const session = async () => { let token = ""; await a.startSession({ get: () => undefined } as any, { cookie: (_n: string, v: string) => { token = v; } } as any, user); return token; };

  beforeAll(async () => { p = await import("./passwordReset"); a = await import("./_core/emailAuth"); s = await import("../drizzle/schema"); db = (await (await import("./db")).getDb())!; });
  beforeEach(async () => {
    mails = []; email = `reset-${Date.now().toString(36)}-${n++}@example.test`;
    user = (await db.insert(s.users).values({ openId: email, name: "Essai", email }))[0].insertId;
    await db.insert(s.emailCredentials).values({ userId: user, email, passwordHash: await a.hashPassword("ancien-mot-de-passe") });
  });

  it("change le mot de passe, ferme les anciennes sessions, et le code ne sert qu'une fois", async () => {
    const old = await session();
    expect((await a.authenticateEmailSession(old))?.id).toBe(user);
    await p.requestReset(email, "fr", send);
    expect(mails).toHaveLength(1);
    expect(await p.confirmReset(email, lastCode(), "nouveau-mot-de-passe")).toEqual({ ok: true, userId: user });
    expect(await a.verifyPassword("nouveau-mot-de-passe", await stored())).toBe(true);
    expect(await a.authenticateEmailSession(old)).toBeNull();
    expect((await a.authenticateEmailSession(await session()))?.id).toBe(user);
    expect((await p.confirmReset(email, lastCode(), "encore-un-autre-mot")).ok).toBe(false);
  });

  it("n'envoie rien pour une adresse inconnue et répond comme pour un code faux", async () => {
    await p.requestReset("inconnu@example.test", "fr", send);
    expect(mails).toHaveLength(0);
    expect(await p.confirmReset("inconnu@example.test", "123456", "nouveau-mot-de-passe")).toEqual({ ok: false, error: "invalid_code" });
  });

  it("bloque après 5 essais, même envoyés ensemble et même avec le bon code", async () => {
    await p.requestReset(email, "ar", send);
    await Promise.all(Array.from({ length: 5 }, () => p.confirmReset(email, wrong(), "nouveau-mot-de-passe")));
    expect((await p.confirmReset(email, lastCode(), "nouveau-mot-de-passe")).ok).toBe(false);
    expect(await a.verifyPassword("ancien-mot-de-passe", await stored())).toBe(true);
  });

  it("refuse un code expiré", async () => {
    await p.requestReset(email, "en", send);
    await patch({ expiresAt: new Date(Date.now() - 1000) });
    expect((await p.confirmReset(email, lastCode(), "nouveau-mot-de-passe")).ok).toBe(false);
  });

  it("attend une minute entre deux codes, remplace l'ancien et s'arrête à 10 par jour", async () => {
    await p.requestReset(email, "fr", send); await p.requestReset(email, "fr", send);
    expect(mails).toHaveLength(1);
    const first = lastCode();
    await patch({ sentAt: new Date(Date.now() - p.RESEND_MS - 1000) });
    await p.requestReset(email, "fr", send);
    expect(mails).toHaveLength(2);
    if (first !== lastCode()) expect((await p.confirmReset(email, first, "nouveau-mot-de-passe")).ok).toBe(false);
    await patch({ sentAt: new Date(Date.now() - p.RESEND_MS - 1000), sentCount: p.MAX_CODES_PER_DAY });
    await p.requestReset(email, "fr", send);
    expect(mails).toHaveLength(2);
  });
});
