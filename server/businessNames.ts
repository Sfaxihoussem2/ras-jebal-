import { asc, eq, inArray, like, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { businesses, businessNames } from "../drizzle/schema";
import proposals from "./business-name-proposals.json";
import { getDb } from "./db";

/**
 * Noms affichés en français, arabe et anglais. `businesses.name` n'est jamais modifié : produits,
 * services, catalogues, photos et logos y sont reliés par ce nom exact.
 */
export type Names = { fr: string; ar: string; en: string };
type Proposal = Names & { note?: string };
const PROPOSALS = proposals as Record<string, Proposal>;

/** Tant que la migration 0018 n'est pas appliquée, le site affiche simplement les noms d'origine. */
const isMissingTable = (error: any) => (error?.cause?.errno ?? error?.errno) === 1146;
async function readNames<T>(query: Promise<T[]>): Promise<T[]> {
  try { return await query; } catch (error) { if (isMissingTable(error)) return []; throw error; }
}

/** Nom d'origine → noms validés, pour tout l'affichage public. */
export async function publicNames(): Promise<Record<string, Names>> {
  const db = await getDb();
  if (!db) return {};
  const rows = await readNames(db.select({ name: businesses.name, fr: businessNames.fr, ar: businessNames.ar, en: businessNames.en }).from(businessNames).innerJoin(businesses, eq(businesses.id, businessNames.businessId)));
  return Object.fromEntries(rows.map(({ name, ...names }) => [name, names]));
}

/** Commerces dont un nom validé correspond à la recherche. */
export async function idsMatchingNames(pattern: string): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];
  return (await readNames(db.select({ id: businessNames.businessId }).from(businessNames).where(or(like(businessNames.fr, pattern), like(businessNames.ar, pattern), like(businessNames.en, pattern))))).map(r => r.id);
}

export async function listNames() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  const rows = await db.select({ id: businesses.id, externalId: businesses.externalId, slug: businesses.slug, original: businesses.name, category: businesses.category, subcategory: businesses.subcategory }).from(businesses).orderBy(asc(businesses.id));
  let saved: (typeof businessNames.$inferSelect)[];
  try { saved = await db.select().from(businessNames); }
  catch (error) { if (isMissingTable(error)) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Table manquante : lancez « npm run db:migrate », puis rechargez la page." }); throw error; }
  const byId = new Map(saved.map(s => [s.businessId, s]));
  return rows.map(({ externalId, ...row }) => {
    const current = byId.get(row.id); const proposal = PROPOSALS[externalId];
    const source = current ?? proposal;
    return { ...row, fr: source?.fr ?? row.original, ar: source?.ar ?? "", en: source?.en ?? "", note: proposal?.note ?? "", validated: Boolean(current) };
  });
}

export async function saveNames(items: ({ id: number } & Names)[]) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  await db.transaction(async tx => {
    const known = await tx.select({ id: businesses.id }).from(businesses).where(inArray(businesses.id, items.map(i => i.id)));
    if (known.length !== new Set(items.map(i => i.id)).size) throw new TRPCError({ code: "NOT_FOUND", message: "Commerce introuvable" });
    for (const { id, fr, ar, en } of items) await tx.insert(businessNames).values({ businessId: id, fr, ar, en }).onDuplicateKeyUpdate({ set: { fr, ar, en } });
  });
  return { saved: items.length };
}

/** Revient au nom d'origine sur le site. */
export async function resetNames(id: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de données indisponible" });
  await db.delete(businessNames).where(eq(businessNames.businessId, id));
  return { ok: true as const };
}
