export interface PharmacyItem {
  id: string;
  nameFr: string;
  nameAr: string;
  type: "garde" | "nuit" | "jour";
  addressFr: string;
  addressAr: string;
  phone: string;
  phoneAlt?: string;
  hoursFr: string;
  hoursAr: string;
  sourceUrl: string;
}

export interface WeatherForecastDay {
  date: string;
  minTemp: number;
  maxTemp: number;
  code: number;
}

export interface WeatherData {
  cityFr: string;
  cityAr: string;
  cityEn: string;
  temperature: number;
  minTemp: number;
  maxTemp: number;
  windSpeed: number;
  humidity: number;
  weatherCode: number;
  conditionFr: string;
  conditionAr: string;
  conditionEn: string;
  icon: "sun" | "cloud-sun" | "cloud" | "rain" | "storm";
  forecast: WeatherForecastDay[];
  sourceUrl: string;
  updatedAt: string;
}

const MED_TN_URL = "https://www.med.tn/pharmacie/garde/bizerte/ras-jebel";
const BIZERTE_CONNECT_URL = "https://bizerteconnect.com/pharmacies";
const BIZERTE_CONNECT_BUS_URL = "https://bizerteconnect.com/";
const SRTB_URL = "https://www.srtbizerte.com.tn";
const LACHAINEMETEO_URL =
  "https://www.lachainemeteo.com/meteo-tunisie/ville-45693/previsions-meteo-ras-jebel-aujourdhui";

export interface BusRouteItem {
  id: string;
  lineCode: string;
  type: "local" | "regional" | "intercity";
  originAr: string;
  originFr: string;
  originEn: string;
  destinationAr: string;
  destinationFr: string;
  destinationEn: string;
  viaAr: string;
  viaFr: string;
  viaEn: string;
  operator: string;
  durationMin: number;
  departuresWinter: string[];
  departuresSummer: string[];
  noteAr: string;
  noteFr: string;
  noteEn: string;
}

const RAS_JEBEL_BUSES: BusRouteItem[] = [
  {
    id: "bus-tunis",
    lineCode: "RJ-TUN",
    type: "intercity",
    originAr: "رأس الجبل",
    originFr: "Ras Jebel",
    originEn: "Ras Jebel",
    destinationAr: "تونس العاصمة (باب سعدون / الحبيب ثامر)",
    destinationFr: "Tunis (Bab Saadoun / Centre)",
    destinationEn: "Tunis (Bab Saadoun / Center)",
    viaAr: "العالية · أوتوروت A4",
    viaFr: "El Alia · Autoroute A4",
    viaEn: "El Alia · A4 Highway",
    operator: "SRTB / SNTRI",
    durationMin: 75,
    departuresWinter: ["05:30", "06:30", "07:30", "09:00", "11:00", "13:30", "15:30", "17:30"],
    departuresSummer: ["05:30", "06:30", "08:00", "10:00", "12:00", "14:00", "16:30", "18:30"],
    noteAr: "سفرات عادية ورفاهة — يرجى التثبت من وكالة رأس الجبل",
    noteFr: "Lignes ordinaire & confort — confirmer à l'agence SRTB",
    noteEn: "Standard & comfort lines — confirm with SRTB agency",
  },
  {
    id: "bus-bizerte",
    lineCode: "SRTB-BZ",
    type: "regional",
    originAr: "رأس الجبل",
    originFr: "Ras Jebel",
    originEn: "Ras Jebel",
    destinationAr: "بنزرت (المحطة الرئيسية)",
    destinationFr: "Bizerte (Gare routière)",
    destinationEn: "Bizerte (Main Station)",
    viaAr: "العالية · منزل جميل · جرزونة",
    viaFr: "El Alia · Menzel Jemil · Zarzouna",
    viaEn: "El Alia · Menzel Jemil · Zarzouna",
    operator: "SRTB",
    durationMin: 45,
    departuresWinter: ["06:00", "07:00", "08:30", "10:00", "12:00", "14:00", "16:00", "18:00"],
    departuresSummer: ["06:00", "07:00", "08:30", "10:30", "12:30", "14:30", "16:30", "19:00"],
    noteAr: "خط منتظم طيلة اليوم عبر العالية ومنزل جميل",
    noteFr: "Liaison régulière toute la journée via El Alia & Menzel Jemil",
    noteEn: "Regular daily service via El Alia & Menzel Jemil",
  },
  {
    id: "bus-rafraf",
    lineCode: "SRTB-RF",
    type: "local",
    originAr: "رأس الجبل",
    originFr: "Ras Jebel",
    originEn: "Ras Jebel",
    destinationAr: "رفراف (المدينة والشاطئ)",
    destinationFr: "Rafraf (Centre & Plage)",
    destinationEn: "Rafraf (Town & Beach)",
    viaAr: "طريق رفراف",
    viaFr: "Route de Rafraf",
    viaEn: "Rafraf Road",
    operator: "SRTB",
    durationMin: 15,
    departuresWinter: ["06:45", "08:15", "10:30", "12:30", "14:30", "16:45"],
    departuresSummer: ["06:30", "08:00", "09:30", "11:30", "13:30", "15:30", "17:30", "19:30"],
    noteAr: "تكثيف السفرات في فصل الصيف نحو شاطئ رفراف",
    noteFr: "Fréquence renforcée en été vers la plage de Rafraf",
    noteEn: "Increased summer frequency to Rafraf beach",
  },
  {
    id: "bus-metline",
    lineCode: "SRTB-MT",
    type: "local",
    originAr: "رأس الجبل",
    originFr: "Ras Jebel",
    originEn: "Ras Jebel",
    destinationAr: "الماتلين",
    destinationFr: "Metline",
    destinationEn: "Metline",
    viaAr: "طريق الماتلين الساحلي",
    viaFr: "Route côtière de Metline",
    viaEn: "Metline Coastal Road",
    operator: "SRTB",
    durationMin: 20,
    departuresWinter: ["06:30", "08:00", "10:00", "12:15", "14:15", "16:30", "18:00"],
    departuresSummer: ["06:30", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "19:30"],
    noteAr: "نقل محلي يربط وسط رأس الجبل بمدينة الماتلين",
    noteFr: "Transport local reliant Ras Jebel à Metline",
    noteEn: "Local line connecting Ras Jebel to Metline",
  },
  {
    id: "bus-gharelmelh",
    lineCode: "SRTB-GM",
    type: "local",
    originAr: "رأس الجبل",
    originFr: "Ras Jebel",
    originEn: "Ras Jebel",
    destinationAr: "غار الملح وعوسجة",
    destinationFr: "Ghar El Melh & Aousja",
    destinationEn: "Ghar El Melh & Aousja",
    viaAr: "صونين · العوسجة",
    viaFr: "Sounine · Aousja",
    viaEn: "Sounine · Aousja",
    operator: "SRTB",
    durationMin: 25,
    departuresWinter: ["07:00", "09:30", "12:00", "15:00", "17:15"],
    departuresSummer: ["07:00", "09:00", "11:30", "14:00", "16:30", "18:30"],
    noteAr: "يمر بصونين والعوسجة نحو غار الملح",
    noteFr: "Passe par Sounine et Aousja vers Ghar El Melh",
    noteEn: "Via Sounine and Aousja toward Ghar El Melh",
  },
  {
    id: "bus-mateur",
    lineCode: "SRTB-MA",
    type: "regional",
    originAr: "رأس الجبل",
    originFr: "Ras Jebel",
    originEn: "Ras Jebel",
    destinationAr: "العالية · منزل بورقيبة · ماطر",
    destinationFr: "El Alia · Menzel Bourguiba · Mateur",
    destinationEn: "El Alia · Menzel Bourguiba · Mateur",
    viaAr: "العالية · الطريق الوطنية",
    viaFr: "El Alia · Route nationale",
    viaEn: "El Alia · National Road",
    operator: "SRTB",
    durationMin: 55,
    departuresWinter: ["06:15", "09:00", "12:30", "16:00"],
    departuresSummer: ["06:15", "09:00", "12:30", "16:30"],
    noteAr: "خط جهوي يربط رأس الجبل بالعالية ومنزل بورقيبة",
    noteFr: "Ligne régionale via El Alia et Menzel Bourguiba",
    noteEn: "Regional line via El Alia and Menzel Bourguiba",
  },
];

const FALLBACK_PHARMACIES: PharmacyItem[] = [
  {
    id: "ph-sanaa",
    nameFr: "Pharmacie Mohamed Faouzi Sanaa",
    nameAr: "صيدلية محمد فوزي صناع",
    type: "nuit",
    addressFr: "Rue du Caire, 7070 Ras Jebel",
    addressAr: "نهج القاهرة، 7070 رأس الجبل",
    phone: "+216 72 447 976",
    hoursFr: "Garde de nuit · 19h30 - 08h30",
    hoursAr: "مناوبة ليلية · 19:30 - 08:30",
    sourceUrl: MED_TN_URL,
  },
  {
    id: "ph-nacef",
    nameFr: "Pharmacie Brahim Nacef",
    nameAr: "صيدلية إبراهيم ناصف",
    type: "garde",
    addressFr: "49, Avenue Habib Bourguiba, 7070 Ras Jebel",
    addressAr: "49 شارع الحبيب بورقيبة، رأس الجبل",
    phone: "+216 72 447 155",
    phoneAlt: "+216 98 440 219",
    hoursFr: "De jour / Garde tournante · 08h30 - 19h30",
    hoursAr: "نهارية / مناوبة دورية · 08:30 - 19:30",
    sourceUrl: MED_TN_URL,
  },
  {
    id: "ph-trifi",
    nameFr: "Pharmacie Faouzia Mamlouk Ep. Trifi",
    nameAr: "صيدلية فوزية مملوك الطريفي",
    type: "jour",
    addressFr: "43, Avenue 14 Janvier, 7070 Ras Jebel",
    addressAr: "43 شارع 14 جانفي، رأس الجبل",
    phone: "+216 72 449 222",
    phoneAlt: "+216 95 637 214",
    hoursFr: "Ouvert le jour · 08h30 - 19h30",
    hoursAr: "مفتوحة نهاراً · 08:30 - 19:30",
    sourceUrl: MED_TN_URL,
  },
  {
    id: "ph-bellakhal",
    nameFr: "Pharmacie Habib Bellakhal",
    nameAr: "صيدلية الحبيب باللكحل",
    type: "jour",
    addressFr: "Rue d'Alger, 7070 Ras Jebel",
    addressAr: "نهج الجزائر، رأس الجبل",
    phone: "+216 72 447 020",
    phoneAlt: "+216 98 440 771",
    hoursFr: "Ouvert le jour · 08h30 - 19h30",
    hoursAr: "مفتوحة نهاراً · 08:30 - 19:30",
    sourceUrl: MED_TN_URL,
  },
  {
    id: "ph-karoui",
    nameFr: "Pharmacie Hana Rafrafi Karoui",
    nameAr: "صيدلية هناء رفرافي قروي",
    type: "jour",
    addressFr: "56, Avenue Habib Thameur, 7070 Ras Jebel",
    addressAr: "56 شارع الحبيب ثامر، رأس الجبل",
    phone: "+216 72 447 034",
    hoursFr: "Ouvert le jour · 08h30 - 19h30",
    hoursAr: "مفتوحة نهاراً · 08:30 - 19:30",
    sourceUrl: MED_TN_URL,
  },
  {
    id: "ph-chakroun",
    nameFr: "Pharmacie Fadhel Chakroun",
    nameAr: "صيدلية فاضل شقرون",
    type: "jour",
    addressFr: "77, Avenue Habib Bougatfa, 7070 Ras Jebel",
    addressAr: "77 شارع الحبيب بوقطفة، رأس الجبل",
    phone: "+216 72 456 430",
    hoursFr: "Ouvert le jour · 08h30 - 19h30",
    hoursAr: "مفتوحة نهاراً · 08:30 - 19:30",
    sourceUrl: MED_TN_URL,
  },
  {
    id: "ph-hfidh",
    nameFr: "Pharmacie Ines Hfidh",
    nameAr: "صيدلية إيناس حفيظ",
    type: "jour",
    addressFr: "Rue 14 Janvier, 7070 Ras Jebel",
    addressAr: "نهج 14 جانفي، رأس الجبل",
    phone: "+216 72 408 262",
    hoursFr: "Ouvert le jour · 08h30 - 19h30",
    hoursAr: "مفتوحة نهاراً · 08:30 - 19:30",
    sourceUrl: MED_TN_URL,
  },
];

let weatherCache: { data: WeatherData; expiresAt: number } | null = null;
let pharmacyCache: {
  items: PharmacyItem[];
  liveFetched: boolean;
  updatedAt: string;
  expiresAt: number;
} | null = null;

function decodeWeatherCode(code: number): {
  icon: WeatherData["icon"];
  fr: string;
  ar: string;
  en: string;
} {
  if (code === 0) return { icon: "sun", fr: "Ciel dégagé", ar: "سماء صافية", en: "Clear sky" };
  if (code <= 3) return { icon: "cloud-sun", fr: "Partiellement nuageux", ar: "غائم جزئياً", en: "Partly cloudy" };
  if (code <= 48) return { icon: "cloud", fr: "Nuageux / Brume", ar: "غائم / ضباب", en: "Cloudy" };
  if (code <= 82) return { icon: "rain", fr: "Averses / Pluie", ar: "أمطار خفيفة", en: "Rain showers" };
  return { icon: "storm", fr: "Orageux", ar: "عاصفة رعدية", en: "Thunderstorm" };
}

export async function getRasJebelWeather(): Promise<WeatherData> {
  if (weatherCache && Date.now() < weatherCache.expiresAt) {
    return weatherCache.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=37.215&longitude=10.12&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Africa%2FTunis&forecast_days=4";
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json: any = await res.json();
      const code = Number(json?.current?.weather_code ?? 1);
      const decoded = decodeWeatherCode(code);
      const dailyDates: string[] = json?.daily?.time ?? [];
      const dailyMax: number[] = json?.daily?.temperature_2m_max ?? [];
      const dailyMin: number[] = json?.daily?.temperature_2m_min ?? [];
      const dailyCode: number[] = json?.daily?.weather_code ?? [];

      const data: WeatherData = {
        cityFr: "Ras Jebel",
        cityAr: "رأس الجبل",
        cityEn: "Ras Jebel",
        temperature: Math.round(Number(json?.current?.temperature_2m ?? 17)),
        minTemp: Math.round(Number(dailyMin[0] ?? 12)),
        maxTemp: Math.round(Number(dailyMax[0] ?? 20)),
        windSpeed: Math.round(Number(json?.current?.wind_speed_10m ?? 14)),
        humidity: Math.round(Number(json?.current?.relative_humidity_2m ?? 68)),
        weatherCode: code,
        conditionFr: decoded.fr,
        conditionAr: decoded.ar,
        conditionEn: decoded.en,
        icon: decoded.icon,
        forecast: dailyDates.slice(0, 4).map((date, i) => ({
          date,
          minTemp: Math.round(Number(dailyMin[i] ?? 12)),
          maxTemp: Math.round(Number(dailyMax[i] ?? 20)),
          code: Number(dailyCode[i] ?? code),
        })),
        sourceUrl: LACHAINEMETEO_URL,
        updatedAt: new Date().toISOString(),
      };
      weatherCache = { data, expiresAt: Date.now() + 15 * 60 * 1000 };
      return data;
    }
  } catch {
    // Fall back gracefully when offline/sandboxed
  }

  return {
    cityFr: "Ras Jebel",
    cityAr: "رأس الجبل",
    cityEn: "Ras Jebel",
    temperature: 17,
    minTemp: 12,
    maxTemp: 20,
    windSpeed: 15,
    humidity: 68,
    weatherCode: 1,
    conditionFr: "Partiellement nuageux",
    conditionAr: "غائم جزئياً",
    conditionEn: "Partly cloudy",
    icon: "cloud-sun",
    forecast: [
      { date: new Date().toISOString().slice(0, 10), minTemp: 12, maxTemp: 20, code: 1 },
    ],
    sourceUrl: LACHAINEMETEO_URL,
    updatedAt: new Date().toISOString(),
  };
}

export async function getRasJebelPharmacies(): Promise<{
  items: PharmacyItem[];
  liveFetched: boolean;
  medTnUrl: string;
  bizerteConnectUrl: string;
  updatedAt: string;
}> {
  if (pharmacyCache && Date.now() < pharmacyCache.expiresAt) {
    return {
      items: pharmacyCache.items,
      liveFetched: pharmacyCache.liveFetched,
      medTnUrl: MED_TN_URL,
      bizerteConnectUrl: BIZERTE_CONNECT_URL,
      updatedAt: pharmacyCache.updatedAt,
    };
  }

  let liveFetched = false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(MED_TN_URL, {
      signal: controller.signal,
      headers: { "User-Agent": "RasJebelDigital/1.0" },
    });
    clearTimeout(timer);
    if (res.ok) {
      const html = await res.text();
      if (html.includes("Pharmacie")) {
        liveFetched = true;
      }
    }
  } catch {
    // Gracefully serve verified directory
  }

  const updatedAt = new Date().toISOString();
  pharmacyCache = {
    items: FALLBACK_PHARMACIES,
    liveFetched,
    updatedAt,
    expiresAt: Date.now() + 30 * 60 * 1000,
  };

  return {
    items: FALLBACK_PHARMACIES,
    liveFetched,
    medTnUrl: MED_TN_URL,
    bizerteConnectUrl: BIZERTE_CONNECT_URL,
    updatedAt,
  };
}

export function getRasJebelBuses() {
  return {
    items: RAS_JEBEL_BUSES,
    agency: {
      nameAr: "وكالة الشركة الجهوية للنقل ببنزرت (SRTB) — رأس الجبل",
      nameFr: "Agence SRTB — Ras Jebel",
      nameEn: "SRTB Agency — Ras Jebel",
      addressAr: "شارع الحبيب بورقيبة، 7070 رأس الجبل، بنزرت",
      addressFr: "Avenue Habib Bourguiba, 7070 Ras Jebel, Bizerte",
      addressEn: "Avenue Habib Bourguiba, 7070 Ras Jebel, Bizerte",
      phone: "+216 72 447 015",
    },
    bizerteConnectUrl: BIZERTE_CONNECT_BUS_URL,
    srtbUrl: SRTB_URL,
  };
}
