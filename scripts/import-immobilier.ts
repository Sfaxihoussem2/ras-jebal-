import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { eq } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import { listings, users } from "../drizzle/schema";

type SourceProperty = {
  id: string;
  title: string;
  description?: string | null;
  property_type?: string | null;
  transaction_type?: "sale" | "rent" | null;
  price?: number | string | null;
  currency?: string | null;
  surface?: number | string | null;
  land_surface?: number | string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  address?: string | null;
  locality?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  photos?: string[];
  owner_name?: string | null;
  owner_phone?: string | null;
  agency_id?: string | null;
  source_type?: "individual" | "agency" | "unknown" | null;
};

type SourceAgency = { id: string; name: string };

const packageRoot = "data/immobilier-package/ras-jebel-immobilier/data/immobilier";
const propertyTypeMap: Record<string, "Appartement" | "Maison" | "Villa" | "Terrain" | "Studio" | "Local commercial" | "Bureau"> = {
  appartement: "Appartement",
  maison: "Maison",
  villa: "Villa",
  terrain: "Terrain",
  studio: "Studio",
  bureau: "Bureau",
  "local commercial": "Local commercial",
};

function nullableText(value: unknown) {
  const text = String(value ?? "").trim();
  return text || null;
}

function nullableNumber(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? String(number) : null;
}

async function readJson<T>(name: string) {
  const content = await readFile(`${packageRoot}/${name}`, "utf8");
  return JSON.parse(content) as T;
}

async function run() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

  const db = drizzle(process.env.DATABASE_URL);
  const [properties, agencies, existingUsers, existingListings] = await Promise.all([
    readJson<SourceProperty[]>("properties.json"),
    readJson<SourceAgency[]>("agencies.json"),
    db.select({ id: users.id, role: users.role }).from(users),
    db.select({ title: listings.title, contactPhone: listings.contactPhone }).from(listings),
  ]);

  let ownerId = Number(process.env.IMMOBILIER_IMPORT_OWNER_ID) ||
    existingUsers.find(user => user.role === "admin")?.id ||
    existingUsers[0]?.id;
  if (!ownerId) {
    await db.insert(users).values({
      openId: "system:immobilier-import",
      name: "Ras Jebel Digital — Immobilier",
      email: null,
      loginMethod: "import",
      role: "admin",
    }).onDuplicateKeyUpdate({ set: { name: "Ras Jebel Digital — Immobilier", role: "admin" } });
    const [systemUser] = await db.select({ id: users.id }).from(users).where(eq(users.openId, "system:immobilier-import")).limit(1);
    ownerId = systemUser?.id;
  }
  if (!ownerId) throw new Error("No user found. Set IMMOBILIER_IMPORT_OWNER_ID to an existing users.id");

  const agencyNames = new Map(agencies.map(agency => [agency.id, agency.name]));
  const existingKeys = new Set(existingListings.map(row => `${row.title}|${row.contactPhone ?? ""}`));
  let imported = 0;
  let skipped = 0;

  for (const property of properties) {
    const contactPhone = nullableText(property.owner_phone);
    const key = `${property.title}|${contactPhone ?? ""}`;
    if (existingKeys.has(key)) {
      skipped += 1;
      continue;
    }

    const rawType = String(property.property_type ?? "").trim().toLowerCase();
    const propertyType = propertyTypeMap[rawType] ?? "Maison";
    const images = Array.isArray(property.photos) ? property.photos.filter(Boolean).slice(0, 12) : [];
    const agencyName = property.agency_id ? agencyNames.get(property.agency_id) : null;

    await db.insert(listings).values({
      ownerId,
      title: property.title,
      description: nullableText(property.description),
      category: "immobilier",
      address: nullableText(property.address),
      price: property.price === null || property.price === undefined ? null : String(property.price),
      transactionType: property.transaction_type === "rent" ? "rent" : "sale",
      propertyType,
      currency: nullableText(property.currency) ?? "TND",
      city: nullableText(property.locality),
      neighborhood: nullableText(property.address),
      surfaceArea: nullableNumber(property.surface),
      landArea: nullableNumber(property.land_surface),
      bedrooms: property.bedrooms ?? null,
      bathrooms: property.bathrooms ?? null,
      sellerType: property.source_type === "agency" ? "agency" : "individual",
      contactName: nullableText(property.owner_name) ?? agencyName,
      contactPhone,
      contactWhatsapp: null,
      imageUrls: JSON.stringify(images),
      mainImageUrl: images[0] ?? null,
      latitude: nullableNumber(property.latitude),
      longitude: nullableNumber(property.longitude),
      featured: 0,
      status: "pending",
      publishedAt: null,
    });
    imported += 1;
  }

  console.log(JSON.stringify({ ok: true, imported, skipped, total: properties.length, status: "pending" }));
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
