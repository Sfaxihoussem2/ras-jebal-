import { and, count, desc, eq, like, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { ROLE_LABELS, ROLES, type Role } from "@shared/const";
import { users } from "../drizzle/schema";
import { getDb } from "./db";
import { fireAndForget, notifyUser } from "./notify";

export type UserListInput = { q?: string; role?: Role; page: number; pageSize: number };

export async function listUsers(input: UserListInput) {
  const db = await getDb();
  if (!db) return { available: false as const, items: [] as never[], total: 0 };
  const filters = [
    input.role ? eq(users.role, input.role) : undefined,
    input.q ? or(like(users.name, `%${input.q}%`), like(users.email, `%${input.q}%`)) : undefined,
  ].filter(Boolean) as any[];
  const where = filters.length ? and(...filters) : undefined;
  const [items, total] = await Promise.all([
    db.select({ id: users.id, name: users.name, email: users.email, role: users.role, lastSignedIn: users.lastSignedIn, createdAt: users.createdAt })
      .from(users).where(where).orderBy(desc(users.lastSignedIn)).limit(input.pageSize).offset((input.page - 1) * input.pageSize),
    db.select({ n: count() }).from(users).where(where),
  ]);
  return { available: true as const, items, total: total[0]?.n ?? 0 };
}

/**
 * Change le rôle d'un compte. Garde-fous : on ne modifie pas son propre rôle et on ne retire jamais
 * le dernier super administrateur (la vérification et la modification sont atomiques).
 */
export async function setUserRole(actorId: number, targetId: number, role: Role) {
  if (!ROLES.includes(role)) throw new TRPCError({ code: "BAD_REQUEST", message: "Rôle inconnu" });
  if (actorId === targetId) throw new TRPCError({ code: "BAD_REQUEST", message: "Vous ne pouvez pas modifier votre propre rôle." });
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const result = await db.transaction(async tx => {
    const target = (await tx.select().from(users).where(eq(users.id, targetId)).limit(1).for("update"))[0];
    if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Compte introuvable" });
    if (target.role === role) return { changed: false as const, role };
    if (target.role === "admin") {
      const admins = (await tx.select({ n: count() }).from(users).where(eq(users.role, "admin")))[0]?.n ?? 0;
      if (admins <= 1) throw new TRPCError({ code: "CONFLICT", message: "Impossible de retirer le dernier super administrateur." });
    }
    await tx.update(users).set({ role }).where(eq(users.id, targetId));
    return { changed: true as const, role, previous: target.role };
  });
  if (result.changed) {
    fireAndForget(notifyUser(targetId, { title: "Votre rôle a changé", body: `Vous êtes maintenant : ${ROLE_LABELS[role]}.`, url: role === "user" ? "/compte" : role === "pro" ? "/pro" : "/admin", kind: "role" }), "role change");
  }
  return result;
}
