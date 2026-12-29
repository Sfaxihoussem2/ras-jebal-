import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq, gt, isNull, lt, ne, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { businessInvites, businessOwners, businesses, notificationPrefs, offers, serviceRequests, users } from "../drizzle/schema";
import { affected, getDb } from "./db";
import { baseUrl, fireAndForget, notifyUser, notifyUsers, sendEmail } from "./notify";

/* Compte et équipe du professionnel (07.10). */
const INVITE_DAYS = 7; const MAX_MEMBERS = 10;
const fail = (code: "NOT_FOUND" | "FORBIDDEN" | "CONFLICT" | "BAD_REQUEST", message: string) => new TRPCError({ code, message });
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
type User = { id: number; role: string; email?: string | null };
async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  return db;
}
/** « owner » : propriétaire ; « editor » : modifie la page, les produits et les offres, sans toucher à l'équipe. */
export async function access(user: User, businessId: number, need: "member" | "owner") {
  const db = await database();
  const link = (await db.select({ role: businessOwners.role }).from(businessOwners).where(and(eq(businessOwners.userId, user.id), eq(businessOwners.businessId, businessId))).limit(1))[0];
  const role = user.role === "admin" ? "owner" : link?.role;
  if (!role) throw fail("FORBIDDEN", "Cette fiche n'est pas rattachée à votre compte.");
  if (need === "owner" && role !== "owner") throw fail("FORBIDDEN", "Seul le propriétaire de la page peut faire cela.");
  return { db, role };
}

export async function teamOf(user: User, businessId: number) {
  const { db, role } = await access(user, businessId, "member");
  const [members, invites, business] = await Promise.all([
    db.select({ userId: users.id, name: users.name, email: users.email, role: businessOwners.role }).from(businessOwners).innerJoin(users, eq(users.id, businessOwners.userId)).where(eq(businessOwners.businessId, businessId)).orderBy(asc(businessOwners.id)),
    role === "owner" ? db.select({ id: businessInvites.id, email: businessInvites.email, expiresAt: businessInvites.expiresAt }).from(businessInvites).where(and(eq(businessInvites.businessId, businessId), gt(businessInvites.expiresAt, new Date()))) : [],
    db.select({ pausedAt: businesses.pausedAt, hiddenAt: businesses.hiddenAt }).from(businesses).where(eq(businesses.id, businessId)).limit(1),
  ]);
  return { mine: role as "owner" | "editor", members, invites, paused: Boolean(business[0]?.pausedAt), suspended: Boolean(business[0]?.hiddenAt) };
}

/** Le lien n'est renvoyé qu'ici : la base ne garde que son empreinte. */
export async function inviteMember(user: User, businessId: number, email: string) {
  const { db } = await access(user, businessId, "owner");
  const { members, invites } = await teamOf(user, businessId);
  if (members.some(m => m.email?.toLowerCase() === email)) throw fail("CONFLICT", "Cette personne est déjà dans l'équipe.");
  if (members.length + invites.filter(i => i.email !== email).length >= MAX_MEMBERS) throw fail("BAD_REQUEST", `L'équipe est limitée à ${MAX_MEMBERS} personnes.`);
  const business = (await db.select({ name: businesses.name }).from(businesses).where(eq(businesses.id, businessId)).limit(1))[0];
  const token = randomBytes(24).toString("hex");
  await db.transaction(async tx => {
    await tx.delete(businessInvites).where(and(eq(businessInvites.businessId, businessId), eq(businessInvites.email, email)));
    await tx.insert(businessInvites).values({ businessId, email, tokenHash: hash(token), invitedBy: user.id, expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000) });
  });
  const path = `/pro/invitation/${token}`;
  const emailed = await sendEmail(email, `Invitation : gérer « ${business?.name} » sur Ras Jebel Digital`, `Vous êtes invité à gérer la page « ${business?.name} ».\n\nOuvrez ce lien pour accepter (valable ${INVITE_DAYS} jours) :\n${baseUrl()}${path}\n\nSi vous ne connaissez pas ce commerce, ignorez ce message.`).catch(() => false);
  return { path, emailed };
}
export async function cancelInvite(user: User, businessId: number, id: number) {
  const { db } = await access(user, businessId, "owner");
  await db.delete(businessInvites).where(and(eq(businessInvites.id, id), eq(businessInvites.businessId, businessId)));
  return { ok: true as const };
}
export async function readInvite(token: string) {
  const db = await database();
  return (await db.select({ business: businesses.name, email: businessInvites.email }).from(businessInvites).innerJoin(businesses, eq(businesses.id, businessInvites.businessId)).where(and(eq(businessInvites.tokenHash, hash(token)), gt(businessInvites.expiresAt, new Date()))).limit(1))[0] ?? null;
}
export async function acceptInvite(user: User, token: string) {
  const db = await database();
  const done = await db.transaction(async tx => {
    const invite = (await tx.select().from(businessInvites).where(and(eq(businessInvites.tokenHash, hash(token)), gt(businessInvites.expiresAt, new Date()))).limit(1).for("update"))[0];
    if (!invite) throw fail("NOT_FOUND", "Cette invitation a expiré ou a déjà servi.");
    // Le lien ne marche que pour l'adresse invitée : le transférer ne donne pas l'accès.
    if (invite.email !== user.email?.toLowerCase()) throw fail("FORBIDDEN", "Cette invitation est destinée à une autre adresse e-mail.");
    await tx.insert(businessOwners).values({ userId: user.id, businessId: invite.businessId, role: "editor" }).onDuplicateKeyUpdate({ set: { userId: user.id } });
    await tx.delete(businessInvites).where(eq(businessInvites.id, invite.id));
    await tx.update(users).set({ role: "pro" }).where(and(eq(users.id, user.id), eq(users.role, "user")));
    return invite;
  });
  fireAndForget(notifyUser(done.invitedBy, { title: "Invitation acceptée", body: `${user.email} fait maintenant partie de votre équipe.`, url: "/pro/equipe", kind: "team" }), "team: accepted");
  return { ok: true as const };
}
export async function removeMember(user: User, businessId: number, userId: number) {
  const { db } = await access(user, businessId, "owner");
  const [result] = await db.delete(businessOwners).where(and(eq(businessOwners.businessId, businessId), eq(businessOwners.userId, userId), ne(businessOwners.role, "owner")));
  if (!result.affectedRows) throw fail("BAD_REQUEST", "Un propriétaire ne peut pas être retiré ici : contactez l'administration.");
  return { ok: true as const };
}
export async function pausePage(user: User, businessId: number, paused: boolean) {
  const { db } = await access(user, businessId, "owner");
  await db.update(businesses).set({ pausedAt: paused ? new Date() : null }).where(eq(businesses.id, businessId));
  return { ok: true as const };
}

/* ------------------------------ Préférences d'e-mails ------------------------------ */
export async function getPrefs(userId: number) {
  const row = (await (await database()).select().from(notificationPrefs).where(eq(notificationPrefs.userId, userId)).limit(1))[0];
  return { requests: row?.requests !== 0, moderation: row?.moderation !== 0, offerEnding: row?.offerEnding !== 0 };
}
export async function setPrefs(userId: number, p: { requests: boolean; moderation: boolean; offerEnding: boolean }) {
  const values = { requests: Number(p.requests), moderation: Number(p.moderation), offerEnding: Number(p.offerEnding) };
  await (await database()).insert(notificationPrefs).values({ userId, ...values }).onDuplicateKeyUpdate({ set: values });
  return { ok: true as const };
}

export async function requestDeletion(user: User & { name?: string | null }) {
  const db = await database();
  const open = (await db.select({ reference: serviceRequests.reference }).from(serviceRequests).where(and(eq(serviceRequests.userId, user.id), eq(serviceRequests.kind, "account_deletion"), ne(serviceRequests.status, "closed"))).limit(1))[0];
  if (open) return { reference: open.reference };
  const reference = `SUP-${randomBytes(4).toString("hex").toUpperCase()}`;
  await db.insert(serviceRequests).values({ reference, kind: "account_deletion", userId: user.id, name: (user.name || user.email || `#${user.id}`).slice(0, 160), phone: "—", email: user.email ?? null, message: "Demande de suppression du compte et de ses données (sous 30 jours)." });
  const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
  fireAndForget(notifyUsers(admins.map(a => a.id), { title: "Demande de suppression de compte", body: `${user.email ?? user.name} (${reference})`, url: "/admin/demandes", kind: "account" }), "admin: deletion request");
  return { reference };
}

/** Prévient l'équipe d'un commerce 48 h avant la fin d'une offre, une seule fois. */
export async function remindEndingOffers() {
  const db = await getDb();
  if (!db) return 0;
  const now = new Date(); const soon = new Date(now.getTime() + 48 * 3_600_000);
  // Une offre publiée pour moins de deux jours ne reçoit pas de rappel.
  const rows = await db.select().from(offers).where(and(eq(offers.status, "approved"), isNull(offers.remindedAt), gt(offers.expiresAt, now), lt(offers.expiresAt, soon), sql`timestampdiff(hour, ${offers.startsAt}, ${offers.expiresAt}) > 48`)).limit(50);
  let sent = 0;
  for (const offer of rows) {
    if (!affected(await db.update(offers).set({ remindedAt: now }).where(and(eq(offers.id, offer.id), isNull(offers.remindedAt))))) continue;
    const team = await db.select({ userId: businessOwners.userId }).from(businessOwners).innerJoin(businesses, eq(businesses.id, businessOwners.businessId)).where(eq(businesses.name, offer.merchantName));
    if (!team.length) continue;
    await notifyUsers(team.map(o => o.userId), { title: "Votre offre se termine bientôt", body: `« ${offer.title} » se termine dans moins de 48 heures.`, url: "/pro/offres", kind: "offer_ending" }, { email: true });
    sent += 1;
  }
  return sent;
}
