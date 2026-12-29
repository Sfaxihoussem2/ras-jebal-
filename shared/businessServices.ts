import { z } from "zod";

export const SERVICE_KEYS = ["reservation", "delivery", "dine_in", "takeaway"] as const;
export type BusinessServiceKey = (typeof SERVICE_KEYS)[number];

export const businessTableSchema = z.object({
  id: z.string().trim().min(1).max(20),
  label: z.string().trim().min(1).max(40),
  seats: z.number().int().min(1).max(30),
  zone: z.string().trim().min(1).max(60),
});
export type BusinessTable = z.infer<typeof businessTableSchema>;

export const businessServiceConfigSchema = z.object({
  enabledServices: z.array(z.enum(SERVICE_KEYS)).max(4),
  tables: z.array(businessTableSchema).max(60),
  reservationSlots: z.array(z.string().regex(/^\d{2}:\d{2}$/)).max(24),
  pickupSlots: z.array(z.string().trim().min(1).max(40)).max(24),
});
export type BusinessServiceConfig = z.infer<typeof businessServiceConfigSchema>;

export const DEFAULT_RESERVATION_SLOTS = [
  "12:00", "12:30", "13:00", "13:30", "14:00",
  "19:00", "19:30", "20:00", "20:30", "21:00", "21:30",
];

export const DEFAULT_PICKUP_SLOTS = [
  "ASAP (20 min)", "12:30", "13:00", "13:30", "14:00",
  "19:00", "19:30", "20:00", "20:30", "21:00", "21:30",
];

export const DEFAULT_ZONES = [
  "Salle intérieure",
  "Terrasse",
  "Espace famille",
] as const;

export function defaultTables(count = 5): BusinessTable[] {
  const presets: { seats: number; zone: string }[] = [
    { seats: 2, zone: "Terrasse" },
    { seats: 4, zone: "Salle intérieure" },
    { seats: 4, zone: "Salle intérieure" },
    { seats: 6, zone: "Espace famille" },
    { seats: 2, zone: "Terrasse" },
  ];
  return Array.from({ length: count }, (_, i) => {
    const preset = presets[i % presets.length];
    return {
      id: `T${i + 1}`,
      label: `T${i + 1}`,
      seats: preset.seats,
      zone: preset.zone,
    };
  });
}

export function defaultServiceConfig(enabledServices: BusinessServiceKey[] = []): BusinessServiceConfig {
  return {
    enabledServices,
    tables: defaultTables(5),
    reservationSlots: [...DEFAULT_RESERVATION_SLOTS],
    pickupSlots: [...DEFAULT_PICKUP_SLOTS],
  };
}

/** Retourne des services neutres selon la catégorie (jamais selon le nom du commerce). */
export function categoryFallbackServices(category?: string | null): BusinessServiceKey[] {
  const c = (category ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/restauration|restaurant|cafe|patisserie|boulangerie|glacier|snack|fast/.test(c)) {
    return ["reservation", "delivery", "dine_in", "takeaway"];
  }
  return [];
}

/** Encode l'identifiant de table choisi dans les notes de réservation existantes (aucune migration SQL requise). */
export function formatTableNote(tableId: string, zone: string, occasion?: string, extra?: string): string {
  const parts = [`[TABLE:${tableId}]`, zone ? `Zone: ${zone}` : "", occasion ? `Occasion: ${occasion}` : "", extra?.trim() ?? ""].filter(Boolean);
  return parts.join(" · ");
}

/** Extrait l'identifiant de table depuis customerNotes d'une réservation. */
export function extractTableId(notes?: string | null): string | null {
  if (!notes) return null;
  const match = notes.match(/\[TABLE:([^\]]+)\]/);
  return match?.[1]?.trim() ?? null;
}

export function parseServiceConfig(raw: unknown, fallbackCategory?: string | null): BusinessServiceConfig {
  const parsed = businessServiceConfigSchema.safeParse(raw);
  if (parsed.success) {
    return {
      ...parsed.data,
      enabledServices: Array.from(new Set(parsed.data.enabledServices)),
    };
  }
  return defaultServiceConfig(categoryFallbackServices(fallbackCategory));
}
