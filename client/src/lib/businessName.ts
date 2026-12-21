import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";

/** Nom d'un commerce dans la langue choisie ; à défaut, son nom d'origine. */
export function useBusinessName(locale: Locale) {
  const names = trpc.catalog.names.useQuery(undefined, { staleTime: 5 * 60_000 });
  return (original: string | null | undefined) => (original ? names.data?.[original]?.[locale] || original : "");
}

export function BusinessName({ original, locale }: { original: string; locale: Locale }) {
  return useBusinessName(locale)(original);
}
