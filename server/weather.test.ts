import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

describe("quand Open-Meteo répond mal", () => {
  const timeout = () => Promise.reject(new DOMException("The operation was aborted due to timeout", "TimeoutError"));
  const reply = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  let landAnswers: (() => Promise<Response>)[]; let landCalls: number; let load: () => Promise<{ temperature: number } | null>;
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); vi.spyOn(console, "warn").mockImplementation(() => {}); vi.resetModules(); landCalls = 0; landAnswers = [];
    vi.stubGlobal("fetch", (url: string) => { if (url.includes("marine")) return timeout(); landCalls++; return (landAnswers.shift() ?? timeout)(); });
    load = (await import("./weather")).getRasJebelWeather;
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const later = (minutes: number) => vi.setSystemTime(Date.now() + minutes * 60_000);

  it("réessaie après un délai dépassé, et la mer ne bloque rien", async () => {
    landAnswers = [timeout, () => reply(land)];
    expect(await load()).toMatchObject({ temperature: 11, sea: null }); expect(landCalls).toBe(2);
  });
  it("ne réessaie pas un refus", async () => {
    landAnswers = [() => reply({}, 429)];
    expect(await load()).toBeNull(); expect(landCalls).toBe(1);
  });
  it("garde le dernier relevé pendant une panne, 3 heures au plus", async () => {
    landAnswers = [() => reply(land)]; await load();
    later(10); expect(await load()).toMatchObject({ temperature: 11 });
    later(60); expect(await load()).toMatchObject({ temperature: 11 });
    later(120); expect(await load()).toBeNull();
  });
  it("répond sans attendre la mise à jour, demandée une seule fois", async () => {
    landAnswers = [() => reply(land)]; await load(); later(10);
    let answer!: (r: Response) => void; landAnswers = [() => new Promise(r => { answer = r; })];
    expect(await Promise.all([load(), load()])).toMatchObject([{ temperature: 11 }, { temperature: 11 }]); expect(landCalls).toBe(2);
    answer(await reply({ ...land, current: { ...land.current, temperature_2m: 20 } }));
    await vi.waitFor(async () => expect(await load()).toMatchObject({ temperature: 20 }));
  });
});
