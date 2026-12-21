/**
 * Donne un rôle à un compte existant, directement dans la base (aucune exposition web).
 * Usage : pnpm set-role vous@example.com admin
 * Rôles : user | pro | moderator | admin (admin = super administrateur)
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { ROLES, type Role } from "../shared/const";
import { users } from "../drizzle/schema";
import { getDb } from "../server/db";

async function main() {
  const [emailArg, roleArg] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();
  if (!email || !ROLES.includes(roleArg as Role)) {
    console.error(`Usage : pnpm set-role <email> <${ROLES.join("|")}>`);
    process.exit(1);
  }
  const db = await getDb();
  if (!db) { console.error("DATABASE_URL manquant ou base inaccessible."); process.exit(1); }
  const found = (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];
  if (!found) { console.error(`Aucun compte avec l'e-mail ${email}. Créez-le d'abord via /inscription.`); process.exit(1); }
  await db.update(users).set({ role: roleArg as Role }).where(eq(users.id, found.id));
  console.log(`✓ ${email} : ${found.role} → ${roleArg}`);
  process.exit(0);
}

main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
