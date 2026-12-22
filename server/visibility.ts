import { and, isNull, sql, type AnyColumn } from "drizzle-orm";
import { businesses, products } from "../drizzle/schema";

/** Contenu suspendu par l'administration, ou page mise en pause par son propriétaire : retiré des listes, des fiches, de la recherche et des commandes. */
export const visibleBusiness = () => and(isNull(businesses.hiddenAt), isNull(businesses.pausedAt));
/** Produits, offres et services sont liés au commerce par son nom : suspendre le commerce les cache aussi. */
export const visibleMerchant = (name: AnyColumn) => sql`not exists (select 1 from ${businesses} hidden_shop where hidden_shop.name = ${name} and (hidden_shop.hiddenAt is not null or hidden_shop.pausedAt is not null))`;
export const visibleProduct = () => sql`(${products.hiddenAt} is null and ${visibleMerchant(products.storeName)})`;
