import "dotenv/config";
import { eq, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { listings } from "../drizzle/schema";

async function run() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

  const db = drizzle(process.env.DATABASE_URL);
  const result = await db.update(listings)
    .set({ status: "approved", publishedAt: new Date() })
    .where(and(eq(listings.category, "immobilier"), eq(listings.status, "pending")));

  console.log(JSON.stringify({ ok: true, published: result.affectedRows ?? 0 }));
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
