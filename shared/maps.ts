export interface MapLocationInput {
  lat?: number | null;
  lng?: number | null;
  query?: string | null;
}

/**
 * Parse a "lat, lng" coordinate string if valid.
 */
export function parseCoordinates(gps?: string | null): { lat: number; lng: number } | null {
  if (!gps) return null;
  const match = gps.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

/**
 * Builds a Google Maps Directions URL that opens Google Maps with the exact destination
 * and lets the user calculate the itinerary from their current GPS position.
 */
export function buildGoogleMapsDirectionsUrl({ lat, lng, query }: MapLocationInput): string {
  if (typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  const cleanQuery = (query ?? "").trim();
  const destination = cleanQuery
    ? cleanQuery.toLowerCase().includes("ras jebel")
      ? cleanQuery
      : `${cleanQuery}, Ras Jebel, Bizerte, Tunisia`
    : "Ras Jebel, Bizerte, Tunisia";
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/**
 * Builds a Google Maps Search/Place URL for inspecting a location pin.
 */
export function buildGoogleMapsPlaceUrl({ lat, lng, query }: MapLocationInput): string {
  if (typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
  const destination = (query ?? "Ras Jebel, Bizerte, Tunisia").trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
}
