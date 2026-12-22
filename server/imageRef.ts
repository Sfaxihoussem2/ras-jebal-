import { z } from "zod";

/** Image envoyée sur le site (« /manus-storage/… ») ou lien https. */
export const imageRef = z.string().trim().max(1000).refine(v => /^\/manus-storage\/(?!.*\.\.)[\w./-]+$/.test(v) || (/^https?:\/\//i.test(v) && URL.canParse(v)), "Adresse d'image invalide");
