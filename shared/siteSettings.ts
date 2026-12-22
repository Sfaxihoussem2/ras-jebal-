import { z } from "zod";

/** Réglages de la plateforme (08.18). Chaque réglage a un effet réel sur le site. */
export const MODULES = ["shop", "offers", "events", "parties", "stays", "realestate", "jobs", "classifieds", "cars", "transport", "projects"] as const;
export type Module = (typeof MODULES)[number];
export const MODULE_PATHS: Record<Module, string[]> = {
  shop: ["/marketplace", "/produits", "/panier"], offers: ["/offres"], events: ["/evenements"], parties: ["/evenementiel"], stays: ["/hebergement"],
  realestate: ["/immobilier"], jobs: ["/emploi"], classifieds: ["/annonces"], cars: ["/location-voitures"], transport: ["/transport"], projects: ["/projets"],
};
export const moduleOf = (path: string) => MODULES.find(m => MODULE_PATHS[m].some(p => path === p || path.startsWith(`${p}/`)));

const contact = (max: number) => z.string().trim().max(max).default("");
export const settingsSchema = z.object({
  contactEmail: contact(320).refine(v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), "Adresse e-mail incorrecte"),
  contactPhone: contact(30), contactWhatsapp: contact(30),
  offerMaxDays: z.number().int().min(1).max(365).default(60),
  offerMaxDiscount: z.number().int().min(1).max(100).default(70),
  blockHealthOffers: z.boolean().default(true),
  closed: z.array(z.enum(MODULES)).max(MODULES.length).default([]),
});
export type SiteSettings = z.infer<typeof settingsSchema>;

export const townSchema = z.object({ fr: z.string().trim().min(2).max(120), ar: z.string().trim().max(120).default(""), open: z.boolean(), areas: z.array(z.string().trim().min(2).max(160)).max(80) });
export type Town = z.infer<typeof townSchema>;
export const DEFAULT_TOWNS: Town[] = [["Ras Jebel", "رأس الجبل", true], ["Rafraf", "رفراف", false], ["Sounine", "سونين", false], ["Metline", "متلين", false]].map(([fr, ar, open]) => ({ fr, ar, open, areas: [] }) as Town);

/** Prix écrit librement (« 12,500 TND ») → nombre. */
export const priceNumber = (v?: string | null) => { const m = (v ?? "").replace(/\s/g, "").replace(",", ".").match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
export const discountOf = (before?: string | null, after?: string | null) => { const a = priceNumber(before); const b = priceNumber(after); return a && b !== null && b < a ? Math.round((1 - b / a) * 100) : null; };
export const isHealth = (category: string) => /sant[ée]|m[ée]dic|pharma|clinique|dentist|laboratoire|صح[ةي]|طب/i.test(category);
