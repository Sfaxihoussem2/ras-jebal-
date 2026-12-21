export type PrayerKey = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

export type PrayerTimings = Record<"Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha", string>;

export function getAfricaTunisDateParts(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Tunis",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour"),
    minute: value("minute"),
  };
}

export function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

export function getNextPrayer(now: Date, timings: PrayerTimings): {
  key: PrayerKey;
  time: string;
  target: Date;
  isNextDay: boolean;
} {
  const keys: PrayerKey[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  const localNow = getAfricaTunisDateParts(now);
  const localMinutes = localNow.hour * 60 + localNow.minute;
  for (const key of keys) {
    const value = timings[key];
    const [hours, minutes] = value.split(":").map(Number);
    const targetMinutes = hours * 60 + minutes;
    if (targetMinutes > localMinutes) {
      const target = new Date(Date.UTC(localNow.year, localNow.month - 1, localNow.day, hours - 1, minutes, 0));
      return { key, time: value, target, isNextDay: false };
    }
  }

  const [hours, minutes] = timings.Fajr.split(":").map(Number);
  const target = new Date(Date.UTC(localNow.year, localNow.month - 1, localNow.day + 1, hours - 1, minutes, 0));
  return { key: "Fajr", time: timings.Fajr, target, isNextDay: true };
}
