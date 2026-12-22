import type { Express, Request, Response } from "express";
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { COOKIE_NAME, SESSION_TTL_MS } from "@shared/const";
import { users, emailCredentials } from "../../drizzle/schema";
import { getDb } from "../db";

const COOKIE_MAX_AGE = SESSION_TTL_MS;
export const PASSWORD_MIN_LENGTH = 10;

function authSecret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must contain at least 32 characters");
  return new TextEncoder().encode(value);
}

function cookieOptions(req: Request) {
  return { httpOnly: true, secure: req.secure || req.get("x-forwarded-proto") === "https", sameSite: "lax" as const, path: "/", maxAge: COOKIE_MAX_AGE };
}

function deriveKey(password: string, salt: Buffer, keyLength: number, options?: { N?: number; r?: number; p?: number }) {
  return new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options ?? {}, (error, derived) => {
      if (error) reject(error);
      else resolve(derived);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derived = await deriveKey(password, salt, 64);
  return `scrypt:16384:8:1:${salt.toString("hex")}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, n, r, p, saltHex, hashHex] = stored.split(":");
  if (scheme !== "scrypt" || n !== "16384" || r !== "8" || p !== "1" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await deriveKey(password, Buffer.from(saltHex, "hex"), expected.length, { N: Number(n), r: Number(r), p: Number(p) });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Empreinte du mot de passe, placée dans la session : changer le mot de passe ferme les sessions ouvertes. */
const passwordMark = (passwordHash: string) => createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);

async function readPasswordHash(userId: number) {
  const database = await getDb();
  return (await database?.select({ hash: emailCredentials.passwordHash }).from(emailCredentials).where(eq(emailCredentials.userId, userId)).limit(1))?.[0]?.hash ?? null;
}

async function issueSession(userId: number) {
  const hash = await readPasswordHash(userId);
  if (!hash) throw new Error("Account has no password");
  return new SignJWT({ purpose: "ras-jebel-email-session", pw: passwordMark(hash) })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(authSecret());
}

/** Ouvre la session du compte sur cet appareil. */
export async function startSession(req: Request, res: Response, userId: number) {
  res.cookie(COOKIE_NAME, await issueSession(userId), cookieOptions(req));
}

export async function authenticateEmailSession(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authSecret(), { algorithms: ["HS256"] });
    if (payload.purpose !== "ras-jebel-email-session" || !payload.sub || !/^\d+$/.test(payload.sub)) return null;
    const database = await getDb();
    if (!database) return null;
    const result = await database.select({ user: users, hash: emailCredentials.passwordHash }).from(users).innerJoin(emailCredentials, eq(emailCredentials.userId, users.id)).where(eq(users.id, Number(payload.sub))).limit(1);
    return result[0] && payload.pw === passwordMark(result[0].hash) ? result[0].user : null;
  } catch {
    return null;
  }
}

export function normalizeEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function registerEmailAuthRoutes(app: Express) {
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
      res.status(503).json({ error: "Server authentication secret is not configured." });
      return;
    }
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (name.length < 2 || name.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320 || password.length < PASSWORD_MIN_LENGTH || password.length > 128) {
      res.status(400).json({ error: "Enter a valid name and email. Password must contain at least 10 characters." });
      return;
    }
    const database = await getDb();
    if (!database) { res.status(503).json({ error: "Database is unavailable." }); return; }
    try {
      const existing = await database.select().from(emailCredentials).where(eq(emailCredentials.email, email)).limit(1);
      if (existing.length) { res.status(409).json({ error: "An account with this email already exists." }); return; }
      // Do not silently take over legacy OAuth accounts: their ownership must be verified separately.
      const legacy = await database.select().from(users).where(eq(users.email, email)).limit(1);
      if (legacy.length) { res.status(409).json({ error: "This email belongs to an existing account. Contact support to migrate it securely." }); return; }
      const openId = `email_${randomUUID()}`;
      const passwordHash = await hashPassword(password);
      const created = await database.transaction(async tx => {
        await tx.insert(users).values({ openId, name, email, loginMethod: "password", lastSignedIn: new Date() });
        const userRows = await tx.select().from(users).where(eq(users.openId, openId)).limit(1);
        const user = userRows[0];
        if (!user) throw new Error("Could not create user account");
        await tx.insert(emailCredentials).values({ userId: user.id, email, passwordHash });
        return user;
      });
      await startSession(req, res, created.id);
      res.status(201).json({ success: true, user: { id: created.id, name: created.name, email: created.email, role: created.role } });
    } catch (error) {
      console.error("[Auth] Registration failed", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "Could not create account. Please try again." });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
      res.status(503).json({ error: "Server authentication secret is not configured." });
      return;
    }
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || email.length > 320 || !password || password.length > 128) {
      res.status(400).json({ error: "Enter your email and password." });
      return;
    }
    const database = await getDb();
    if (!database) { res.status(503).json({ error: "Database is unavailable." }); return; }
    try {
      const rows = await database.select().from(emailCredentials).where(eq(emailCredentials.email, email)).limit(1);
      const credential = rows[0];
      if (!credential || !(await verifyPassword(password, credential.passwordHash))) {
        res.status(401).json({ error: "Email or password is incorrect." });
        return;
      }
      const userRows = await database.select().from(users).where(eq(users.id, credential.userId)).limit(1);
      const user = userRows[0];
      if (!user) { res.status(401).json({ error: "Email or password is incorrect." }); return; }
      await database.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, user.id));
      await startSession(req, res, user.id);
      res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
      console.error("[Auth] Login failed", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "Unable to sign in. Please try again." });
    }
  });

  app.post("/api/auth/logout", (_req: Request, res: Response) => {
    res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" });
    res.json({ success: true });
  });
}
