type RestaurantMedia = { cover?: string; photos: string[] };

const mediaByName: Array<{ match: string; media: RestaurantMedia }> = [
  { match: "acacia", media: { photos: ["/restaurants/acacia/photo_1.jpg"] } },
  { match: "arrow sports", media: { cover: "/restaurants/arrow_sports_cafe/cover.jpg", photos: ["/restaurants/arrow_sports_cafe/photo_1.jpg", "/restaurants/arrow_sports_cafe/photo_2.jpg"] } },
  { match: "digrandi", media: { cover: "/restaurants/restaurant_pizzeria_digrandi_food/cover.jpg", photos: ["/restaurants/restaurant_pizzeria_digrandi_food/photo_1.jpg", "/restaurants/restaurant_pizzeria_digrandi_food/photo_2.jpg"] } },
  { match: "salon relax", media: { cover: "/restaurants/salon_relax/cover.jpg", photos: ["/restaurants/salon_relax/photo_1.jpg", "/restaurants/salon_relax/photo_2.jpg"] } },
  { match: "cafe de l escale", media: { cover: "/restaurants/cafe_de_l_escale/cover.jpg", photos: ["/restaurants/cafe_de_l_escale/photo_1.jpg"] } },
  { match: "cafe rayen", media: { cover: "/restaurants/cafe_rayen/cover.jpg", photos: ["/restaurants/cafe_rayen/photo_1.jpg", "/restaurants/cafe_rayen/photo_2.jpg"] } },
];

const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export function getRestaurantMedia(name?: string | null): RestaurantMedia | undefined {
  if (!name) return undefined;
  const normalizedName = normalize(name);
  return mediaByName.find(({ match }) => normalizedName.includes(normalize(match)))?.media;
}
