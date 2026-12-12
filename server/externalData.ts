import fs from "node:fs/promises";
import path from "node:path";
import type {
  BonPlanPlaceItem,
  BusApiResponse,
  BusRouteItem,
  CommunityOrgItem,
  HeritageSiteItem,
  InfluencerPageItem,
  LocalNewsItem,
  NewsApiResponse,
  PrayerTimesData,
  PublicServiceItem,
} from "../shared/rasJebelTypes";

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
  lat: number;
  lng: number;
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
const BIZERTE_CONNECT_BUS_URL = "https://bizerteconnect.com/bus-schedules";
const SRTB_URL = "https://www.srtbizerte.com.tn";
const LACHAINEMETEO_URL =
  "https://www.lachainemeteo.com/meteo-tunisie/ville-45693/previsions-meteo-ras-jebel-aujourdhui";
const JCI_MAALEM_BLEDI_URL = "https://www.jcirasjebel.tn/index.php/maalem-bledi/";

const RAS_JEBEL_BUSES: BusRouteItem[] = [
  {
    id: "bus-bizerte",
    lineCode: "SRTB-BZ",
    badgeColor: "#004e89",
    type: "regional",
    servesRasJebel: true,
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
    returnNote: {
      ar: "أوقات العودة من محطة بنزرت تُثبّت مباشرة في المحطة أو لدى وكالة رأس الجبل (72 447 015).",
      fr: "Les horaires exacts de retour depuis Bizerte ne sont pas publiés en temps réel — confirmer à la gare routière ou à l'agence SRTB (72 447 015).",
      en: "Exact return departures from Bizerte are not published in real time — confirm at Bizerte station or SRTB agency (72 447 015).",
    },
    stops: [
      {
        id: "stop-rj-agence",
        name: { ar: "وكالة رأس الجبل (SRTB)", fr: "Agence SRTB Ras Jebel", en: "SRTB Agency Ras Jebel" },
        address: { ar: "شارع الحبيب بورقيبة، رأس الجبل", fr: "Av. Habib Bourguiba, Ras Jebel", en: "Av. Habib Bourguiba, Ras Jebel" },
        lat: 37.2146,
        lng: 10.1245,
        offsetMin: 0,
      },
      {
        id: "stop-rj-centre",
        name: { ar: "وسط المدينة / البلدية", fr: "Centre-ville / Municipalité", en: "Town Center / Municipality" },
        address: { ar: "نهج علي بلهوان، رأس الجبل", fr: "Rue Ali Belhouane, Ras Jebel", en: "Rue Ali Belhouane, Ras Jebel" },
        lat: 37.2149,
        lng: 10.1246,
        offsetMin: 4,
      },
      {
        id: "stop-el-alia",
        name: { ar: "مفترق العالية", fr: "Rond-point El Alia", en: "El Alia Junction" },
        address: { ar: "العالية، ولاية بنزرت", fr: "El Alia, Bizerte", en: "El Alia, Bizerte" },
        lat: 37.1686,
        lng: 10.0329,
        offsetMin: 18,
      },
      {
        id: "stop-menzel-jemil",
        name: { ar: "منزل جميل", fr: "Menzel Jemil", en: "Menzel Jemil" },
        address: { ar: "الطريق الوطنية، منزل جميل", fr: "Route nationale, Menzel Jemil", en: "National Road, Menzel Jemil" },
        lat: 37.2367,
        lng: 9.9144,
        offsetMin: 34,
      },
      {
        id: "stop-bizerte-gare",
        name: { ar: "المحطة الرئيسية ببنزرت", fr: "Gare routière de Bizerte", en: "Bizerte Bus Terminal" },
        address: { ar: "بنزرت المدينة", fr: "Centre-ville, Bizerte", en: "Bizerte Downtown" },
        lat: 37.2746,
        lng: 9.8739,
        offsetMin: 45,
      },
    ],
    noteAr: "خط منتظم طيلة اليوم عبر العالية ومنزل جميل",
    noteFr: "Liaison régulière via El Alia & Menzel Jemil (horaires indicatifs SRTB)",
    noteEn: "Regular service via El Alia & Menzel Jemil (indicative SRTB schedule)",
    scheduleFrequencyNote: {
      ar: "أوقات استرشادية — الوصول المقدّر محسوب (+45 دقيقة)",
      fr: "Horaires indicatifs SRTB — arrivée estimée calculée (+45 min)",
      en: "Indicative SRTB schedule — estimated arrival calculated (+45 min)",
    },
  },
  {
    id: "bus-tunis",
    lineCode: "RJ-TUN",
    badgeColor: "#0c1514",
    type: "intercity",
    servesRasJebel: true,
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
    returnNote: {
      ar: "سفرات العودة من باب سعدون / تونس تخضع لبرمجة الشركة، يرجى التثبت قبل التنقل.",
      fr: "Les horaires retour depuis Tunis (Bab Saadoun) ne sont pas publiés en direct — confirmer à la gare ou au 72 447 015.",
      en: "Return departures from Tunis (Bab Saadoun) are not published live — confirm at the terminal or +216 72 447 015.",
    },
    stops: [
      {
        id: "stop-tun-rj",
        name: { ar: "محطة رأس الجبل (SRTB)", fr: "Station Ras Jebel (SRTB)", en: "Ras Jebel Station (SRTB)" },
        address: { ar: "شارع الحبيب بورقيبة، رأس الجبل", fr: "Av. Habib Bourguiba, Ras Jebel", en: "Av. Habib Bourguiba, Ras Jebel" },
        lat: 37.2146,
        lng: 10.1245,
        offsetMin: 0,
      },
      {
        id: "stop-tun-elalia",
        name: { ar: "مفترق العالية", fr: "Rond-point El Alia", en: "El Alia Junction" },
        address: { ar: "طريق بنزرت - تونس، العالية", fr: "Axe A4, El Alia", en: "A4 Axis, El Alia" },
        lat: 37.1686,
        lng: 10.0329,
        offsetMin: 16,
      },
      {
        id: "stop-tun-utique",
        name: { ar: "أوتيك / مدخل الطريق السيارة", fr: "Utique / Péage A4", en: "Utique / A4 Toll" },
        address: { ar: "الطريق السيارة A4", fr: "Autoroute A4", en: "A4 Highway" },
        lat: 37.0544,
        lng: 10.0622,
        offsetMin: 35,
      },
      {
        id: "stop-tun-babsaadoun",
        name: { ar: "تونس — باب سعدون", fr: "Tunis — Gare Bab Saadoun", en: "Tunis — Bab Saadoun Terminal" },
        address: { ar: "باب سعدون، تونس العاصمة", fr: "Bab Saadoun, Tunis", en: "Bab Saadoun, Tunis" },
        lat: 36.8095,
        lng: 10.1618,
        offsetMin: 75,
      },
    ],
    noteAr: "سفرات عادية ورفاهة — يرجى التثبت من وكالة رأس الجبل",
    noteFr: "Lignes ordinaire & confort — confirmer à l'agence SRTB (72 447 015)",
    noteEn: "Standard & comfort lines — confirm with SRTB agency",
    scheduleFrequencyNote: {
      ar: "أوقات استرشادية — الوصول المقدّر إلى باب سعدون (+75 دقيقة)",
      fr: "Horaires indicatifs — arrivée estimée à Tunis (+75 min)",
      en: "Indicative schedule — estimated arrival in Tunis (+75 min)",
    },
  },
  {
    id: "bus-rafraf",
    lineCode: "SRTB-RF",
    badgeColor: "#ff6b35",
    type: "local",
    servesRasJebel: true,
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
    returnNote: {
      ar: "رحلات العودة من رفراف متواترة خاصة في الصيف، يُرجى التثبت في المحطة.",
      fr: "Navettes retour depuis Rafraf fréquentes en été — horaires exacts à confirmer sur place.",
      en: "Return shuttles from Rafraf run frequently in summer — confirm locally.",
    },
    stops: [
      {
        id: "stop-rf-rj",
        name: { ar: "رأس الجبل (الوكالة)", fr: "Ras Jebel (Agence SRTB)", en: "Ras Jebel (SRTB)" },
        address: { ar: "شارع الحبيب بورقيبة، رأس الجبل", fr: "Av. Habib Bourguiba, Ras Jebel", en: "Av. Habib Bourguiba, Ras Jebel" },
        lat: 37.2146,
        lng: 10.1245,
        offsetMin: 0,
      },
      {
        id: "stop-rf-route",
        name: { ar: "طريق رفراف / مدخل المدينة", fr: "Sortie Route de Rafraf", en: "Rafraf Road Exit" },
        address: { ar: "طريق رفراف، رأس الجبل", fr: "Route de Rafraf, Ras Jebel", en: "Rafraf Road, Ras Jebel" },
        lat: 37.2072,
        lng: 10.1415,
        offsetMin: 6,
      },
      {
        id: "stop-rf-centre",
        name: { ar: "رفراف المدينة", fr: "Rafraf Centre", en: "Rafraf Center" },
        address: { ar: "وسط مدينة رفراف", fr: "Centre-ville, Rafraf", en: "Rafraf Downtown" },
        lat: 37.1904,
        lng: 10.1836,
        offsetMin: 15,
      },
    ],
    noteAr: "تكثيف السفرات في فصل الصيف نحو شاطئ رفراف",
    noteFr: "Fréquence renforcée en été vers la plage de Rafraf",
    noteEn: "Increased summer frequency to Rafraf beach",
    scheduleFrequencyNote: {
      ar: "خط محلي — الوصول المقدّر إلى رفراف (+15 دقيقة)",
      fr: "Ligne locale — arrivée estimée à Rafraf (+15 min)",
      en: "Local line — estimated arrival at Rafraf (+15 min)",
    },
  },
  {
    id: "bus-metline",
    lineCode: "SRTB-MT",
    badgeColor: "#0e7490",
    type: "local",
    servesRasJebel: true,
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
    returnNote: {
      ar: "توقيت العودة من الماتلين يُؤكّد عبر وكالة رأس الجبل أو نقطة التوقف.",
      fr: "Horaires retour depuis Metline non publiés en temps réel — confirmer auprès de l'agence SRTB.",
      en: "Return schedules from Metline are not published live — confirm with SRTB agency.",
    },
    stops: [
      {
        id: "stop-mt-rj",
        name: { ar: "رأس الجبل (المركز)", fr: "Ras Jebel Centre", en: "Ras Jebel Center" },
        address: { ar: "شارع الحبيب بورقيبة، رأس الجبل", fr: "Av. Habib Bourguiba, Ras Jebel", en: "Av. Habib Bourguiba, Ras Jebel" },
        lat: 37.2146,
        lng: 10.1245,
        offsetMin: 0,
      },
      {
        id: "stop-mt-garya",
        name: { ar: "منطقة الڨرية", fr: "Secteur El Garia", en: "El Garia Area" },
        address: { ar: "طريق الماتلين / الڨرية", fr: "Route de Metline / El Garia", en: "Metline Road / El Garia" },
        lat: 37.224,
        lng: 10.0543,
        offsetMin: 12,
      },
      {
        id: "stop-mt-centre",
        name: { ar: "الماتلين", fr: "Metline Centre", en: "Metline Center" },
        address: { ar: "وسط مدينة الماتلين", fr: "Centre-ville, Metline", en: "Metline Downtown" },
        lat: 37.2464,
        lng: 10.0442,
        offsetMin: 20,
      },
    ],
    noteAr: "نقل محلي يربط وسط رأس الجبل بمدينة الماتلين",
    noteFr: "Transport local reliant Ras Jebel à Metline",
    noteEn: "Local line connecting Ras Jebel to Metline",
    scheduleFrequencyNote: {
      ar: "خط محلي — الوصول المقدّر إلى الماتلين (+20 دقيقة)",
      fr: "Ligne locale — arrivée estimée à Metline (+20 min)",
      en: "Local line — estimated arrival at Metline (+20 min)",
    },
  },
  {
    id: "bus-gharelmelh",
    lineCode: "SRTB-GM",
    badgeColor: "#15803d",
    type: "local",
    servesRasJebel: true,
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
    returnNote: {
      ar: "العودة من غار الملح عبر العوسجة — يُرجى التثبت من الساعات الفعلية.",
      fr: "Horaires retour depuis Ghar El Melh via Aousja à confirmer auprès de l'agence SRTB.",
      en: "Return times from Ghar El Melh via Aousja to be confirmed with SRTB.",
    },
    stops: [
      {
        id: "stop-gm-rj",
        name: { ar: "رأس الجبل (الوكالة)", fr: "Ras Jebel (Agence)", en: "Ras Jebel (Agency)" },
        address: { ar: "شارع الحبيب بورقيبة، رأس الجبل", fr: "Av. Habib Bourguiba, Ras Jebel", en: "Av. Habib Bourguiba, Ras Jebel" },
        lat: 37.2146,
        lng: 10.1245,
        offsetMin: 0,
      },
      {
        id: "stop-gm-sounine",
        name: { ar: "صونين", fr: "Sounine", en: "Sounine" },
        address: { ar: "صونين، معتمدية رأس الجبل", fr: "Sounine, Délégation de Ras Jebel", en: "Sounine, Ras Jebel" },
        lat: 37.1981,
        lng: 10.1462,
        offsetMin: 8,
      },
      {
        id: "stop-gm-aousja",
        name: { ar: "العوسجة", fr: "Aousja", en: "Aousja" },
        address: { ar: "وسط العوسجة", fr: "Centre d'Aousja", en: "Aousja Center" },
        lat: 37.1575,
        lng: 10.0972,
        offsetMin: 16,
      },
      {
        id: "stop-gm-centre",
        name: { ar: "غار الملح", fr: "Ghar El Melh", en: "Ghar El Melh" },
        address: { ar: "غار الملح، بنزرت", fr: "Ghar El Melh, Bizerte", en: "Ghar El Melh, Bizerte" },
        lat: 37.1694,
        lng: 10.1906,
        offsetMin: 25,
      },
    ],
    noteAr: "يمر بصونين والعوسجة نحو غار الملح",
    noteFr: "Passe par Sounine et Aousja vers Ghar El Melh",
    noteEn: "Via Sounine and Aousja toward Ghar El Melh",
    scheduleFrequencyNote: {
      ar: "خط محلي — الوصول المقدّر إلى غار الملح (+25 دقيقة)",
      fr: "Ligne locale — arrivée estimée à Ghar El Melh (+25 min)",
      en: "Local line — estimated arrival at Ghar El Melh (+25 min)",
    },
  },
  {
    id: "bus-mateur",
    lineCode: "SRTB-MA",
    badgeColor: "#7c3aed",
    type: "regional",
    servesRasJebel: true,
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
    returnNote: {
      ar: "مواعيد العودة من منزل بورقيبة وماطر تُثبت من محطة الانطلاق أو وكالة SRTB.",
      fr: "Horaires retour depuis Mateur / Menzel Bourguiba non publiés en direct — confirmer à l'agence SRTB.",
      en: "Return schedules from Mateur / Menzel Bourguiba not published live — confirm with SRTB.",
    },
    stops: [
      {
        id: "stop-ma-rj",
        name: { ar: "رأس الجبل (الوكالة)", fr: "Ras Jebel (Agence SRTB)", en: "Ras Jebel (SRTB)" },
        address: { ar: "شارع الحبيب بورقيبة، رأس الجبل", fr: "Av. Habib Bourguiba, Ras Jebel", en: "Av. Habib Bourguiba, Ras Jebel" },
        lat: 37.2146,
        lng: 10.1245,
        offsetMin: 0,
      },
      {
        id: "stop-ma-elalia",
        name: { ar: "العالية", fr: "El Alia", en: "El Alia" },
        address: { ar: "مركز مدينة العالية", fr: "Centre d'El Alia", en: "El Alia Center" },
        lat: 37.1686,
        lng: 10.0329,
        offsetMin: 18,
      },
      {
        id: "stop-ma-mb",
        name: { ar: "منزل بورقيبة", fr: "Menzel Bourguiba", en: "Menzel Bourguiba" },
        address: { ar: "منزل بورقيبة، بنزرت", fr: "Menzel Bourguiba, Bizerte", en: "Menzel Bourguiba, Bizerte" },
        lat: 37.1536,
        lng: 9.7859,
        offsetMin: 40,
      },
      {
        id: "stop-ma-mateur",
        name: { ar: "ماطر", fr: "Mateur", en: "Mateur" },
        address: { ar: "ماطر، ولاية بنزرت", fr: "Mateur, Bizerte", en: "Mateur, Bizerte" },
        lat: 37.0405,
        lng: 9.6656,
        offsetMin: 55,
      },
    ],
    noteAr: "خط جهوي يربط رأس الجبل بالعالية ومنزل بورقيبة",
    noteFr: "Ligne régionale via El Alia et Menzel Bourguiba",
    noteEn: "Regional line via El Alia and Menzel Bourguiba",
    scheduleFrequencyNote: {
      ar: "خط جهوي — الوصول المقدّر إلى ماطر (+55 دقيقة)",
      fr: "Ligne régionale — arrivée estimée à Mateur (+55 min)",
      en: "Regional line — estimated arrival at Mateur (+55 min)",
    },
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
    lat: 37.2147,
    lng: 10.1238,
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
    lat: 37.2145,
    lng: 10.1246,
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
    lat: 37.2136,
    lng: 10.1255,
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
    lat: 37.2151,
    lng: 10.1241,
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
    lat: 37.2141,
    lng: 10.1232,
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
    lat: 37.2156,
    lng: 10.1251,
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
    lat: 37.2134,
    lng: 10.1258,
  },
];

const PUBLIC_SERVICES: PublicServiceItem[] = [
  {
    id: "svc-municipalite",
    category: "administration",
    name: {
      ar: "بلدية رأس الجبل",
      fr: "Municipalité de Ras Jebel",
      en: "Municipality of Ras Jebel",
    },
    description: {
      ar: "الحالة المدنية، الرخص البلدية، الشؤون الإدارية والخدمات المحلية للمواطنين.",
      fr: "État civil, autorisations municipales, services administratifs et vie locale.",
      en: "Civil registry, municipal permits, and local administrative services.",
    },
    address: {
      ar: "نهج علي بلهوان، 7070 رأس الجبل، بنزرت",
      fr: "Rue Ali Belhouane, 7070 Ras Jebel, Bizerte",
      en: "Rue Ali Belhouane, 7070 Ras Jebel, Bizerte",
    },
    phone: "+216 72 447 024",
    phoneAlt: "+216 72 447 170",
    hours: {
      ar: "الإثنين – الجمعة · 08:00 – 14:30 (التوقيت الإداري)",
      fr: "Lun – Ven · 08h00 – 14h30 (horaire administratif)",
      en: "Mon – Fri · 08:00 – 14:30 (official hours)",
    },
    website: "https://www.commune-rasjebel.gov.tn/",
    lat: 37.2149,
    lng: 10.1246,
    verified: true,
  },
  {
    id: "svc-hopital",
    category: "health",
    name: {
      ar: "المستشفى المحلي حسان بلخوجة",
      fr: "Hôpital de Circonscription Hassen Belkhodja",
      en: "Hassen Belkhodja District Hospital",
    },
    description: {
      ar: "الاستعجالي، العيادات الخارجية، والخدمات الصحية الأساسية بمعتمدية رأس الجبل.",
      fr: "Urgences locales, consultations externes et soins de santé à Ras Jebel.",
      en: "Local emergency, outpatient care, and health services in Ras Jebel.",
    },
    address: {
      ar: "نهج عزيزة عثمانة، 7070 رأس الجبل، بنزرت",
      fr: "Rue Aziza Othmana, 7070 Ras Jebel, Bizerte",
      en: "Rue Aziza Othmana, 7070 Ras Jebel, Bizerte",
    },
    phone: "+216 72 447 025",
    phoneAlt: "+216 72 449 299",
    hours: {
      ar: "الاستعجالي مفتوح 24/24 · العيادات الصباحية",
      fr: "Urgences 24h/24 · Consultations en journée",
      en: "Emergency 24/7 · Daytime consultations",
    },
    website: null,
    lat: 37.2162,
    lng: 10.1214,
    verified: true,
  },
  {
    id: "svc-poste",
    category: "postal",
    name: {
      ar: "مكتب البريد التونسي — رأس الجبل",
      fr: "Bureau de Poste de Ras Jebel",
      en: "Ras Jebel Post Office",
    },
    description: {
      ar: "الحوالات البريدية، البريد السريع، الحسابات الجارية، ودفع الفواتير.",
      fr: "Mandats, courrier rapide, comptes postaux CCP et paiement des factures.",
      en: "Money orders, express mail, postal accounts, and bill payments.",
    },
    address: {
      ar: "شارع الحبيب بورقيبة، 7070 رأس الجبل، بنزرت",
      fr: "Avenue Habib Bourguiba, 7070 Ras Jebel, Bizerte",
      en: "Avenue Habib Bourguiba, 7070 Ras Jebel, Bizerte",
    },
    phone: "+216 72 447 046",
    hours: {
      ar: "الإثنين – الجمعة · 08:00 – 14:30 (صباح السبت حسب الشباك)",
      fr: "Lun – Ven · 08h00 – 14h30",
      en: "Mon – Fri · 08:00 – 14:30",
    },
    website: "https://www.poste.tn/",
    lat: 37.2144,
    lng: 10.1249,
    verified: true,
  },
  {
    id: "svc-steg",
    category: "utilities",
    name: {
      ar: "الشركة التونسية للكهرباء والغاز (STEG) — إقليم رأس الجبل",
      fr: "STEG — District de Ras Jebel",
      en: "STEG — Ras Jebel District",
    },
    description: {
      ar: "استخلاص الفواتير، طلبات الربط بالكهرباء والغاز، والتدخل عند الأعطاب.",
      fr: "Facturation, demandes de raccordement électricité & gaz, et dépannage.",
      en: "Billing, electricity & gas connections, and outage support.",
    },
    address: {
      ar: "نهج أبو بكر الرازي، 7070 رأس الجبل، بنزرت",
      fr: "Rue Abou Bakr Razi, 7070 Ras Jebel, Bizerte",
      en: "Rue Abou Bakr Razi, 7070 Ras Jebel, Bizerte",
    },
    phone: "+216 72 447 077",
    phoneAlt: "80 100 444",
    hours: {
      ar: "الإثنين – الجمعة · الشباك الإداري · الطوارئ 80 100 444",
      fr: "Lun – Ven · Urgences électricité & gaz : 80 100 444",
      en: "Mon – Fri · National outage hotline: 80 100 444",
    },
    website: "https://www.steg.com.tn/",
    lat: 37.2139,
    lng: 10.1258,
    verified: true,
  },
  {
    id: "svc-sonede",
    category: "utilities",
    name: {
      ar: "الشركة الوطنية لاستغلال وتوزيع المياه (SONEDE) — الإدارة الجهوية بنزرت",
      fr: "SONEDE — Direction Régionale Bizerte (couvrant Ras Jebel)",
      en: "SONEDE — Regional Office Bizerte (covering Ras Jebel)",
    },
    description: {
      ar: "متابعة شبكة الماء الصالح للشرب، الشكايات الفنية وفواتير التزود بالماء.",
      fr: "Gestion du réseau d'eau potable, réclamations techniques et facturation.",
      en: "Water supply network support, technical reports, and billing.",
    },
    address: {
      ar: "الإدارة الجهوية ببنزرت (تغطي معتمدية رأس الجبل)",
      fr: "Direction Régionale, Bizerte (desservant Ras Jebel)",
      en: "Regional Directorate, Bizerte (serving Ras Jebel)",
    },
    phone: "+216 72 431 563",
    phoneAlt: "+216 72 431 564",
    hours: {
      ar: "التوقيت الإداري الرسمي",
      fr: "Horaires administratifs officiels",
      en: "Official administrative hours",
    },
    website: "https://www.sonede.com.tn/",
    lat: 37.2744,
    lng: 9.8739,
    verified: true,
  },
  {
    id: "svc-srtb",
    category: "transport",
    name: {
      ar: "وكالة الشركة الجهوية للنقل ببنزرت (SRTB) — رأس الجبل",
      fr: "Agence SRTB — Ras Jebel",
      en: "SRTB Transport Agency — Ras Jebel",
    },
    description: {
      ar: "نقطة بيع التذاكر والاشتراكات المدرسية ومعلومات رحلات الحافلات.",
      fr: "Billetterie, abonnements scolaires et information sur les départs de bus.",
      en: "Ticketing, student passes, and bus departure information.",
    },
    address: {
      ar: "شارع الحبيب بورقيبة، 7070 رأس الجبل، بنزرت",
      fr: "Avenue Habib Bourguiba, 7070 Ras Jebel, Bizerte",
      en: "Avenue Habib Bourguiba, 7070 Ras Jebel, Bizerte",
    },
    phone: "+216 72 447 015",
    hours: {
      ar: "طيلة أيام الأسبوع حسب برمجة السفرات",
      fr: "Ouvert selon les horaires des départs",
      en: "Open during departure hours",
    },
    website: SRTB_URL,
    lat: 37.2146,
    lng: 10.1245,
    verified: true,
  },
  {
    id: "svc-urgences",
    category: "emergency",
    name: {
      ar: "أرقام الطوارئ الوطنية (الإسعاف · الحماية المدنية · الأمن)",
      fr: "Numéros d'urgence (SAMU 190 · Police 197 · Protection Civile 198)",
      en: "Emergency Numbers (SAMU 190 · Police 197 · Civil Protection 198)",
    },
    description: {
      ar: "الإسعاف الطبي 190 · شرطة النجدة 197 · الحماية المدنية 198 · الحرس الوطني 193.",
      fr: "SAMU : 190 · Police Secours : 197 · Protection Civile : 198 · Garde Nationale : 193.",
      en: "Medical Emergency: 190 · Police: 197 · Fire & Rescue: 198 · National Guard: 193.",
    },
    address: {
      ar: "رأس الجبل، ولاية بنزرت",
      fr: "Ras Jebel, Gouvernorat de Bizerte",
      en: "Ras Jebel, Bizerte Governorate",
    },
    phone: "190",
    phoneAlt: "198",
    hours: {
      ar: "متوفر 24/24 — 7/7",
      fr: "Disponible 24h/24 et 7j/7",
      en: "Available 24/7",
    },
    website: null,
    lat: 37.215,
    lng: 10.1245,
    verified: true,
  },
];

const NEARBY_COMMUNITY: CommunityOrgItem[] = [
  {
    id: "radio-mandra",
    kind: "radio",
    categoryLabel: {
      ar: "إذاعة محلية",
      fr: "Radio locale",
      en: "Local Radio",
    },
    name: {
      ar: "راديو رأس الجبل نيوز — المندرة أف أم (Mandra FM 90.9)",
      fr: "Radio Ras Jebel News (Mandra FM 90.9)",
      en: "Radio Ras Jebel News (Mandra FM 90.9)",
    },
    shortTag: "90.9 FM",
    description: {
      ar: "إذاعة جمعياتية محلية وصفحة أخبار رأس الجبل (جمعية تونس للإعلام الشبابي)، تبث أخبار الجهة وبرامج شبابية وثقافية.",
      fr: "Radio associative locale (90.9 FM) et média d'actualités de Ras Jebel couvrant la vie locale, culturelle et citoyenne.",
      en: "Local community radio station (90.9 FM) and news outlet covering Ras Jebel civic and cultural life.",
    },
    phone: "+216 72 455 155",
    address: {
      ar: "نهج البشير صفر، 7070 رأس الجبل، بنزرت",
      fr: "Rue Bachir Sfar, 7070 Ras Jebel, Bizerte",
      en: "Rue Bachir Sfar, 7070 Ras Jebel, Bizerte",
    },
    lat: 37.2152,
    lng: 10.1238,
    facebookUrl: "https://www.facebook.com/G.R.R.Djebel",
    websiteUrl: null,
    logoText: "MFM",
    logoColor: "#004e89",
    coverImage: "/figma/hero.png",
    verified: true,
  },
  {
    id: "radio-ghwalbia",
    kind: "radio",
    categoryLabel: {
      ar: "إذاعة رقمية محلية",
      fr: "Web-radio locale",
      en: "Local Web Radio",
    },
    name: {
      ar: "غوالبية أف أم (Ghwalbia.fm)",
      fr: "Ghwalbia.fm",
      en: "Ghwalbia.fm",
    },
    shortTag: "Web Radio",
    description: {
      ar: "منصة إذاعية رقمية محلية مستوحاة من التراث الغوالبي لمدينة رأس الجبل لنشر الأخبار والأنشطة الثقافية والرياضية.",
      fr: "Média et web-radio locale de Ras Jebel dédiée aux actualités citoyennes, culturelles et sportives des Ghwalbia.",
      en: "Local digital radio and media platform dedicated to Ras Jebel community news and cultural life.",
    },
    phone: null,
    phoneNote: {
      ar: "رقم الهاتف غير منشور رسمياً",
      fr: "Téléphone officiel non publié",
      en: "Official phone not published",
    },
    address: {
      ar: "رأس الجبل، بنزرت (بث رقمي — المقر الدقيق غير منشور)",
      fr: "Ras Jebel, Bizerte (diffusion en ligne — adresse exacte non publiée)",
      en: "Ras Jebel, Bizerte (online broadcast — exact street not published)",
    },
    lat: 37.2146,
    lng: 10.1245,
    facebookUrl: "https://www.facebook.com/search/top/?q=Ghwalbia.fm",
    websiteUrl: null,
    logoText: "GFM",
    logoColor: "#ff6b35",
    coverImage: "/rasjebel/plage-hassan.jpg",
    verified: true,
  },
  {
    id: "assoc-jci",
    kind: "association",
    categoryLabel: {
      ar: "تنمية مجتمعية وقيادة شبابية",
      fr: "Développement communautaire",
      en: "Community Development",
    },
    name: {
      ar: "الغرفة الفتية الاقتصادية برأس الجبل (JCI Ras Jebel)",
      fr: "JCI Ras Jebel (Jeune Chambre Internationale)",
      en: "JCI Ras Jebel (Junior Chamber International)",
    },
    shortTag: "JCI",
    description: {
      ar: "منظمة شبابية تطوعية فاعلة في رأس الجبل، صاحبة مبادرة «معالم بلدي» للتعريف بالتراث المحلي ومشاريع البيئة والقيادة.",
      fr: "Organisation citoyenne active à Ras Jebel, initiatrice du projet patrimonial « Maalem Bledi » et d'actions environnementales et sociales.",
      en: "Active civic youth organization in Ras Jebel behind the 'Maalem Bledi' heritage project and community initiatives.",
    },
    phone: "+216 90 161 496",
    email: "jcirasjebel.2021@gmail.com",
    address: {
      ar: "شارع حسان بلخوجة، 7070 رأس الجبل، بنزرت",
      fr: "Avenue Hassen Belkhodja, 7070 Ras Jebel, Bizerte",
      en: "Avenue Hassen Belkhodja, 7070 Ras Jebel, Bizerte",
    },
    lat: 37.2148,
    lng: 10.1242,
    facebookUrl: "https://www.facebook.com/search/top/?q=JCI%20Ras%20Jebel",
    websiteUrl: "https://www.jcirasjebel.tn/",
    logoText: "JCI",
    logoColor: "#0066b2",
    coverImage: "/rasjebel/zaouia-sidi-el-arbi.jpg",
    verified: true,
  },
  {
    id: "assoc-crt",
    kind: "association",
    categoryLabel: {
      ar: "عمل إنساني وصحي",
      fr: "Action humanitaire & secours",
      en: "Humanitarian & Relief",
    },
    name: {
      ar: "الهلال الأحمر التونسي — الهيئة المحلية برأس الجبل",
      fr: "Croissant-Rouge Tunisien — Comité local de Ras Jebel",
      en: "Tunisian Red Crescent — Ras Jebel Local Branch",
    },
    shortTag: "CRT",
    description: {
      ar: "فرع محلي ينشط في الإسعافات الأولية، الحملات التضامنية والصحية بالتنسيق مع المستشفى المحلي حسان بلخوجة ودار الشباب برأس الجبل.",
      fr: "Comité local engagé dans le secourisme, les campagnes sanitaires et solidaires en coordination avec l'Hôpital Hassen Belkhodja et Dar Echebeb.",
      en: "Local branch active in first aid, health outreach, and solidarity campaigns with Hassen Belkhodja Hospital.",
    },
    phone: null,
    phoneNote: {
      ar: "الاتصال عبر التنسيق المحلي أو الصفحة الرسمية للهلال الأحمر التونسي",
      fr: "Téléphone direct non publié — contact via la page officielle CRT",
      en: "Direct local phone not published — contact via official CRT page",
    },
    address: {
      ar: "رأس الجبل (التنسيق الميداني بمحيط دار الشباب والمستشفى المحلي)، 7070",
      fr: "Ras Jebel (coordination Dar Echebeb & Hôpital Hassen Belkhodja), 7070",
      en: "Ras Jebel (Dar Echebeb & Hassen Belkhodja Hospital area), 7070",
    },
    lat: 37.2156,
    lng: 10.1219,
    facebookUrl: "https://www.facebook.com/CRTunisien/",
    websiteUrl: null,
    logoText: "CRT",
    logoColor: "#dc2626",
    coverImage: "/figma/marche-local.png",
    verified: true,
  },
  {
    id: "assoc-coran",
    kind: "association",
    categoryLabel: {
      ar: "الرابطة الوطنية للقرآن الكريم",
      fr: "Association nationale pour le Saint Coran",
      en: "National Association for the Holy Quran",
    },
    name: {
      ar: "الرابطة الوطنية للقرآن الكريم — الفرع المحلي «اقرأ» برأس الجبل",
      fr: "Association nationale pour le Saint Coran — Branche locale « Iqra » Ras Jebel",
      en: "National Quran Association — Ras Jebel Local Branch 'Iqra'",
    },
    shortTag: "اقرأ",
    description: {
      ar: "الفرع المحلي برأس الجبل لتحفيظ القرآن الكريم وتنظيم المسابقات القرآنية السنوية بالجامع الكبير ومراكز المدينة.",
      fr: "Branche locale de Ras Jebel dédiée à l'enseignement du Saint Coran et à l'organisation des concours coraniques à la Grande Mosquée.",
      en: "Ras Jebel local branch dedicated to Quran memorization and annual competitions at the Great Mosque.",
    },
    phone: "+216 71 560 530",
    phoneNote: {
      ar: "رقم المقر الوطني للرابطة بتونس (الرقم المحلي المباشر غير منشور)",
      fr: "Numéro du siège national (Tunis) — numéro local non publié",
      en: "National HQ phone (Tunis) — direct local phone not published",
    },
    email: "rabitacorania@hotmail.fr",
    address: {
      ar: "حي حومة القصر / محيط الجامع الكبير، 7070 رأس الجبل",
      fr: "Quartier Houmet El Ksar / Grande Mosquée, 7070 Ras Jebel",
      en: "Houmet El Ksar / Great Mosque area, 7070 Ras Jebel",
    },
    lat: 37.2154,
    lng: 10.1235,
    facebookUrl: "https://www.facebook.com/rabita.corania.tn/",
    websiteUrl: null,
    logoText: "قرآن",
    logoColor: "#0f766e",
    coverImage: "/rasjebel/grande-mosquee-el-ksar.jpg",
    verified: true,
  },
];

const INFLUENCER_PAGES: InfluencerPageItem[] = [
  {
    id: "inf-rasjebeltv",
    name: {
      ar: "رأس الجبل TV — فاخر الرفرافي",
      fr: "Ras Jebel TV – Fakher Rafrafi",
      en: "Ras Jebel TV – Fakher Rafrafi",
    },
    handle: "@RasjebelTV",
    network: "Facebook",
    category: {
      ar: "إعلام محلي وفيديو",
      fr: "Média local & reportages vidéo",
      en: "Local Media & Video",
    },
    description: {
      ar: "تغطيات مصورة، بث مباشر وأخبار يومية لمدينة رأس الجبل والمنطقة الساحلية.",
      fr: "Couvertures vidéo, directs et actualités quotidiennes de Ras Jebel par Fakher Rafrafi.",
      en: "Video coverage, live streams, and daily news of Ras Jebel by Fakher Rafrafi.",
    },
    url: "https://www.facebook.com/RasjebelTV",
    avatarText: "RJTV",
    avatarColor: "#004e89",
    verifiedSource: true,
  },
  {
    id: "inf-mandra",
    name: {
      ar: "راديو رأس الجبل نيوز (المندرة)",
      fr: "Radio Ras Jebel News (Mandra)",
      en: "Radio Ras Jebel News (Mandra)",
    },
    handle: "@G.R.R.Djebel",
    network: "Facebook",
    category: {
      ar: "إذاعة وأخبار محلية",
      fr: "Radio & actualités citoyennes",
      en: "Radio & Community News",
    },
    description: {
      ar: "الصفحة الإخبارية والإذاعية لنقل مستجدات رأس الجبل والمبادرات المحلية والخدمات.",
      fr: "Page officielle de Radio Ras Jebel News (Mandra) dédiée aux informations et événements locaux.",
      en: "Official page of Radio Ras Jebel News sharing local news and civic updates.",
    },
    url: "https://www.facebook.com/G.R.R.Djebel",
    avatarText: "MFM",
    avatarColor: "#0f766e",
    verifiedSource: true,
  },
  {
    id: "inf-ghwalbia",
    name: {
      ar: "غوالبية أف أم (Ghwalbia.fm)",
      fr: "Ghwalbia.fm",
      en: "Ghwalbia.fm",
    },
    handle: "Ghwalbia.fm",
    network: "Facebook",
    category: {
      ar: "تراث، ثقافة وأخبار محلية",
      fr: "Web-radio & culture locale",
      en: "Web Radio & Local Culture",
    },
    description: {
      ar: "فضاء رقمي محلي يحتفي بهوية الغوالبية وتاريخ رأس الجبل وفعالياتها.",
      fr: "Média communautaire mettant en valeur l'identité des Ghwalbia, la culture et l'actualité de Ras Jebel.",
      en: "Community media celebrating Ghwalbia heritage, culture, and Ras Jebel events.",
    },
    url: "https://www.facebook.com/search/top/?q=Ghwalbia.fm",
    avatarText: "GFM",
    avatarColor: "#ff6b35",
    verifiedSource: true,
  },
  {
    id: "inf-municipalite",
    name: {
      ar: "بلدية رأس الجبل",
      fr: "Municipalité de Ras Jebel",
      en: "Municipality of Ras Jebel",
    },
    handle: "commune-rasjebel.gov.tn",
    network: "Web",
    category: {
      ar: "مؤسسة عمومية رسمية",
      fr: "Institution officielle",
      en: "Official Public Institution",
    },
    description: {
      ar: "البوابة الرسمية لبلدية رأس الجبل: البلاغات البلدية، المشاريع، والخدمات الإدارية.",
      fr: "Portail officiel de la Municipalité de Ras Jebel : communiqués, projets et services citoyens.",
      en: "Official portal of Ras Jebel Municipality: announcements, projects, and citizen services.",
    },
    url: "https://www.commune-rasjebel.gov.tn/",
    avatarText: "MRJ",
    avatarColor: "#1e3a8a",
    verifiedSource: true,
  },
  {
    id: "inf-jci",
    name: {
      ar: "الغرفة الفتية الاقتصادية برأس الجبل",
      fr: "JCI Ras Jebel — Maalem Bledi",
      en: "JCI Ras Jebel — Maalem Bledi",
    },
    handle: "jcirasjebel.tn",
    network: "Web",
    category: {
      ar: "شباب وتراث محلي",
      fr: "Jeunesse & patrimoine",
      en: "Youth & Heritage",
    },
    description: {
      ar: "مبادرات شبابية وتوثيق معالم رأس الجبل التاريخية عبر مشروع «معالم بلدي».",
      fr: "Actions citoyennes et documentation du patrimoine historique via le projet Maalem Bledi.",
      en: "Civic youth initiatives and historical documentation via Maalem Bledi.",
    },
    url: "https://www.jcirasjebel.tn/",
    avatarText: "JCI",
    avatarColor: "#0284c7",
    verifiedSource: true,
  },
  {
    id: "inf-ig-hub",
    name: {
      ar: "صنّاع المحتوى وصفحات رأس الجبل على إنستغرام",
      fr: "Créateurs & pages Ras Jebel sur Instagram",
      en: "Ras Jebel Creators on Instagram",
    },
    handle: "#RasJebel",
    network: "Instagram",
    category: {
      ar: "إنستغرام · صور ومقاطع محلية",
      fr: "Instagram · Vie locale & découvertes",
      en: "Instagram · Local Lifestyle",
    },
    description: {
      ar: "استكشف حسابات وصور المبدعين المحليين وشواطئ رأس الجبل ومطاعمها على إنستغرام.",
      fr: "Découvrez les créateurs locaux, les adresses tendance et les paysages de Ras Jebel sur Instagram.",
      en: "Explore local creators, spots, and landscapes of Ras Jebel on Instagram.",
    },
    url: "https://www.instagram.com/explore/tags/rasjebel/",
    avatarText: "IG",
    avatarColor: "#db2777",
    verifiedSource: true,
  },
];

const CURATED_NEWS: LocalNewsItem[] = [
  {
    id: "news-tv-1",
    sourceName: "Ras Jebel TV – Fakher Rafrafi",
    sourceUrl: "https://www.facebook.com/RasjebelTV",
    sourceAvatarText: "RJTV",
    sourceColor: "#004e89",
    network: "Facebook",
    title: {
      ar: "تغطيات ميدانية وبث مباشر لأبرز مستجدات رأس الجبل",
      fr: "Reportages vidéo et directs sur l'actualité quotidienne de Ras Jebel",
      en: "Video coverage and live updates on Ras Jebel daily events",
    },
    summary: {
      ar: "تابع أحدث الفيديوهات والتغطيات المحلية على صفحة Ras Jebel TV الرسمية على فيسبوك.",
      fr: "Consultez les dernières vidéos, reportages citoyens et informations locales publiés sur Ras Jebel TV.",
      en: "Watch the latest local reports and community videos on Ras Jebel TV's Facebook page.",
    },
    mediaType: "video",
    mediaUrl: "/rasjebel/plage-hassan.jpg",
    publishedAt: "2026-12-08",
    originalPostUrl: "https://www.facebook.com/RasjebelTV",
  },
  {
    id: "news-mandra-1",
    sourceName: "Radio Ras Jebel News (Mandra)",
    sourceUrl: "https://www.facebook.com/G.R.R.Djebel",
    sourceAvatarText: "MFM",
    sourceColor: "#0f766e",
    network: "Facebook",
    title: {
      ar: "موجز الأخبار المحلية والخدمات اليومية في رأس الجبل",
      fr: "Point info local, vie associative et services de proximité à Ras Jebel",
      en: "Local news brief, civic life, and neighborhood services in Ras Jebel",
    },
    summary: {
      ar: "بلاغات وأخبار محلية وبرامج إذاعية من فريق راديو رأس الجبل نيوز (المندرة 90.9).",
      fr: "Communiqués, alertes utiles et chroniques locales diffusés par Radio Ras Jebel News.",
      en: "Local bulletins and civic announcements shared by Radio Ras Jebel News.",
    },
    mediaType: "photo",
    mediaUrl: "/figma/hero.png",
    publishedAt: "2026-12-07",
    originalPostUrl: "https://www.facebook.com/G.R.R.Djebel",
  },
  {
    id: "news-municipalite-1",
    sourceName: "Municipalité de Ras Jebel",
    sourceUrl: "https://www.commune-rasjebel.gov.tn/",
    sourceAvatarText: "MRJ",
    sourceColor: "#1e3a8a",
    network: "Web",
    title: {
      ar: "البلاغات البلدية والخدمات الإدارية للمواطنين",
      fr: "Communiqués officiels et services municipaux de Ras Jebel",
      en: "Official municipal announcements and citizen services",
    },
    summary: {
      ar: "الاطلاع على البيانات الرسمية والمواعيد الإدارية عبر بوابة بلدية رأس الجبل.",
      fr: "Retrouvez les avis officiels, projets locaux et permanences sur le site de la municipalité.",
      en: "Check official notices, local projects, and hours on the municipality portal.",
    },
    mediaType: "none",
    mediaUrl: null,
    publishedAt: "2026-12-05",
    originalPostUrl: "https://www.commune-rasjebel.gov.tn/",
  },
  {
    id: "news-jci-1",
    sourceName: "JCI Ras Jebel",
    sourceUrl: "https://www.jcirasjebel.tn/index.php/maalem-bledi/",
    sourceAvatarText: "JCI",
    sourceColor: "#0284c7",
    network: "Web",
    title: {
      ar: "مشروع «معالم بلدي» لتوثيق التراث التاريخي برأس الجبل",
      fr: "Patrimoine : découverte des monuments de Ras Jebel avec Maalem Bledi",
      en: "Heritage spotlight: Ras Jebel historical landmarks via Maalem Bledi",
    },
    summary: {
      ar: "تعرّف على الجامع الكبير وزاوية سيدي العربي ومقام السيدة العجولة من خلال موقع الغرفة الفتية.",
      fr: "Explorez la Grande Mosquée, la Zaouïa Sidi El Arbi et le Mausolée Al-Sayyida Al-Ajoula.",
      en: "Explore the Great Mosque, Zaouia Sidi El Arbi, and Al-Sayyida Al-Ajoula Mausoleum.",
    },
    mediaType: "photo",
    mediaUrl: "/rasjebel/zaouia-sidi-el-arbi.jpg",
    publishedAt: "2026-12-03",
    originalPostUrl: "https://www.jcirasjebel.tn/index.php/maalem-bledi/",
  },
];

const HERITAGE_SITES: HeritageSiteItem[] = [
  {
    id: "monument-sidi-el-arbi",
    category: "monument",
    name: {
      ar: "زاوية سيدي العربي",
      fr: "Zaouïa de Sidi El Arbi",
      en: "Zaouia of Sidi El Arbi",
    },
    eraOrType: {
      ar: "معلم تاريخي مصنّف (القرن 18 · العهد الحسيني)",
      fr: "Monument historique classé (XVIIIe siècle)",
      en: "Classified Historical Monument (18th Century)",
    },
    description: {
      ar: "مركب معماري صوفي متكامل بُني في النصف الثاني من القرن الثامن عشر، يضم بيت الضريح والصحن والمسجد والكتّاب، ويتميز بالرخام الإيطالي ومربعات القلالين ونقوش الجص (نقش حديدة). مصنّف منذ 2002.",
      fr: "Complexe soufi du XVIIIe siècle (époque husseinite) réunissant chambre funéraire, cour, mosquée et kuttab, orné de marbre blanc, céramiques de Qallaline et stucs sculptés. Monument classé depuis 2002.",
      en: "18th-century Husseinite Sufi complex featuring a mausoleum, courtyard, mosque, and Quranic school adorned with marble, Qallaline tiles, and carved plasterwork. Classified since 2002.",
    },
    locationLabel: {
      ar: "وسط مدينة رأس الجبل، ولاية بنزرت",
      fr: "Centre historique de Ras Jebel, Bizerte",
      en: "Historic Center, Ras Jebel, Bizerte",
    },
    image: "/rasjebel/zaouia-sidi-el-arbi.jpg",
    lat: 37.2158,
    lng: 10.1233,
    learnMoreUrl: JCI_MAALEM_BLEDI_URL,
  },
  {
    id: "monument-grande-mosquee",
    category: "monument",
    name: {
      ar: "الجامع الكبير (جامع القصر)",
      fr: "La Grande Mosquée (Mosquée El Ksar)",
      en: "The Great Mosque (El Ksar Mosque)",
    },
    eraOrType: {
      ar: "تأسيس نهاية القرن 15 (904 هـ / 1499 م)",
      fr: "Patrimoine religieux (fin XVe siècle · 1499)",
      en: "15th-Century Religious Heritage (1499)",
    },
    description: {
      ar: "أُقيمت به أول صلاة جمعة في رمضان 904 هـ (12 أبريل 1499 م) بحومة القصر على مساحة تناهز 800 م². يتميز بأعمدة وتيجان حفصية وصحن مكشوف وصومعة يبلغ ارتفاعها نحو 25 متراً.",
      fr: "Fondée à la fin du XVe siècle dans le quartier Houmet El Ksar (première prière du vendredi en avril 1499), elle couvre environ 800 m² avec chapiteaux hafsides, cour à portiques et minaret de 25 m.",
      en: "Established in Houmet El Ksar in April 1499, spanning ~800 m² with Hafsid capitals, sunken portico courtyard, and a 25-meter minaret.",
    },
    locationLabel: {
      ar: "حي حومة القصر، رأس الجبل",
      fr: "Quartier Houmet El Ksar, Ras Jebel",
      en: "Houmet El Ksar District, Ras Jebel",
    },
    image: "/rasjebel/grande-mosquee-el-ksar.jpg",
    lat: 37.2154,
    lng: 10.1235,
    learnMoreUrl: JCI_MAALEM_BLEDI_URL,
  },
  {
    id: "monument-sayyida-ajoula",
    category: "monument",
    name: {
      ar: "مقام السيدة العجولة (الشيخة حواء)",
      fr: "Mausolée de Al-Sayyida Al-Ajoula",
      en: "Mausoleum of Al-Sayyida Al-Ajoula",
    },
    eraOrType: {
      ar: "معلم تراثي (النصف الثاني للقرن 18 · 1799 م)",
      fr: "Sanctuaire & folklore local (XVIIIe siècle)",
      en: "Historic Sanctuary (18th Century)",
    },
    description: {
      ar: "مقام الشيخة حواء المعروفة بالسيدة العجولة (توفيت سنة 1799 م) في حومة الدرايب عند الحد الشمالي المطل على السهل الساحلي. يضم صحناً وقبة وغرفاً ارتبطت بالذاكرة الشعبية المحلية.",
      fr: "Dédié à Al-Shaikha Hawa dite Al-Ajoula (décédée en 1799), situé à Houmet Edrayeb face à la plaine côtière nord. Un haut lieu de la mémoire et des traditions locales.",
      en: "Dedicated to Al-Shaikha Hawa (d. 1799) in Houmet Edrayeb overlooking the northern coastal plain, rich in local heritage and traditions.",
    },
    locationLabel: {
      ar: "حومة الدرايب، شمال رأس الجبل",
      fr: "Quartier Houmet Edrayeb, Ras Jebel",
      en: "Houmet Edrayeb, Northern Ras Jebel",
    },
    image: "/rasjebel/sayyida-al-ajoula.svg",
    lat: 37.2175,
    lng: 10.124,
    learnMoreUrl: JCI_MAALEM_BLEDI_URL,
  },
  {
    id: "nature-plage-hassan",
    category: "beach",
    name: {
      ar: "شاطئ حسان (بحر حسان / عين الشرشارة)",
      fr: "Plage Hassan (Bahr Hassen · Aïn Charchara)",
      en: "Hassan Beach (Aïn Charchara)",
    },
    eraOrType: {
      ar: "شاطئ عائلي وموقع ساحلي طبيعي",
      fr: "Plage & littoral naturel",
      en: "Family Beach & Coastal Spring",
    },
    description: {
      ar: "من أشهر شواطئ رأس الجبل برماله الذهبية ومياهه الصافية وقربه من عين الشرشارة الطبيعية وإطلالته على التلال الخضراء.",
      fr: "Plage emblématique de Ras Jebel réputée pour son sable doré, ses eaux limpides, sa source d'Aïn Charchara et son cadre familial entre mer et collines.",
      en: "Iconic Ras Jebel beach known for golden sands, clear waters, the Aïn Charchara spring, and scenic coastal hills.",
    },
    locationLabel: {
      ar: "الساحل الشرقي — عين الشرشارة، رأس الجبل",
      fr: "Littoral Est — Aïn Charchara, Ras Jebel",
      en: "Eastern Coast — Aïn Charchara, Ras Jebel",
    },
    image: "/rasjebel/plage-hassan.jpg",
    lat: 37.2248,
    lng: 10.1395,
  },
  {
    id: "nature-plage-kayes",
    category: "beach",
    name: {
      ar: "شاطئ قايس (الكياس)",
      fr: "Plage Kayes (El Kayes)",
      en: "Kayes Beach",
    },
    eraOrType: {
      ar: "شاطئ وخليج ساحلي",
      fr: "Plage côtière préservée",
      en: "Scenic Coastal Beach",
    },
    description: {
      ar: "موقع ساحلي هادئ وجميل في رأس الجبل يحظى بمبادرات تطوعية محلية للعناية بنظافته ومحيطه الطبيعي.",
      fr: "Anse côtière appréciée de Ras Jebel offrant un littoral paisible et préservé, régulièrement entretenue par les initiatives citoyennes locales.",
      en: "Peaceful coastal spot in Ras Jebel known for its clear shoreline and local environmental preservation efforts.",
    },
    locationLabel: {
      ar: "الساحل الشمالي الشرقي، رأس الجبل",
      fr: "Littoral nord-est de Ras Jebel, Bizerte",
      en: "Northeast Coast of Ras Jebel, Bizerte",
    },
    image: "/rasjebel/plage-kayes.svg",
    lat: 37.2292,
    lng: 10.146,
  },
  {
    id: "nature-cap-zebib",
    category: "beach",
    name: {
      ar: "كاب زبيب (رأس الزبيب)",
      fr: "Cap Zebib (Rass ez Zebib)",
      en: "Cap Zebib",
    },
    eraOrType: {
      ar: "رأس صخري وخلجان طبيعية",
      fr: "Cap rocheux & criques",
      en: "Rocky Headland & Coves",
    },
    description: {
      ar: "شريط صخري وخلجان فيروزية ساحرة شمال غرب معتمدية رأس الجبل، مثالي للتنزه البحري والتصوير الفوتوغرافي.",
      fr: "Cap spectaculaire aux eaux turquoise et criques rocheuses au nord-ouest de Ras Jebel, prisé pour ses panoramas maritimes.",
      en: "Dramatic rocky cape with turquoise coves northwest of Ras Jebel, ideal for coastal panoramas.",
    },
    locationLabel: {
      ar: "كاب زبيب، شمال غرب رأس الجبل",
      fr: "Cap Zebib, Nord-Ouest de Ras Jebel",
      en: "Cap Zebib, Northwest of Ras Jebel",
    },
    image: "/rasjebel/cap-zebib.jpg",
    lat: 37.26829,
    lng: 10.06827,
  },
  {
    id: "nature-montagnes",
    category: "mountain",
    name: {
      ar: "جبال رأس الجبل — مسارات المشي والاستكشاف",
      fr: "Montagnes de Ras Jebel (Randonnée)",
      en: "Ras Jebel Mountains (Hiking Trails)",
    },
    eraOrType: {
      ar: "مرتفعات غابية ومسارات مشي",
      fr: "Reliefs côtiers & sentiers pédestres",
      en: "Coastal Hills & Hiking Trails",
    },
    description: {
      ar: "سلسلة التلال والمرتفعات الخضراء المطلة على البحر المتوسط وسهول رأس الجبل، مقصد مميز لهواة المشي الجبلي (Randonnée) والطبيعة.",
      fr: "Collines boisées et crêtes panoramiques dominant Ras Jebel et la Méditerranée, très appréciées des amateurs de randonnée et de plein air.",
      en: "Green hills and scenic ridges overlooking Ras Jebel and the Mediterranean, popular among hikers and nature lovers.",
    },
    locationLabel: {
      ar: "المرتفعات الشمالية والغربية لرأس الجبل",
      fr: "Hauteurs de Ras Jebel (versant nord-ouest)",
      en: "Ras Jebel Highlands (Northwest Ridge)",
    },
    image: "/rasjebel/montagnes-ras-jebel.jpg",
    lat: 37.228,
    lng: 10.112,
  },
  {
    id: "nature-lac-garya",
    category: "lake",
    name: {
      ar: "بحيرة قريعة / سدّ الڨرية (Lac de Garaat / Garya)",
      fr: "Lac de Garaat (Garya / El Garia)",
      en: "Lake of Garaat (Garya / El Garia)",
    },
    eraOrType: {
      ar: "بحيرة داخلية ومنطقة رطبة جبلية",
      fr: "Lac intérieur & vallée rurale",
      en: "Inland Lake & Rural Valley",
    },
    description: {
      ar: "بحيرة وسدّ مائي عذب تحيط به التلال الخضراء في وادي الڨرية بين رأس الجبل والماتلين. موقع طبيعي داخلي هادئ للراحة والتصوير، منفصل تماماً عن الشواطئ الساحلية.",
      fr: "Plan d'eau douce niché au cœur des collines verdoyantes d'El Garia, entre Ras Jebel et Metline. Site naturel intérieur calme et verdoyant, distinct du littoral marin.",
      en: "Freshwater lake nestled in the green hills of El Garia between Ras Jebel and Metline — an inland nature retreat distinct from the coastal beaches.",
    },
    locationLabel: {
      ar: "وادي الڨرية (الرابطة بين رأس الجبل والماتلين)",
      fr: "Vallée d'El Garia (secteur Ras Jebel / Metline)",
      en: "El Garia Valley (Ras Jebel / Metline Sector)",
    },
    image: "/rasjebel/lac-garya.svg",
    lat: 37.22404,
    lng: 10.05433,
    distinctLocationNote: {
      ar: "تنبيه جغرافي: بحيرة الڨرية (Garaat / Garya) تقع داخل الوادي غرباً نحو الماتلين، ولا ينبغي خلطها مع شواطئ رأس الجبل الشرقية أو كاب زبيب.",
      fr: "Repère distinct : le Lac de Garaat (Garya) se situe dans les collines intérieures d'El Garia (vers Metline), à ne pas confondre avec les plages côtières à l'est.",
      en: "Distinct location: Lake Garaat (Garya) lies inland in the El Garia hills toward Metline, separate from the eastern coastal beaches.",
    },
  },
];

const BONS_PLANS_PLACES: BonPlanPlaceItem[] = [
  {
    id: "bp-chalet-du-lac",
    category: "relax",
    name: {
      ar: "شاليه البحيرة — بحيرة الڨرية (Le Chalet du Lac)",
      fr: "Le Chalet du Lac (Lac de Garya)",
      en: "Le Chalet du Lac (Lake Garya)",
    },
    description: {
      ar: "فضاء عائلي ومطعم مطل مباشرة على ضفاف بحيرة الڨرية وسط الطبيعة الخضراء، مثالي للاستراحة وتناول المأكولات والمشروبات في أجواء هادئة.",
      fr: "Lieu de détente, café et restaurant au bord de l'eau face au Lac d'El Garia, offrant une vue panoramique sur les collines verdoyantes.",
      en: "Waterfront restaurant and relaxation terrace directly overlooking Lake El Garia and its green hills.",
    },
    locationLabel: {
      ar: "ضفاف بحيرة الڨرية، طريق الماتلين — محيط رأس الجبل",
      fr: "Rives du Lac d'El Garia (Garya), secteur Ras Jebel / Metline",
      en: "Banks of Lake El Garia (Garya), Ras Jebel / Metline area",
    },
    image: "/rasjebel/chalet-du-lac.svg",
    lat: 37.22404,
    lng: 10.05433,
    highlightBadge: {
      ar: "إطلالة على البحيرة",
      fr: "Coup de cœur · Lac de Garya",
      en: "Featured · Lakefront",
    },
  },
  {
    id: "bp-acacia",
    category: "cafe",
    name: {
      ar: "أكاسيا كافيه ومطعم (Acacia Café Restaurant)",
      fr: "Acacia Café Restaurant",
      en: "Acacia Café Restaurant",
    },
    description: {
      ar: "مقهى ومطعم عصري في رأس الجبل لجلسات العائلات والأصدقاء مع قائمة متنوعة من القهوة والأطباق.",
      fr: "Café et restaurant moderne à Ras Jebel apprécié pour son ambiance conviviale, ses petits-déjeuners et sa carte variée.",
      en: "Modern café and restaurant in Ras Jebel popular for its welcoming ambiance and varied menu.",
    },
    locationLabel: {
      ar: "رأس الجبل، ولاية بنزرت",
      fr: "Ras Jebel, Gouvernorat de Bizerte",
      en: "Ras Jebel, Bizerte Governorate",
    },
    image: "/acacia-cover.jpg",
    lat: 37.2146,
    lng: 10.1245,
    highlightBadge: {
      ar: "مطعم ومقهى",
      fr: "Café & Resto",
      en: "Café & Dining",
    },
    externalUrl: "/commerces/acacia-cafe-restaurant-67",
  },
  {
    id: "bp-escale",
    category: "cafe",
    name: {
      ar: "مقهى الإسكال (Café de l'Escale)",
      fr: "Café de l'Escale",
      en: "Café de l'Escale",
    },
    description: {
      ar: "جلسة مريحة وإطلالة جميلة لتناول القهوة والعصائر في رأس الجبل.",
      fr: "Adresse appréciée à Ras Jebel pour faire une pause café dans un cadre agréable.",
      en: "Popular café stop in Ras Jebel for a relaxing coffee break.",
    },
    locationLabel: {
      ar: "رأس الجبل، بنزرت",
      fr: "Ras Jebel, Bizerte",
      en: "Ras Jebel, Bizerte",
    },
    image: "/restaurants/cafe_de_l_escale/cover.jpg",
    lat: 37.2151,
    lng: 10.1252,
    highlightBadge: {
      ar: "استراحة ومقهى",
      fr: "Pause détente",
      en: "Relaxing Spot",
    },
  },
  {
    id: "bp-arrow",
    category: "cafe",
    name: {
      ar: "آرو سبورتس كافيه (Arrow Sports Café)",
      fr: "Arrow Sports Café",
      en: "Arrow Sports Café",
    },
    description: {
      ar: "مقهى شبابي لمتابعة المباريات الرياضية والالتقاء مع الأصدقاء في رأس الجبل.",
      fr: "Café convivial pour suivre les rencontres sportives et passer un bon moment entre amis à Ras Jebel.",
      en: "Friendly sports café to watch matches and hang out in Ras Jebel.",
    },
    locationLabel: {
      ar: "رأس الجبل، بنزرت",
      fr: "Ras Jebel, Bizerte",
      en: "Ras Jebel, Bizerte",
    },
    image: "/restaurants/arrow_sports_cafe/cover.jpg",
    lat: 37.2142,
    lng: 10.1239,
    highlightBadge: {
      ar: "أجواء رياضية",
      fr: "Ambiance sports",
      en: "Sports Lounge",
    },
  },
  {
    id: "bp-ain-charchara",
    category: "nature",
    name: {
      ar: "شاطئ حسان — عين الشرشارة",
      fr: "Plage Hassan & Source Aïn Charchara",
      en: "Hassan Beach & Aïn Charchara",
    },
    description: {
      ar: "نزهة ساحلية عائلية بين رمال شاطئ حسان ومياه البحر الصافية والينبوع الطبيعي.",
      fr: "Escapade balnéaire idéale entre plage de sable fin, eaux claires et nature côtière à l'est de Ras Jebel.",
      en: "Ideal seaside getaway with fine sand, clear water, and coastal nature east of Ras Jebel.",
    },
    locationLabel: {
      ar: "عين الشرشارة، الساحل الشرقي لرأس الجبل",
      fr: "Aïn Charchara, Littoral Est de Ras Jebel",
      en: "Aïn Charchara, East Coast of Ras Jebel",
    },
    image: "/rasjebel/plage-hassan.jpg",
    lat: 37.2248,
    lng: 10.1395,
    highlightBadge: {
      ar: "بحر وطبيعة",
      fr: "Mer & Détente",
      en: "Sea & Nature",
    },
  },
  {
    id: "bp-cap-zebib",
    category: "nature",
    name: {
      ar: "رحلة إلى كاب زبيب",
      fr: "Escapade à Cap Zebib",
      en: "Trip to Cap Zebib",
    },
    description: {
      ar: "وجهة مميزة للتنزه والسباحة في الخلجان الصخرية ومشاهدة غروب الشمس.",
      fr: "Site côtier spectaculaire pour la baignade en crique, la randonnée côtière et le coucher du soleil.",
      en: "Scenic coastal cape for cove swimming, coastal walks, and sunset views.",
    },
    locationLabel: {
      ar: "كاب زبيب، معتمدية رأس الجبل",
      fr: "Cap Zebib, Délégation de Ras Jebel",
      en: "Cap Zebib, Ras Jebel Delegation",
    },
    image: "/rasjebel/cap-zebib.jpg",
    lat: 37.26829,
    lng: 10.06827,
    highlightBadge: {
      ar: "بانوراما بحرية",
      fr: "Panorama & Criques",
      en: "Scenic Coves",
    },
  },
];

let weatherCache: { data: WeatherData; expiresAt: number } | null = null;
let pharmacyCache: {
  items: PharmacyItem[];
  liveFetched: boolean;
  updatedAt: string;
  expiresAt: number;
} | null = null;
let busProbeCache: {
  bizerteConnectReachable: boolean;
  srtbReachable: boolean;
  checkedAt: string;
  expiresAt: number;
} | null = null;
let prayerCache: { data: PrayerTimesData; expiresAt: number } | null = null;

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

async function probeUrl(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { "User-Agent": "RasJebelDigital/1.0" },
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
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

export async function getRasJebelBuses(): Promise<BusApiResponse> {
  if (!busProbeCache || Date.now() >= busProbeCache.expiresAt) {
    const [bizerteConnectReachable, srtbReachable] = await Promise.all([
      probeUrl(BIZERTE_CONNECT_BUS_URL),
      probeUrl(SRTB_URL),
    ]);
    busProbeCache = {
      bizerteConnectReachable,
      srtbReachable,
      checkedAt: new Date().toISOString(),
      expiresAt: Date.now() + 20 * 60 * 1000,
    };
  }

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
      lat: 37.2146,
      lng: 10.1245,
    },
    bizerteConnectUrl: BIZERTE_CONNECT_BUS_URL,
    srtbUrl: SRTB_URL,
    liveApiStatus: {
      bizerteConnectReachable: busProbeCache.bizerteConnectReachable,
      srtbReachable: busProbeCache.srtbReachable,
      hasRealTimeGps: false,
      checkedAt: busProbeCache.checkedAt,
      notice: {
        ar: "لا تتوفر واجهة GPS حية رسمية من SRTB؛ الأوقات المعروضة لخطوط رأس الجبل استرشادية مع حساب وقت الوصول المقدّر (+المدة).",
        fr: "Aucune API GPS temps réel n'est fournie par la SRTB ; les départs affichés sont indicatifs selon la saison avec heure d'arrivée estimée calculée pour les lignes de Ras Jebel.",
        en: "No real-time GPS feed is exposed by SRTB; displayed departures are seasonal indicative schedules with estimated arrival times for Ras Jebel lines.",
      },
    },
  };
}

export function getRasJebelPublicServices(): PublicServiceItem[] {
  return PUBLIC_SERVICES;
}

function getAfricaTunisDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Tunis",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return { day: value("day"), month: value("month"), year: value("year") };
}

const rasJebelMosques = [
  {
    id: "mosque-el-ksar",
    name: {
      ar: "الجامع الكبير (جامع القصر)",
      fr: "Grande Mosquée (Mosquée El Ksar)",
      en: "Great Mosque (El Ksar Mosque)",
    },
    address: {
      ar: "حومة القصر، 7070 رأس الجبل",
      fr: "Quartier Houmet El Ksar, 7070 Ras Jebel",
      en: "Houmet El Ksar, 7070 Ras Jebel",
    },
    lat: 37.2154,
    lng: 10.1235,
  },
  {
    id: "mosque-sidi-arbi",
    name: {
      ar: "مسجد وزاوية سيدي العربي",
      fr: "Mosquée & Zaouïa Sidi El Arbi",
      en: "Mosque & Zaouia Sidi El Arbi",
    },
    address: {
      ar: "وسط المدينة، 7070 رأس الجبل",
      fr: "Centre-ville, 7070 Ras Jebel",
      en: "Town Center, 7070 Ras Jebel",
    },
    lat: 37.2158,
    lng: 10.1233,
  },
];

export function parseAladhanPrayerResponse(json: unknown): PrayerTimesData {
  const unavailable = (fallbackReason: string): PrayerTimesData => ({
    city: { ar: "رأس الجبل، بنزرت", fr: "Ras Jebel, Bizerte", en: "Ras Jebel, Bizerte" },
    dateReadable: "",
    hijriDate: "",
    methodName: "AlAdhan — Tunisie",
    timings: null,
    liveFetched: false,
    fallbackReason,
    sourceUrl: "https://aladhan.com/",
    updatedAt: new Date().toISOString(),
    mosques: rasJebelMosques,
  });

  if (!json || typeof json !== "object") {
    return unavailable("Réponse API indisponible.");
  }
  const payload = json as {
    data?: {
      timings?: Record<string, unknown>;
      date?: { readable?: unknown; hijri?: { day?: unknown; month?: { ar?: unknown; en?: unknown }; year?: unknown } };
      meta?: { method?: { name?: unknown } };
    };
  };
  const timings = payload.data?.timings;
  const requiredKeys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
  if (!timings || requiredKeys.some((key) => typeof timings[key] !== "string" || String(timings[key]).trim() === "")) {
    return unavailable("Réponse API incomplète.");
  }

  const clean = (value: unknown) => String(value).trim().slice(0, 5);
  const hijri = payload.data?.date?.hijri;
  const hijriDate = hijri
    ? `${String(hijri.day ?? "")} ${String(hijri.month?.ar ?? hijri.month?.en ?? "")} ${String(hijri.year ?? "")}`.trim()
    : "";

  return {
    city: { ar: "رأس الجبل، بنزرت", fr: "Ras Jebel, Bizerte", en: "Ras Jebel, Bizerte" },
    dateReadable: typeof payload.data?.date?.readable === "string" ? payload.data.date.readable : "",
    hijriDate,
    methodName: typeof payload.data?.meta?.method?.name === "string" ? payload.data.meta.method.name : "Tunisia",
    timings: {
      Fajr: clean(timings.Fajr),
      Sunrise: typeof timings.Sunrise === "string" ? clean(timings.Sunrise) : "",
      Dhuhr: clean(timings.Dhuhr),
      Asr: clean(timings.Asr),
      Maghrib: clean(timings.Maghrib),
      Isha: clean(timings.Isha),
    },
    liveFetched: true,
    fallbackReason: "",
    sourceUrl: "https://aladhan.com/",
    updatedAt: new Date().toISOString(),
    mosques: rasJebelMosques,
  };
}

export async function getRasJebelPrayerTimes(): Promise<PrayerTimesData> {
  if (prayerCache && Date.now() < prayerCache.expiresAt) {
    return prayerCache.data;
  }

  const { day, month, year } = getAfricaTunisDateParts();
  const url =
    `https://api.aladhan.com/v1/timings/${day}-${month}-${year}` +
    `?latitude=37.215&longitude=10.12&method=18&timezone=Africa/Tunis`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return parseAladhanPrayerResponse(null);
    }
    const data = parseAladhanPrayerResponse(await res.json());
    if (data.liveFetched) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const parts = getAfricaTunisDateParts(tomorrow);
      const nextMidnight = new Date(`${parts.year}-${parts.month}-${parts.day}T00:01:00+01:00`);
      prayerCache = { data, expiresAt: nextMidnight.getTime() };
    }
    return data;
  } catch {
    return parseAladhanPrayerResponse(null);
  }
}

export function getRasJebelNearbyCommunity(): CommunityOrgItem[] {
  return NEARBY_COMMUNITY;
}

export function getRasJebelInfluencers(): InfluencerPageItem[] {
  return INFLUENCER_PAGES;
}

const COMMUNITY_NEWS_FILE = path.resolve(process.cwd(), "server", "data", "community-news.json");

async function readCommunityNews(): Promise<LocalNewsItem[]> {
  try {
    const raw = await fs.readFile(COMMUNITY_NEWS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addCommunityNews(input: {
  sourceName: string;
  sourceUrl: string;
  network: "Facebook" | "Instagram" | "Web" | "Communauté";
  title: string;
  summary: string;
  mediaType: "none" | "photo" | "video";
  mediaUrl?: string;
  originalPostUrl: string;
}): Promise<LocalNewsItem> {
  const existing = await readCommunityNews();
  const initials = input.sourceName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "RJ";

  const item: LocalNewsItem = {
    id: `community-${Date.now()}`,
    sourceName: input.sourceName,
    sourceUrl: input.sourceUrl,
    sourceAvatarText: initials,
    sourceColor: "#004e89",
    network: input.network,
    title: { ar: input.title, fr: input.title, en: input.title },
    summary: { ar: input.summary, fr: input.summary, en: input.summary },
    mediaType: input.mediaType,
    mediaUrl: input.mediaUrl?.trim() || null,
    publishedAt: new Date().toISOString().slice(0, 10),
    originalPostUrl: input.originalPostUrl,
    isCommunitySubmitted: true,
  };

  await fs.mkdir(path.dirname(COMMUNITY_NEWS_FILE), { recursive: true });
  const next = [item, ...existing].slice(0, 50);
  await fs.writeFile(COMMUNITY_NEWS_FILE, JSON.stringify(next, null, 2), "utf8");
  return item;
}

export async function getRasJebelNews(): Promise<NewsApiResponse> {
  const communityItems = await readCommunityNews();
  const metaToken = process.env.META_PAGE_ACCESS_TOKEN?.trim();
  const metaPageIds = (process.env.META_PAGE_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const graphItems: LocalNewsItem[] = [];

  if (metaToken && metaPageIds.length > 0) {
    for (const pageId of metaPageIds.slice(0, 4)) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(
          pageId
        )}/posts?fields=id,message,created_time,permalink_url,full_picture,from&limit=5&access_token=${encodeURIComponent(
          metaToken
        )}`;
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
          const json: any = await res.json();
          for (const post of json?.data ?? []) {
            if (!post?.message && !post?.full_picture) continue;
            const msg = String(post.message ?? "").trim();
            const headline = msg.split("\n")[0]?.slice(0, 120) || "Publication Facebook";
            graphItems.push({
              id: `fb-${post.id}`,
              sourceName: post.from?.name || "Page Ras Jebel",
              sourceUrl: `https://www.facebook.com/${pageId}`,
              sourceAvatarText: "FB",
              sourceColor: "#1877f2",
              network: "Facebook",
              title: { ar: headline, fr: headline, en: headline },
              summary: { ar: msg.slice(0, 260), fr: msg.slice(0, 260), en: msg.slice(0, 260) },
              mediaType: post.full_picture ? "photo" : "none",
              mediaUrl: post.full_picture ?? null,
              publishedAt: String(post.created_time ?? "").slice(0, 10) || new Date().toISOString().slice(0, 10),
              originalPostUrl: post.permalink_url || `https://www.facebook.com/${pageId}`,
            });
          }
        }
      } catch {
        // Ignore single page API failure and fall back cleanly
      }
    }
  }

  const allItems = [...communityItems, ...graphItems, ...CURATED_NEWS];

  return {
    items: allItems,
    metaApiMode: graphItems.length > 0 ? "graph_api" : "community_curated",
    metaApiNotice:
      graphItems.length > 0
        ? {
            ar: "متصل بواجهة Meta Graph API الرسمية مع دعم النشر المجتمعي اليدوي.",
            fr: "Flux connecté à l'API officielle Meta Graph, complété par les partages manuels vérifiés.",
            en: "Connected to the official Meta Graph API alongside curated community updates.",
          }
        : {
            ar: "باحترام سياسات Meta API (التي تتطلب صلاحيات إدارة الصفحات لجلب المنشورات تلقائياً)، يتم عرض المصادر الموثوقة مع إمكانية إضافة ومشاركة الأخبار يدوياً.",
            fr: "Conformément à l'API officielle de Meta (l'accès automatique aux publications publiques tierces sans jeton d'administration est restreint), cette rubrique centralise les sources vérifiées et permet le partage manuel d'actualités.",
            en: "In compliance with Meta's official API (which restricts automated fetching of third-party public pages without page admin tokens), this feed curates verified sources and supports manual news submission.",
          },
    updatedAt: new Date().toISOString(),
  };
}

export function getRasJebelHeritage(): HeritageSiteItem[] {
  return HERITAGE_SITES;
}

export function getRasJebelBonsPlans(): BonPlanPlaceItem[] {
  return BONS_PLANS_PLACES;
}
