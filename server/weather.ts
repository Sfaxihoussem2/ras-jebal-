/** Météo réelle de Ras Jebel (Open-Meteo). En cas de panne on renvoie null : jamais de valeur inventée. */
export type WeatherIcon = "sun" | "cloud-sun" | "cloud" | "rain" | "storm";
export type WeatherData = {
  cityFr: string; cityAr: string; cityEn: string; temperature: number; feelsLike: number; minTemp: number; maxTemp: number; windSpeed: number; windGusts: number; windDirection: number; humidity: number; pressure: number; uvMax: number; isDay: boolean;
  weatherCode: number; conditionFr: string; conditionAr: string; conditionEn: string; icon: WeatherIcon; sunrise: string; sunset: string;
  hourly: { time: string; temp: number; code: number; rain: number }[]; forecast: { date: string; minTemp: number; maxTemp: number; code: number; rain: number }[];
  sea: { wave: number; period: number; temperature: number } | null; sourceUrl: string; updatedAt: string;
};
const PLACE = "timezone=Africa%2FTunis";
const LAND = `https://api.open-meteo.com/v1/forecast?latitude=37.215&longitude=10.12&${PLACE}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,is_day&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max&forecast_days=7`;
const SEA = `https://marine-api.open-meteo.com/v1/marine?latitude=37.25&longitude=10.15&${PLACE}&current=wave_height,wave_period,sea_surface_temperature`;

export function describeWeather(code: number): { icon: WeatherIcon; fr: string; ar: string; en: string } {
  if (code === 0) return { icon: "sun", fr: "Ciel dégagé", ar: "سماء صافية", en: "Clear sky" };
  if (code <= 2) return { icon: "cloud-sun", fr: "Partiellement nuageux", ar: "غائم جزئياً", en: "Partly cloudy" };
  if (code === 3) return { icon: "cloud", fr: "Couvert", ar: "غائم", en: "Overcast" };
  if (code <= 48) return { icon: "cloud", fr: "Brume ou brouillard", ar: "ضباب", en: "Mist or fog" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { icon: "rain", fr: "Neige", ar: "ثلوج", en: "Snow" };
  if (code < 95) return { icon: "rain", fr: "Pluie", ar: "أمطار", en: "Rain" };
  return { icon: "storm", fr: "Orages", ar: "عواصف رعدية", en: "Thunderstorms" };
}

/** `null` si une valeur essentielle manque. */
export function parseWeather(json: any, sea: any, now = new Date()): WeatherData | null {
  const c = json?.current; const d = json?.daily; const h = json?.hourly;
  const ok = (...v: unknown[]) => v.every(x => typeof x === "number" && Number.isFinite(x));
  if (!ok(c?.temperature_2m, c?.weather_code, c?.wind_speed_10m, c?.relative_humidity_2m, d?.temperature_2m_max?.[0], d?.temperature_2m_min?.[0]) || typeof c.time !== "string") return null;
  const r = (v: unknown) => Math.round(Number(v ?? 0)); const text = describeWeather(c.weather_code);
  const from = `${c.time.slice(0, 13)}:00`; const start = Math.max(0, (h?.time ?? []).indexOf(from));
  const wave = sea?.current; const s = json;
  return {
    cityFr: "Ras Jebel", cityAr: "رأس الجبل", cityEn: "Ras Jebel", temperature: r(c.temperature_2m), feelsLike: r(c.apparent_temperature ?? c.temperature_2m), minTemp: r(d.temperature_2m_min[0]), maxTemp: r(d.temperature_2m_max[0]),
    windSpeed: r(c.wind_speed_10m), windGusts: r(c.wind_gusts_10m ?? c.wind_speed_10m), windDirection: r(c.wind_direction_10m), humidity: r(c.relative_humidity_2m), pressure: r(c.pressure_msl), uvMax: r(d.uv_index_max?.[0]), isDay: c.is_day !== 0,
    weatherCode: c.weather_code, conditionFr: text.fr, conditionAr: text.ar, conditionEn: text.en, icon: text.icon, sunrise: String(s.daily.sunrise?.[0] ?? "").slice(11, 16), sunset: String(s.daily.sunset?.[0] ?? "").slice(11, 16),
    hourly: ((h?.time ?? []) as string[]).slice(start, start + 24).map((time, i) => ({ time: time.slice(11, 16), temp: r(h.temperature_2m[start + i]), code: r(h.weather_code?.[start + i]), rain: r(h.precipitation_probability?.[start + i]) })),
    forecast: (d.time as string[]).map((date, i) => ({ date, minTemp: r(d.temperature_2m_min[i]), maxTemp: r(d.temperature_2m_max[i]), code: r(d.weather_code?.[i]), rain: r(d.precipitation_probability_max?.[i]) })),
    sea: ok(wave?.wave_height, wave?.sea_surface_temperature) ? { wave: Math.round(wave.wave_height * 10) / 10, period: r(wave.wave_period), temperature: r(wave.sea_surface_temperature) } : null,
    sourceUrl: "https://open-meteo.com/", updatedAt: now.toISOString(),
  };
}

const TIMEOUT = 6000;
const get = async (url: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
};
const explain = (error: unknown) => { const e = error as Error & { cause?: { code?: string; message?: string } }; return [e?.message ?? String(error), e?.cause?.code, e?.cause?.message].filter(Boolean).join(" | "); };
const FRESH = 15 * 60_000; const USABLE = 3 * 3_600_000;
let last: { data: WeatherData; at: number } | null = null; let retryAt = 0;

export async function getRasJebelWeather(): Promise<WeatherData | null> {
  const now = Date.now();
  if (last && now - last.at < FRESH) return last.data;
  if (now >= retryAt) {
    try {
      const [land, sea] = await Promise.all([get(LAND), get(SEA).catch(() => null)]); const data = parseWeather(land, sea);
      if (data) { last = { data, at: now }; return data; }
    } catch (error) { console.warn("[Weather] unavailable:", explain(error)); }
    retryAt = Date.now() + 15_000;
  }
  // Un relevé récent (moins de 3 h) reste utile ; l'heure de mise à jour est affichée.
  return last && now - last.at < USABLE ? last.data : null;
}
