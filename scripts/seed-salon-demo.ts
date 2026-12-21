/**
 * Salon de démonstration (données fictives) pour essayer la file d'attente en local.
 *   npx tsx scripts/seed-salon-demo.ts email-du-gerant@exemple.tn
 * Le compte doit déjà exister. Refuse de s'exécuter en production.
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { directoryEntries, users } from "../drizzle/schema";
import { DEFAULT_SETTINGS, getBookingConfig, saveOwnerSetup } from "../server/booking";
import { getDb } from "../server/db";
import { addWalkIn, callNext, actOnTicket, salonQueue, saveBarber, saveSettings, saveSlide } from "../server/salonQueue";

async function run() {
  if (process.env.NODE_ENV === "production") throw new Error("Démonstration locale uniquement.");
  const email = process.argv[2];
  const db = await getDb();
  if (!db || !email) throw new Error("Usage : npx tsx scripts/seed-salon-demo.ts <email du gérant> (DATABASE_URL requis)");
  const owner = (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];
  if (!owner) throw new Error("Compte introuvable : inscrivez-vous d'abord sur le site.");
  const slug = `salon-demo-${Date.now().toString(36)}`;
  const entryId = (await db.insert(directoryEntries).values({ vertical: "barbers", slug, title: "Salon Démo Ras Jebel", address: "Avenue de la Plage", city: "Ras Jebel", ownerId: owner.id, status: "approved" }))[0].insertId;
  const user = { id: owner.id, role: owner.role };
  await saveOwnerSetup(owner.id, owner.role, entryId, { settings: DEFAULT_SETTINGS, services: [{ name: "Coupe", durationMin: 20, priceLabel: "10 TND", active: true }, { name: "Barbe", durationMin: 15, priceLabel: "5 TND", active: true }, { name: "Coupe + Barbe", durationMin: 30, priceLabel: "14 TND", active: true }], hours: [] });
  for (const name of ["Mehdi", "Aymen", "Sofiane"]) await saveBarber(user, entryId, { name, active: true });
  await saveSettings(user, entryId, { enabled: true, appointments: true, accent: "#004e89", theme: "light", welcome: "Bienvenue ! Revenez 5 minutes avant votre tour.", defaultDurationMin: 25, reviewUrl: "", dailyReport: false });
  const services = (await getBookingConfig(entryId)).services;
  const barbers = (await salonQueue(user, entryId)).barbers;
  const names = ["Nizar Ben Ali", "Karim Trabelsi", "Walid Gharbi", "Rami Jaziri", "Hatem Sassi", "Oussama Mejri"];
  for (const [i, name] of Array.from(names.entries())) await addWalkIn(user, entryId, { barberId: barbers[i % 3].id, people: [{ name, serviceId: services[i % 3].id, child: i === 4 }] });
  for (const barber of barbers.slice(0, 2)) await actOnTicket(user, entryId, (await callNext(user, entryId, barber.id)).id, "start");
  await saveSlide(user, entryId, { kind: "offer", title: "Forfait père et fils : 20 TND", body: "Valable toute la semaine", layout: "split", startDate: "", endDate: "", seconds: 10, active: true });
  await saveSlide(user, entryId, { kind: "ticker", title: "Le salon ferme à 19 h ce samedi", body: "", layout: "split", startDate: "", endDate: "", seconds: 10, active: true });
  console.log(`/beaute/${slug}/file\n/pro/salon`);
}
run().then(() => process.exit(0), error => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
