export interface LocalizedText {
  ar: string;
  fr: string;
  en: string;
}

export interface BusStop {
  id: string;
  name: LocalizedText;
  address: LocalizedText;
  lat: number;
  lng: number;
  offsetMin: number;
}

export interface BusRouteItem {
  id: string;
  lineCode: string;
  badgeColor: string;
  type: "local" | "regional" | "intercity";
  servesRasJebel: boolean;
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
  returnNote: LocalizedText;
  stops: BusStop[];
  noteAr: string;
  noteFr: string;
  noteEn: string;
  scheduleFrequencyNote: LocalizedText;
}

export interface BusApiResponse {
  items: BusRouteItem[];
  agency: {
    nameAr: string;
    nameFr: string;
    nameEn: string;
    addressAr: string;
    addressFr: string;
    addressEn: string;
    phone: string;
    lat: number;
    lng: number;
  };
  bizerteConnectUrl: string;
  srtbUrl: string;
  liveApiStatus: {
    bizerteConnectReachable: boolean;
    srtbReachable: boolean;
    hasRealTimeGps: boolean;
    checkedAt: string;
    notice: LocalizedText;
  };
}

export interface PublicServiceItem {
  id: string;
  category: "administration" | "health" | "utilities" | "postal" | "transport" | "emergency";
  name: LocalizedText;
  description: LocalizedText;
  address: LocalizedText;
  phone: string | null;
  phoneAlt?: string | null;
  hours: LocalizedText;
  website?: string | null;
  lat: number;
  lng: number;
  verified: boolean;
}

export interface PrayerTimesData {
  city: LocalizedText;
  dateReadable: string;
  hijriDate: string;
  methodName: string;
  timings: {
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Maghrib: string;
    Isha: string;
  } | null;
  liveFetched: boolean;
  fallbackReason: string;
  sourceUrl: string;
  updatedAt: string;
  mosques: Array<{
    id: string;
    name: LocalizedText;
    address: LocalizedText;
    lat: number;
    lng: number;
  }>;
}

export interface CommunityOrgItem {
  id: string;
  kind: "radio" | "association";
  categoryLabel: LocalizedText;
  name: LocalizedText;
  shortTag: string;
  description: LocalizedText;
  phone: string | null;
  phoneNote?: LocalizedText;
  email?: string | null;
  address: LocalizedText;
  lat: number;
  lng: number;
  facebookUrl?: string | null;
  websiteUrl?: string | null;
  logoText: string;
  logoColor: string;
  coverImage: string;
  verified: boolean;
}

export interface InfluencerPageItem {
  id: string;
  name: LocalizedText;
  handle: string;
  network: "Facebook" | "Instagram" | "Web" | "YouTube";
  category: LocalizedText;
  description: LocalizedText;
  url: string;
  avatarText: string;
  avatarColor: string;
  verifiedSource: boolean;
}

export interface LocalNewsItem {
  id: string;
  sourceName: string;
  sourceUrl: string;
  sourceAvatarText: string;
  sourceColor: string;
  network: "Facebook" | "Instagram" | "Web" | "Communauté";
  title: LocalizedText;
  summary: LocalizedText;
  category?: string | null;
  location?: string | null;
  mediaType: "none" | "photo" | "video";
  mediaUrl?: string | null;
  publishedAt: string;
  originalPostUrl: string;
  isCommunitySubmitted?: boolean;
}

export interface NewsApiResponse {
  items: LocalNewsItem[];
  metaApiMode: "graph_api" | "community_curated";
  metaApiNotice: LocalizedText;
  updatedAt: string;
}

export interface HeritageSiteItem {
  id: string;
  category: "monument" | "beach" | "mountain" | "lake";
  name: LocalizedText;
  eraOrType: LocalizedText;
  description: LocalizedText;
  locationLabel: LocalizedText;
  image: string;
  lat: number;
  lng: number;
  learnMoreUrl?: string | null;
  distinctLocationNote?: LocalizedText;
}

export interface BonPlanPlaceItem {
  id: string;
  category: "relax" | "nature" | "cafe" | "culture";
  name: LocalizedText;
  description: LocalizedText;
  locationLabel: LocalizedText;
  image: string;
  lat: number;
  lng: number;
  phone?: string | null;
  highlightBadge: LocalizedText;
  externalUrl?: string | null;
}
