import type { Module } from "@shared/siteSettings";
import { moduleOf } from "@shared/siteSettings";
import { categoryLabels } from "./i18n";
import { trpc } from "./trpc";

/** Réglages publics choisis dans l'administration : contact, rubriques fermées, villes, noms des catégories. */
export function useSiteSettings() {
  const { data } = trpc.catalog.settings.useQuery(undefined, { staleTime: 5 * 60_000, retry: 1 });
  if (data) { categoryLabels.clear(); for (const c of data.labels) categoryLabels.set(c.name, { fr: c.fr, ar: c.ar, en: c.en }); }
  const closed = data?.closed ?? [];
  return { settings: data, isClosed: (path: string) => { const m = moduleOf(path.split("?")[0]); return !!m && closed.includes(m as Module); } };
}
