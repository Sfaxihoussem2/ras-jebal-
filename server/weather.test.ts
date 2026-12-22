import { expect, it } from "vitest";
import { parseWeather } from "./weather";

const hours = Array.from({ length: 48 }, (_, i) => `2026-12-${22 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`);
const land = { current: { time: "2026-12-22T23:15", temperature_2m: 11.3, apparent_temperature: 10, relative_humidity_2m: 77, weather_code: 3, wind_speed_10m: 3.8, is_day: 0 }, hourly: { time: hours, temperature_2m: hours.map((_, i) => i), precipitation_probability: hours.map(() => 20) }, daily: { time: ["2026-12-22"], temperature_2m_max: [16], temperature_2m_min: [9], sunrise: ["2026-12-22T07:31"], sunset: ["2026-12-22T17:07"] } };

it("lit les valeurs réelles, à partir de l'heure en cours", () => {
  const w = parseWeather(land, { current: { wave_height: 0.84, wave_period: 6.75, sea_surface_temperature: 18.3 } })!;
  expect(w).toMatchObject({ temperature: 11, conditionFr: "Couvert", isDay: false, sunrise: "07:31", sea: { wave: 0.8, temperature: 18 } });
  expect(w.hourly).toHaveLength(24); expect(w.hourly[0]).toMatchObject({ time: "23:00", temp: 23, rain: 20 });
});
it("ne remplace jamais une donnée manquante par une valeur inventée", () => {
  expect(parseWeather({}, null)).toBeNull();
  expect(parseWeather({ ...land, current: { ...land.current, temperature_2m: null } }, null)).toBeNull();
  expect(parseWeather(land, null)!.sea).toBeNull();
});
