/**
 * Un compte fictif par rôle, pour tester en local. Jamais sur une base distante.
 *   npx tsx scripts/seed-test-accounts.ts            crée les comptes (ou renouvelle leurs mots de passe)
 *   npx tsx scripts/seed-test-accounts.ts --remove   supprime ces comptes et leurs salons de démonstration
 * Les mots de passe sont aléatoires et écrits dans tmp/comptes-test.md (ignoré par git).
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { and, eq, inArray, like } from "drizzle-orm";
import { ROLES, ROLE_LABELS } from "../shared/const";
import { bookingHours, bookingServices, bookingSettings, directoryEntries, emailCredentials, salonBarbers, salonMedia, salonSettings, salonSlides, salonTickets, users } from "../drizzle/schema";
import { hashPassword } from "../server/_core/emailAuth";
import { getDb } from "../server/db";

const FILE = "tmp/comptes-test.md";
const emailOf = (role: string) => `test-${role}@test.local`;

async function run() {
  const host = new URL(process.env.DATABASE_URL ?? "mysql://absent").hostname;
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("Comptes de test réservés à une base locale.");
  const db = await getDb();
  if (!db) throw new Error("Base inaccessible.");
  const emails = ROLES.map(emailOf);

  if (process.argv.includes("--remove")) {
    const ids = (await db.select({ id: users.id }).from(users).where(inArray(users.email, emails))).map(u => u.id);
    if (ids.length) {
      const salons = (await db.select({ id: directoryEntries.id }).from(directoryEntries).where(and(inArray(directoryEntries.ownerId, ids), like(directoryEntries.slug, "salon-demo-%")))).map(e => e.id);
      if (salons.length) {
        for (const table of [salonTickets, salonBarbers, salonSlides, salonMedia, salonSettings, bookingServices, bookingHours, bookingSettings]) await db.delete(table).where(inArray(table.entryId, salons));
        await db.delete(directoryEntries).where(inArray(directoryEntries.id, salons));
      }
      await db.delete(emailCredentials).where(inArray(emailCredentials.userId, ids));
      await db.delete(users).where(inArray(users.id, ids));
    }
    rmSync(FILE, { force: true });
    console.log(`${ids.length} compte(s) de test supprimé(s).`);
    return;
  }

  const lines = ["# Comptes de test (base locale uniquement)", "", "| Rôle | Email | Mot de passe |", "|---|---|---|"];
  for (const role of ROLES) {
    const email = emailOf(role);
    const password = `Test-${randomBytes(6).toString("hex")}`;
    const passwordHash = await hashPassword(password);
    await db.transaction(async tx => {
      const existing = (await tx.select().from(users).where(eq(users.email, email)).limit(1))[0];
      const userId = existing?.id ?? (await tx.insert(users).values({ openId: `test_${role}`, name: `Test ${ROLE_LABELS[role]}`, email, loginMethod: "password", role }))[0].insertId;
      if (existing) await tx.update(users).set({ role }).where(eq(users.id, userId));
      await tx.insert(emailCredentials).values({ userId, email, passwordHash }).onDuplicateKeyUpdate({ set: { passwordHash } });
    });
    lines.push(`| ${ROLE_LABELS[role]} | ${email} | ${password} |`);
  }
  mkdirSync("tmp", { recursive: true });
  writeFileSync(FILE, `${lines.join("\n")}\n`);
  console.log(`${ROLES.length} comptes prêts : voir ${FILE}`);
}
run().then(() => process.exit(0), error => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
