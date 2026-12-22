import { isNotNull, or } from "drizzle-orm";
import { categories } from "../drizzle/schema";
import { getDb } from "./db";
import { DEFAULT_TOWNS, settingsSchema, townSchema, type SiteSettings, type Town } from "../shared/siteSettings";
import { getPracticalData, setPracticalData } from "./modules";

export async function getSettings(): Promise<SiteSettings> {
  const parsed = settingsSchema.safeParse(await getPracticalData("site_settings", {}));
  return parsed.success ? parsed.data : settingsSchema.parse({});
}
export const saveSettings = (value: SiteSettings, userId: number) => setPracticalData("site_settings", value, userId);
export async function getTowns(): Promise<Town[]> {
  const parsed = townSchema.array().min(1).safeParse(await getPracticalData("towns", DEFAULT_TOWNS));
  return parsed.success ? parsed.data : DEFAULT_TOWNS;
}
export const saveTowns = (value: Town[], userId: number) => setPracticalData("towns", value, userId);

/** Ce que tout visiteur peut lire. */
export async function publicSettings() {
  const db = await getDb();
  const [s, towns, labels] = await Promise.all([getSettings(), getTowns(), db ? db.select({ name: categories.name, fr: categories.labelFr, ar: categories.labelAr, en: categories.labelEn }).from(categories).where(or(isNotNull(categories.labelFr), isNotNull(categories.labelAr), isNotNull(categories.labelEn))) : []]);
  return { labels, contactEmail: s.contactEmail, contactPhone: s.contactPhone, contactWhatsapp: s.contactWhatsapp, closed: s.closed, towns: towns.filter(t => t.open).map(({ fr, ar, areas }) => ({ fr, ar, areas })) };
}
