/* Livraison de repas : types et règles partagés entre le site et le serveur. */
export const STORE_KINDS = ["restaurant", "patisserie"] as const;
export type StoreKind = (typeof STORE_KINDS)[number];
export const PLACE_KINDS = ["home", "apartment", "work", "other"] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];
export const VEHICLES = ["scooter", "bike", "car"] as const;
export type Vehicle = (typeof VEHICLES)[number];
export const DELIVERY_STATUSES = ["placed", "assigned", "delivering", "delivered", "cancelled"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];
export const PART_STATUSES = ["new", "accepted", "ready", "collected", "rejected"] as const;
export type PartStatus = (typeof PART_STATUSES)[number];

export type OptionChoice = { id: string; name: string; price: number };
/** `sections` vide : le groupe s'applique à toute la carte. `min` > 0 : choix obligatoire. */
export type OptionGroup = { id: string; name: string; min: number; max: number; sections: string[]; choices: OptionChoice[] };
/** Du lundi au dimanche ; `null` : fermé. Une fermeture avant l'ouverture veut dire « après minuit ». */
export type WeekHours = ([open: string, close: string] | null)[];

export const DELIVERY_CENTER = { lat: 37.2148, lng: 10.1236 };
/** Tarifs et zone de livraison. Le client voit le montant avant de confirmer. */
export const DELIVERY_RULES = { baseFee: 2.5, freeKm: 1, perKm: 0.5, perExtraStore: 1, radiusKm: 8, maxStores: 4, maxActiveOrders: 3 };

type Point = { lat: number; lng: number };
export function distanceKm(a: Point, b: Point) {
  const rad = Math.PI / 180; const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const inZone = (p: Point) => distanceKm(p, DELIVERY_CENTER) <= DELIVERY_RULES.radiusKm;
/** Millimes : les prix tunisiens ont trois décimales. */
export const round3 = (n: number) => Math.round(n * 1000) / 1000;
export function deliveryFee(to: Point, stores: (Point | null)[]) {
  const far = Math.max(0, ...stores.map(s => distanceKm(to, s ?? DELIVERY_CENTER)));
  return round3(DELIVERY_RULES.baseFee + Math.ceil(Math.max(0, far - DELIVERY_RULES.freeKm)) * DELIVERY_RULES.perKm + Math.max(0, stores.length - 1) * DELIVERY_RULES.perExtraStore);
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** `weekday` : 0 = lundi. */
export function isOpenAt(hours: WeekHours, weekday: number, now: string) {
  const at = minutes(now); const today = hours[weekday]; const before = hours[(weekday + 6) % 7];
  if (today) { const [o, c] = today.map(minutes); if (c > o ? at >= o && at < c : at >= o) return true; }
  if (before) { const [o, c] = before.map(minutes); if (c <= o && at < c) return true; }
  return false;
}
export const groupsFor = (groups: OptionGroup[], section: string) => groups.filter(g => !g.sections.length || g.sections.includes(section));

/** Vérifie les suppléments choisis et renvoie leur détail, ou lève une erreur lisible. */
export function resolveChoices(groups: OptionGroup[], section: string, chosen: string[]) {
  const picked: OptionChoice[] = []; const known = new Set<string>();
  for (const g of groupsFor(groups, section)) {
    const mine = g.choices.filter(c => chosen.includes(`${g.id}:${c.id}`)); mine.forEach(c => known.add(`${g.id}:${c.id}`));
    if (mine.length < g.min) throw new Error(`Choisissez « ${g.name} ».`);
    if (mine.length > g.max) throw new Error(`« ${g.name} » : ${g.max} choix au maximum.`);
    picked.push(...mine);
  }
  if (chosen.some(c => !known.has(c))) throw new Error("Un supplément n'est plus proposé. Rouvrez le plat pour le modifier.");
  return picked;
}
