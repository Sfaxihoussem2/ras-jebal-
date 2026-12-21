import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { eq } from "drizzle-orm";
import { businesses } from "../drizzle/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required to synchronize business logos.");
}

const db = drizzle(process.env.DATABASE_URL);

// URLs are included only for brands whose logo asset was verified.
// The normalized business name must match exactly; no fuzzy matching is used.
const officialLogoMatches: Record<string, string> = {
  "acacia cafe restaurant": "/acacia-logo.jpg",
  "el mazraa ras jebel": "https://www.tunisiaexport.tn/sites/default/files/2024-11/Logo%20ElMazeraa%20fr%20-%20Bilel%20Rezgui_page-0001.jpg",
  "carrefour market ras jebel": "https://staging.carrefour.tn/carrefour-static/icons/carrefour_maskable_512.png",
};

function normalizeBusinessName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\\s+/g, " ");
}

async function run() {
  const rows = await db
    .select({ id: businesses.id, name: businesses.name, logoUrl: businesses.logoUrl })
    .from(businesses);

  let updated = 0;
  let alreadyHasLogo = 0;

  for (const business of rows) {
    const logoUrl = officialLogoMatches[normalizeBusinessName(business.name)];
    if (!logoUrl) continue;
    if (business.logoUrl) {
      alreadyHasLogo++;
      continue;
    }

    await db.update(businesses)
      .set({ logoUrl })
      .where(eq(businesses.id, business.id));
    updated++;
    console.log(`Logo added: ${business.name}`);
  }

  console.log(JSON.stringify({
    ok: true,
    checkedBusinesses: rows.length,
    updated,
    alreadyHasLogo,
    unmatchedOrUnverified: Object.keys(officialLogoMatches).length - updated - alreadyHasLogo,
  }, null, 2));
  process.exit(0);
}

run().catch((error) => {
  console.error("Business logo synchronization failed:", error);
  process.exit(1);
});
