import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { alertSubscriptions, appointments, directoryEntries, emailCredentials, favorites, serviceRequests, users } from "../drizzle/schema";
import { hashPassword, verifyPassword } from "./_core/emailAuth";
import { getDb } from "./db";

/** Actions du compte sur lui-même : profil, mot de passe, export des données. */
async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  return db;
}

export async function updateProfile(userId: number, name: string) {
  const db = await database();
  await db.update(users).set({ name }).where(eq(users.id, userId));
  return { ok: true as const };
}

export async function changePassword(userId: number, current: string, next: string) {
  const db = await database();
  const credential = (await db.select().from(emailCredentials).where(eq(emailCredentials.userId, userId)).limit(1))[0];
  if (!credential) throw new TRPCError({ code: "BAD_REQUEST", message: "Ce compte n'utilise pas de mot de passe." });
  if (!(await verifyPassword(current, credential.passwordHash))) throw new TRPCError({ code: "BAD_REQUEST", message: "Mot de passe actuel incorrect." });
  await db.update(emailCredentials).set({ passwordHash: await hashPassword(next) }).where(eq(emailCredentials.userId, userId));
  return { ok: true as const };
}

/** Données personnelles du compte (RGPD / loi tunisienne 2004-63), sans secrets. */
export async function exportMyData(userId: number) {
  const db = await database();
  const [user, favs, alerts, requests, listings, rdv] = await Promise.all([
    db.select({ id: users.id, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt, lastSignedIn: users.lastSignedIn }).from(users).where(eq(users.id, userId)).limit(1),
    db.select().from(favorites).where(eq(favorites.userId, userId)),
    db.select({ topic: alertSubscriptions.topic, contact: alertSubscriptions.contact, createdAt: alertSubscriptions.createdAt }).from(alertSubscriptions).where(eq(alertSubscriptions.userId, userId)),
    db.select().from(serviceRequests).where(eq(serviceRequests.userId, userId)),
    db.select({ title: directoryEntries.title, vertical: directoryEntries.vertical, status: directoryEntries.status, createdAt: directoryEntries.createdAt }).from(directoryEntries).where(eq(directoryEntries.ownerId, userId)),
    db.select().from(appointments).where(eq(appointments.userId, userId)),
  ]);
  return { exportedAt: new Date().toISOString(), account: user[0] ?? null, favorites: favs, alerts, requests, listings, appointments: rdv };
}
