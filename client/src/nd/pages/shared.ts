import { getRestaurantMedia } from "@/lib/restaurantMedia";
import { categoryLabels, localizeCategory } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/verticals";
import { known, type OfferCardData, type ProCardData } from "../listing";

/* Données → cartes, partagé par les listes, la recherche et les pages d'univers. */
const dateTag = (l: Locale) => (l === "ar" ? "ar-TN" : l === "en" ? "en-GB" : "fr-FR");
/** « Beauté et soins personnels à Ras Jebel, gouvernorat de Bizerte » → « Beauté et soins personnels ». */
export const shortCategory = (name: string, locale: Locale) => (locale === "ar" || categoryLabels.get(name)?.[locale] ? localizeCategory(name, locale) : name.split(/\s+à\s+Ras Jebel/i)[0]);

export type Business = { id: number; slug: string; name: string; category: string; subcategory: string | null; address: string | null; hours: string | null; prices: string | null; cataloguesPromotions: string | null; logoUrl: string | null; whatsapp: string | null; phone: string | null; verification: string | null };
export function businessCard(b: Business, name: string, locale: Locale): ProCardData {
  const media = getRestaurantMedia(b.name);
  return {
    href: `/commerces/${b.slug}`, slug: b.slug, favType: "business", title: name, subtitle: known(b.subcategory) ?? shortCategory(b.category, locale),
    address: known(b.address), hours: known(b.hours), price: known(b.prices), offer: known(b.cataloguesPromotions) && /promo|remise|-\d+%|réduction|عرض|تخفيض/i.test(b.cataloguesPromotions ?? "") ? known(b.cataloguesPromotions) : null,
    image: media?.cover ?? media?.photos[0], logo: known(b.logoUrl), whatsapp: known(b.whatsapp) ?? known(b.phone),
    badge: b.verification?.toLowerCase().includes("confirm") ? tr(["Vérifié", "موثّق", "Verified"], locale) : undefined,
  };
}

export type Offer = { id: number; slug: string; title: string; description: string; image: string | null; category: string; merchantName: string; originalPrice: string | null; discountedPrice: string | null; discountPercentage: number | null; expiresAt: Date | string; detailsUrl: string | null };
export function untilLabel(expires: Date | string, locale: Locale) {
  const end = new Date(expires); const days = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  if (days <= 0) return { text: tr(["Se termine aujourd'hui", "ينتهي اليوم", "Ends today"], locale), urgent: true };
  if (days <= 3) return { text: tr([`Plus que ${days} jour(s)`, `يبقى ${days} أيام`, `${days} day(s) left`], locale), urgent: true };
  return { text: tr(["Jusqu'au", "يبقى إلى", "Until"], locale) + " " + new Intl.DateTimeFormat(dateTag(locale), { day: "2-digit", month: "2-digit" }).format(end), urgent: false };
}
export function offerCard(o: Offer, locale: Locale): OfferCardData {
  const until = untilLabel(o.expiresAt, locale);
  return { href: `/offres/${o.slug}`, slug: o.slug, title: o.title, price: known(o.discountedPrice), oldPrice: known(o.originalPrice), discount: o.discountPercentage, merchant: o.merchantName, note: o.description, until: until.text, urgent: until.urgent, image: o.image };
}

