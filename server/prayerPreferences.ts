export type PrayerPreferenceKey = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

export type PrayerPreferences = {
  enabled: boolean;
  prayers: PrayerPreferenceKey[];
  offsetMinutes: number;
  soundEnabled: boolean;
  locale: "ar" | "fr" | "en";
};

export function validatePrayerPreferences(input: PrayerPreferences): PrayerPreferences {
  const allowedPrayers = new Set<PrayerPreferenceKey>(["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]);
  if (input.prayers.some((prayer) => !allowedPrayers.has(prayer))) {
    throw new Error("Unknown prayer preference.");
  }
  if (![0, 5, 10, 15].includes(input.offsetMinutes)) {
    throw new Error("Invalid prayer notification offset.");
  }
  if (!["ar", "fr", "en"].includes(input.locale)) {
    throw new Error("Invalid locale.");
  }
  return input;
}
