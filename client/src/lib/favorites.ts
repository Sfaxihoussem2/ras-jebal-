export type FavoriteKind = "business" | "product";

export type FavoriteItem = {
  kind: FavoriteKind;
  id: number;
  slug: string;
  name: string;
  category?: string | null;
  image?: string | null;
  storeName?: string | null;
};

const STORAGE_KEY = "rj-favorites";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readFavorites(): FavoriteItem[] {
  if (!canUseStorage()) return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((item) => item && typeof item.id === "number" && typeof item.slug === "string") : [];
  } catch {
    return [];
  }
}

export function isFavorite(kind: FavoriteKind, id: number) {
  return readFavorites().some((item) => item.kind === kind && item.id === id);
}

export function toggleFavorite(item: FavoriteItem) {
  const current = readFavorites();
  const exists = current.some((saved) => saved.kind === item.kind && saved.id === item.id);
  const next = exists ? current.filter((saved) => !(saved.kind === item.kind && saved.id === item.id)) : [item, ...current];
  if (canUseStorage()) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  if (canUseStorage()) window.dispatchEvent(new CustomEvent("rj-favorites-change"));
  return { favorite: !exists, items: next };
}

export function removeFavorite(kind: FavoriteKind, id: number) {
  const next = readFavorites().filter((saved) => !(saved.kind === kind && saved.id === id));
  if (canUseStorage()) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  if (canUseStorage()) window.dispatchEvent(new CustomEvent("rj-favorites-change"));
  return next;
}
