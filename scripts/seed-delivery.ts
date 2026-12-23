/**
 * Ajoute Happy Food et Château Vert à la livraison (sans toucher à ce qui existe déjà).
 *   npx tsx scripts/seed-delivery.ts            → fiches créées « à valider », invisibles du public
 *   npx tsx scripts/seed-delivery.ts --publish  → fiches en ligne tout de suite
 * Les prix viennent de cartes publiques : à confirmer avec chaque établissement avant la mise en ligne.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { eq, like } from "drizzle-orm";
import { businesses, deliveryItems, deliveryStores } from "../drizzle/schema";
import { getDb } from "../server/db";
import type { OptionGroup, WeekHours } from "../shared/delivery";
import { CHATEAU_VERT, COVERS, HAPPY_FOOD } from "./delivery-menus";

const photos = JSON.parse(readFileSync(new URL("./delivery-photos.json", import.meta.url), "utf8")) as Record<string, { file: string; by: string; licence: string; url: string }>;
const week = (open: string, close: string): WeekHours => Array.from({ length: 7 }, () => [open, close]);
const choices = (list: [string, number][]) => list.map(([name, price], i) => ({ id: `c${i + 1}`, name, price }));
const FILLED = ["Sandwichs tabouna", "Baguettes farcies", "Makloubs"];
const OPTIONS: OptionGroup[] = [
  { id: "sauces", name: "Sauces", min: 0, max: 3, sections: FILLED, choices: choices([["Harissa", 0], ["Mayonnaise", 0], ["Ketchup", 0], ["Sauce à l'ail", 0], ["Sauce algérienne", 0]]) },
  { id: "supplements", name: "Suppléments", min: 0, max: 5, sections: [...FILLED, "Pizzas"], choices: choices([["Fromage", 1.5], ["Œuf", 1], ["Thon", 2], ["Champignons", 1.5], ["Jambon", 1.5], ["Escalope", 3], ["Viande hachée", 3]]) },
];

const db = await getDb(); if (!db) throw new Error("Base de données indisponible");
const status = process.argv.includes("--publish") ? "approved" as const : "pending" as const;

async function addStore(store: Omit<typeof deliveryStores.$inferInsert, "status">, menu: typeof HAPPY_FOOD) {
  if ((await db!.select({ id: deliveryStores.id }).from(deliveryStores).where(eq(deliveryStores.slug, store.slug)).limit(1)).length) { console.log(`${store.name} : déjà présent, rien à faire`); return; }
  const rows = Object.entries(menu).flatMap(([section, items]) => items.map(([name, price, key, ingredients, popular]) => { const p = photos[key]; if (!p) throw new Error(`Photo manquante : ${key}`); return { section, name, price: price.toFixed(3), image: p.file, imageCredit: `${p.by} | ${p.licence} | ${p.url}`.slice(0, 400), ingredients: JSON.stringify(ingredients?.split(", ") ?? []), popular: popular ?? 0 }; }));
  await db!.transaction(async tx => { const [r] = await tx.insert(deliveryStores).values({ ...store, status }); await tx.insert(deliveryItems).values(rows.map((row, position) => ({ ...row, storeId: r.insertId, position }))); });
  console.log(`${store.name} : ${rows.length} articles (${status})`);
}

let happy = (await db.select().from(businesses).where(eq(businesses.slug, "happy-food")).limit(1))[0];
if (!happy) {
  const category = (await db.select({ category: businesses.category }).from(businesses).where(like(businesses.category, "Restauration et caf%")).limit(1))[0]?.category ?? "Restauration et cafés";
  await db.insert(businesses).values({ externalId: "happy-food", slug: "happy-food", name: "Happy Food", category, subcategory: "Fast-food, pizzeria", address: "Ras Jebel, Bizerte, Tunisie", phone: "Non trouvé", hours: "11:00–23:00 tous les jours ; à confirmer", source: "https://livrini.net/ras-jebel/happy-food" });
  happy = (await db.select().from(businesses).where(eq(businesses.slug, "happy-food")).limit(1))[0]; console.log("Happy Food ajouté à l'annuaire");
}
const chateau = (await db.select().from(businesses).where(like(businesses.slug, "chateau-vert%")).limit(1))[0];
await addStore({ slug: "happy-food", businessId: happy.id, name: "Happy Food", kind: "restaurant", tagline: "Pizzas, makloubs, tabouna et baguettes farcies", cover: photos[COVERS.happyFood].file, address: happy.address, prepMin: 25, prepMax: 40, hours: JSON.stringify(week("11:00", "23:00")), options: JSON.stringify(OPTIONS) }, HAPPY_FOOD);
await addStore({ slug: "chateau-vert", businessId: chateau?.id, name: "Château Vert", kind: "patisserie", tagline: "Gâteaux, éclairs, tiramisu et viennoiseries", cover: photos[COVERS.chateauVert].file, phone: chateau?.phone?.split(";")[0].trim() || null, address: "Route El Alia, Ras Jebel", prepMin: 10, prepMax: 20, hours: JSON.stringify(week("08:00", "20:00")), options: "[]" }, CHATEAU_VERT);
process.exit(0);
