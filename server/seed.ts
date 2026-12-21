import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { eq, sql } from "drizzle-orm";
import data from "./seed-data.json";
import { businesses, catalogues, categories, products, services } from "../drizzle/schema";

const db = drizzle(process.env.DATABASE_URL!);
const missing = "Non trouvé";
const safe = (value: unknown) => String(value ?? missing);
const slugify = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 210);
const uniqueSlug = (value: string, index: number) => `${slugify(value) || "commerce"}-${index + 1}`;

async function run() {
  for (let i = 0; i < data.businesses.length; i++) {
    const row = data.businesses[i] as Record<string, string>;
    await db.insert(businesses).values({
      externalId: safe(row.ID), slug: uniqueSlug(safe(row.Nom), i), name: safe(row.Nom), category: safe(row.Catégorie), subcategory: safe(row["Sous-catégorie"]), description: safe(row.Description), address: safe(row.Adresse), gps: safe(row.GPS), phone: safe(row["Téléphone"]), whatsapp: safe(row.WhatsApp), facebook: safe(row.Facebook), instagram: safe(row.Instagram), tiktok: safe(row.TikTok), website: safe(row["Site web"]), logoUrl: row.Logo && row.Logo !== missing ? row.Logo : null, hours: safe(row.Horaires), services: safe(row.Services), products: safe(row.Produits), prices: safe(row.Prix), cataloguesPromotions: safe(row["Catalogue / promotions"]), deliveryPayment: safe(row["Livraison / paiement"]), source: safe(row.Source), verification: safe(row.Vérification), verifiedAt: safe(row["Date de vérification"]),
    }).onDuplicateKeyUpdate({ set: { name: safe(row.Nom), category: safe(row.Catégorie), description: safe(row.Description), address: safe(row.Adresse), phone: safe(row["Téléphone"]), source: safe(row.Source), verification: safe(row.Vérification), verifiedAt: safe(row["Date de vérification"]), ...(row.Logo && row.Logo !== missing ? { logoUrl: row.Logo } : {}) } });
  }
  const counts = new Map<string, number>();
  for (const row of data.businesses as Record<string, string>[]) counts.set(row.Catégorie, (counts.get(row.Catégorie) ?? 0) + 1);
  let categoryIndex = 0;
  for (const [name, count] of counts) {
    await db.insert(categories).values({ slug: uniqueSlug(name, categoryIndex++), name, count }).onDuplicateKeyUpdate({ set: { count } });
  }
  for (let i = 0; i < data.products.length; i++) {
    const row = data.products[i] as Record<string, string>;
    await db.insert(products).values({ externalId: safe(row.ID), slug: uniqueSlug(safe(row["Nom du produit"]), i), name: safe(row["Nom du produit"]), storeName: safe(row.Magasin), category: safe(row.Catégorie), brand: safe(row.Marque), reference: safe(row.Référence), description: safe(row.Description), format: safe(row.Format), price: safe(row.Prix), oldPrice: safe(row["Ancien prix"]), promotion: safe(row.Promotion), image: safe(row.Image), availability: safe(row.Disponibilité), checkedAt: safe(row.Date), source: safe(row.Source) }).onDuplicateKeyUpdate({ set: { price: safe(row.Prix), availability: safe(row.Disponibilité), checkedAt: safe(row.Date), source: safe(row.Source) } });
  }
  for (const row of data.services as Record<string, string>[]) {
    await db.insert(services).values({ externalId: safe(row.ID), businessName: safe(row.Commerce), category: safe(row.Catégorie), name: safe(row.Prestation), price: safe(row.Tarif), duration: safe(row.Durée), bookingOrQueue: safe(row["Réservation / file"]), checkedAt: safe(row.Date), source: safe(row.Source) }).onDuplicateKeyUpdate({ set: { price: safe(row.Tarif), bookingOrQueue: safe(row["Réservation / file"]), checkedAt: safe(row.Date) } });
  }
  for (const row of data.catalogues as Record<string, string>[]) {
    await db.insert(catalogues).values({ externalId: safe(row.ID), businessName: safe(row.Commerce), category: safe(row.Catégorie), type: safe(row.Type), description: safe(row.Description), source: safe(row["Lien source"]), checkedAt: safe(row["Date de vérification"]), status: safe(row.Statut) }).onDuplicateKeyUpdate({ set: { description: safe(row.Description), source: safe(row["Lien source"]), checkedAt: safe(row["Date de vérification"]) } });
  }

  // Apply only verified, official logos when the normalized business name matches exactly.
  // Missing or ambiguous logos are intentionally left unchanged.
  const officialLogoMatches: Record<string, string> = {
    "acacia cafe restaurant": "/acacia-logo.jpg",
    "el mazraa ras jebel": "https://www.tunisiaexport.tn/sites/default/files/2024-11/Logo%20ElMazeraa%20fr%20-%20Bilel%20Rezgui_page-0001.jpg",
    "carrefour market ras jebel": "https://staging.carrefour.tn/carrefour-static/icons/carrefour_maskable_512.png",
  };
  const normalizeBusinessName = (value: string) =>
    value.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, " ").trim().replace(/\\s+/g, " ");
  const existingBusinesses = await db.select({ id: businesses.id, name: businesses.name }).from(businesses);
  let matchedOfficialLogos = 0;
  for (const business of existingBusinesses) {
    const logoUrl = officialLogoMatches[normalizeBusinessName(business.name)];
    if (!logoUrl) continue;
    await db.update(businesses).set({ logoUrl }).where(eq(businesses.id, business.id));
    matchedOfficialLogos++;
  }
  console.log(JSON.stringify({ ok: true, businesses: data.businesses.length, products: data.products.length, services: data.services.length, catalogues: data.catalogues.length, matchedOfficialLogos }));
  process.exit(0);
}
run().catch(error => { console.error(error); process.exit(1); });
