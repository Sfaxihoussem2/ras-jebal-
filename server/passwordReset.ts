import type { Express, Request, Response } from "express";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { emailCredentials, passwordResets, users } from "../drizzle/schema";
import { hashPassword, normalizeEmail, PASSWORD_MIN_LENGTH, startSession } from "./_core/emailAuth";
import { affected, getDb } from "./db";
import { channelStatus, fireAndForget, isEmail, sendEmail } from "./notify";

/** Mot de passe oublié (06.03) : un code à 6 chiffres envoyé par e-mail, puis un nouveau mot de passe. */
export const CODE_TTL_MS = 10 * 60_000;
export const RESEND_MS = 60_000;
export const MAX_ATTEMPTS = 5;
export const MAX_CODES_PER_DAY = 10;
const DAY_MS = 24 * 3_600_000;

type Lang = "fr" | "ar" | "en";
type Send = (to: string, subject: string, text: string) => Promise<unknown>;
export type ResetResult = { ok: true; userId: number } | { ok: false; error: "invalid_code" };

const codeHash = (userId: number, code: string) => createHmac("sha256", process.env.AUTH_SECRET ?? "").update(`password-reset:${userId}:${code}`).digest("hex");

const MESSAGES: Record<Lang, { code: (code: string) => [string, string]; changed: [string, string] }> = {
  fr: {
    code: code => [`${code} — votre code Ras Jebel Digital`, `Votre code pour changer de mot de passe : ${code}\n\nIl est valable 10 minutes. Ne le donnez à personne.\nSi vous n'avez rien demandé, ignorez ce message : votre mot de passe ne change pas.`],
    changed: ["Votre mot de passe a été modifié", "Le mot de passe de votre compte Ras Jebel Digital vient d'être modifié.\n\nSi ce n'est pas vous, demandez tout de suite un nouveau code depuis « Mot de passe oublié » et contactez-nous."],
  },
  ar: {
    code: code => [`${code} — رمزك في Ras Jebel Digital`, `رمز تغيير كلمة المرور: ${code}\n\nصالح لمدّة 10 دقائق. لا تعطه لأي شخص.\nإذا لم تطلب ذلك، تجاهل هذه الرسالة: كلمة مرورك لن تتغيّر.`],
    changed: ["تم تغيير كلمة المرور", "تم تغيير كلمة مرور حسابك في Ras Jebel Digital.\n\nإذا لم تكن أنت، اطلب رمزًا جديدًا فورًا من «نسيت كلمة المرور» واتصل بنا."],
  },
  en: {
    code: code => [`${code} — your Ras Jebel Digital code`, `Your code to change your password: ${code}\n\nIt is valid for 10 minutes. Do not share it with anyone.\nIf you did not ask for it, ignore this message: your password will not change.`],
    changed: ["Your password was changed", "The password of your Ras Jebel Digital account was just changed.\n\nIf this was not you, request a new code from \"Forgot password\" right away and contact us."],
  },
};

async function database() {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  return db;
}

/** Envoie un code si le compte existe. Ne dit jamais à l'appelant si c'est le cas. */
export async function requestReset(email: string, lang: Lang, send: Send = sendEmail) {
  const db = await database();
  const account = (await db.select({ userId: emailCredentials.userId }).from(emailCredentials).where(eq(emailCredentials.email, email)).limit(1))[0];
  if (!account) return;
  const now = Date.now();
  const last = (await db.select().from(passwordResets).where(eq(passwordResets.userId, account.userId)).limit(1))[0];
  if (last && now - last.sentAt.getTime() < RESEND_MS) return;
  const sameDay = last && now - last.windowStart.getTime() < DAY_MS;
  if (sameDay && last.sentCount >= MAX_CODES_PER_DAY) return;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const row = {
    codeHash: codeHash(account.userId, code), attempts: 0, sentAt: new Date(now), expiresAt: new Date(now + CODE_TTL_MS),
    windowStart: sameDay ? last.windowStart : new Date(now), sentCount: sameDay ? last.sentCount + 1 : 1,
  };
  await db.insert(passwordResets).values({ userId: account.userId, ...row }).onDuplicateKeyUpdate({ set: row });
  await send(email, ...MESSAGES[lang].code(code));
}

/** Vérifie le code (5 essais, une seule utilisation) et enregistre le nouveau mot de passe. */
export async function confirmReset(email: string, code: string, password: string): Promise<ResetResult> {
  const db = await database();
  const account = (await db.select({ userId: emailCredentials.userId }).from(emailCredentials).where(eq(emailCredentials.email, email)).limit(1))[0];
  // Même réponse pour un compte inconnu et un code faux.
  if (!account) return { ok: false, error: "invalid_code" };
  const { userId } = account;
  // L'essai est compté avant la comparaison : des envois simultanés ne donnent pas d'essais en plus.
  const counted = affected(await db.update(passwordResets).set({ attempts: sql`${passwordResets.attempts} + 1` })
    .where(and(eq(passwordResets.userId, userId), lt(passwordResets.attempts, MAX_ATTEMPTS), gt(passwordResets.expiresAt, new Date()))));
  if (!counted) return { ok: false, error: "invalid_code" };
  const row = (await db.select().from(passwordResets).where(eq(passwordResets.userId, userId)).limit(1))[0];
  const given = codeHash(userId, code);
  if (!row || row.codeHash.length !== given.length || !timingSafeEqual(Buffer.from(row.codeHash), Buffer.from(given))) return { ok: false, error: "invalid_code" };

  const passwordHash = await hashPassword(password);
  const changed = await db.transaction(async tx => {
    const used = affected(await tx.update(passwordResets).set({ codeHash: "", expiresAt: new Date() }).where(and(eq(passwordResets.userId, userId), eq(passwordResets.codeHash, given))));
    if (used) await tx.update(emailCredentials).set({ passwordHash }).where(eq(emailCredentials.userId, userId));
    return used > 0;
  });
  return changed ? { ok: true, userId } : { ok: false, error: "invalid_code" };
}

const language = (value: unknown): Lang => (value === "ar" || value === "en" ? value : "fr");

/** Sans fournisseur d'e-mails, le code s'affiche dans le terminal du serveur, en développement seulement. */
function mailer(): Send | null {
  if (channelStatus().email) return sendEmail;
  if (process.env.NODE_ENV === "development") return async (_to, subject) => console.info(`[Auth] E-mails non configurés, message non envoyé : ${subject}`);
  return null;
}

export function registerPasswordResetRoutes(app: Express) {
  app.post("/api/auth/forgot-password", (req: Request, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    if (!isEmail(email) || email.length > 320) { res.status(400).json({ error: "invalid_email" }); return; }
    const send = mailer();
    if (!send || !process.env.AUTH_SECRET) { res.status(503).json({ error: "email_unavailable" }); return; }
    // Réponse immédiate et identique, que le compte existe ou non.
    fireAndForget(requestReset(email, language(req.body?.locale), send), "password reset code");
    res.json({ success: true });
  });

  app.post("/api/auth/reset-password", async (req: Request, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!isEmail(email) || !/^\d{6}$/.test(code)) { res.status(400).json({ error: "invalid_code" }); return; }
    if (password.length < PASSWORD_MIN_LENGTH || password.length > 128) { res.status(400).json({ error: "invalid_password" }); return; }
    try {
      const result = await confirmReset(email, code, password);
      if (!result.ok) { res.status(400).json({ error: result.error }); return; }
      await (await database()).update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, result.userId));
      await startSession(req, res, result.userId);
      const send = mailer();
      if (send) fireAndForget(send(email, ...MESSAGES[language(req.body?.locale)].changed), "password changed notice");
      res.json({ success: true });
    } catch (error) {
      console.error("[Auth] Password reset failed", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "server_error" });
    }
  });
}
