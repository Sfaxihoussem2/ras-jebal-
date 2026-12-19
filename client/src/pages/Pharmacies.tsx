import {
  AlertCircle,
  Clock,
  CloudSun,
  Droplets,
  ExternalLink,
  MapPin,
  Moon,
  Phone,
  Pill,
  Search,
  Sun,
  Wind,
} from "lucide-react";
import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { PracticalNotice } from "./directory/shared";
import { buildGoogleMapsDirectionsUrl } from "@shared/maps";

type FilterType = "all" | "garde" | "nuit" | "jour";

export default function Pharmacies() {
  const { locale, setLocale, t } = useLocale();
  const [filter, setFilter] = useState<FilterType>("all");
  const [q, setQ] = useState("");

  const pharmaciesQuery = trpc.catalog.pharmacies.useQuery();
  const weatherQuery = trpc.catalog.weather.useQuery();

  const items = pharmaciesQuery.data?.items ?? [];
  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filter !== "all" && item.type !== filter) return false;
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return (
        item.nameAr.toLowerCase().includes(needle) ||
        item.nameFr.toLowerCase().includes(needle) ||
        item.addressAr.toLowerCase().includes(needle) ||
        item.addressFr.toLowerCase().includes(needle)
      );
    });
  }, [items, filter, q]);

  const weather = weatherQuery.data;

  const badgeForType = (type: "garde" | "nuit" | "jour") => {
    if (type === "nuit") {
      return {
        label: t.pharmaciesNight,
        cls: "bg-[#0c1514] text-[#fcb07e]",
        icon: <Moon size={13} />,
      };
    }
    if (type === "garde") {
      return {
        label: t.pharmaciesGarde,
        cls: "bg-[#ff6b35] text-white",
        icon: <Pill size={13} />,
      };
    }
    return {
      label: t.pharmaciesDay,
      cls: "bg-[#004e89] text-white",
      icon: <Sun size={13} />,
    };
  };

  return (
    <div className="min-h-screen bg-white text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      <PracticalNotice kind="pharmacyGuards" />
      <main className="py-12 lg:py-16">
        <div className="container flex flex-col gap-10">
          {/* Header Zone */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#dee2d6] pb-10">
            <div className="max-w-3xl">
              <span className="inline-flex items-center px-[16px] py-[6px] mb-4 rounded-full border border-[#0c1514] text-[13px] font-medium text-[#0c1514]">
                {t.pharmaciesEyebrow}
              </span>
              <h1 className="text-4xl font-extrabold tracking-tight text-[#0c1514] md:text-5xl lg:text-[54px] leading-tight">
                {t.pharmaciesTitle}
              </h1>
              <p className="mt-4 text-base leading-7 text-[#5e6670]">{t.pharmaciesSubtitle}</p>
            </div>

            {/* External official sources (Med.tn & BizerteConnect) */}
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href={
                  pharmaciesQuery.data?.medTnUrl ??
                  "https://www.med.tn/pharmacie/garde/bizerte/ras-jebel"
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-[46px] px-5 rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-sm"
              >
                <span>{t.pharmaciesSourceMed}</span>
                <ExternalLink size={15} />
              </a>
              <a
                href={
                  pharmaciesQuery.data?.bizerteConnectUrl ??
                  "https://bizerteconnect.com/pharmacies"
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-[46px] px-5 rounded-full border border-[#0c1514] bg-white hover:bg-[#f3f8f2] transition-colors text-[#0c1514] font-bold text-sm"
              >
                <span>{t.pharmaciesSourceBc}</span>
                <ExternalLink size={15} />
              </a>
            </div>
          </div>

          {/* Live Ras Jebel Weather Strip + Emergency Info */}
          <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <div className="rounded-[20px] border border-[#dee2d6] bg-[#f3f8f2] p-6 flex items-start gap-4">
              <span className="size-[44px] rounded-[12px] bg-[#ff6b35] text-white grid place-items-center shrink-0">
                <AlertCircle size={20} />
              </span>
              <div className="flex flex-col gap-1">
                <strong className="text-sm font-bold text-[#0c1514]">
                  {locale === "ar" ? "تنبيه المناوبة" : locale === "fr" ? "Info garde" : "Duty notice"}
                </strong>
                <p className="text-sm leading-6 text-[#5e6670]">{t.pharmaciesEmergency}</p>
              </div>
            </div>

            <a
              href={
                weather?.sourceUrl ??
                "https://www.lachainemeteo.com/meteo-tunisie/ville-45693/previsions-meteo-ras-jebel-aujourdhui"
              }
              target="_blank"
              rel="noreferrer"
              className="rounded-[20px] bg-[#0c1514] text-white p-6 flex items-center justify-between gap-4 hover:bg-[#142322] transition-colors"
            >
              <div className="flex items-center gap-4">
                <span className="size-[52px] rounded-[14px] bg-white/10 border border-white/15 grid place-items-center text-[#fcb07e] shrink-0">
                  <CloudSun size={26} />
                </span>
                <div>
                  <span className="text-xs text-[#fcb07e] font-bold block">{t.weatherTitle}</span>
                  <strong className="text-2xl font-extrabold font-['Inter',sans-serif] flex items-center gap-2">
                    <span>{weather ? `${weather.temperature}°C` : "17°C"}</span>
                    <span className="text-sm font-medium text-white/80 font-['Noto_Sans_Arabic','Inter',sans-serif]">
                      {weather
                        ? locale === "ar"
                          ? weather.conditionAr
                          : locale === "fr"
                            ? weather.conditionFr
                            : weather.conditionEn
                        : t.weatherCity}
                    </span>
                  </strong>
                  <div className="mt-1 flex items-center gap-3 text-xs text-white/70">
                    <span className="inline-flex items-center gap-1">
                      <Droplets size={12} /> {t.weatherHumidity}: {weather?.humidity ?? 68}%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wind size={12} /> {t.weatherWind}: {weather?.windSpeed ?? 14} km/h
                    </span>
                  </div>
                </div>
              </div>
              <ExternalLink size={16} className="text-white/60 shrink-0" />
            </a>
          </div>

          {/* Search & Filter Tabs */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5" role="tablist">
              {(
                [
                  ["all", t.pharmaciesAll],
                  ["garde", t.pharmaciesGarde],
                  ["nuit", t.pharmaciesNight],
                  ["jour", t.pharmaciesDay],
                ] as const
              ).map(([key, label]) => {
                const active = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(key)}
                    className={`h-[44px] px-5 rounded-full border font-bold text-sm transition-colors cursor-pointer ${
                      active
                        ? "bg-[#004e89] border-[#004e89] text-white"
                        : "bg-white border-[#0c1514] text-[#0c1514] hover:bg-[#f3f8f2]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-[320px]">
              <Search
                size={16}
                className="absolute start-3.5 top-1/2 -translate-y-1/2 text-[#5e6670]"
              />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.pharmaciesSearch}
                className="w-full h-[44px] rounded-full border border-[#dee2d6] bg-[#f3f8f2] ps-10 pe-4 text-sm text-[#0c1514] outline-none focus:border-[#004e89] focus:bg-white"
              />
            </div>
          </div>

          {/* Pharmacies Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((ph) => {
              const badge = badgeForType(ph.type);
              const name = locale === "ar" ? ph.nameAr : ph.nameFr;
              const secondaryName = locale === "ar" ? ph.nameFr : ph.nameAr;
              const address = locale === "ar" ? ph.addressAr : ph.addressFr;
              const hours = locale === "ar" ? ph.hoursAr : ph.hoursFr;
              const mapsHref = buildGoogleMapsDirectionsUrl({
                lat: ph.lat,
                lng: ph.lng,
                query: `${ph.nameFr}, ${ph.addressFr}`,
              });

              return (
                <article
                  key={ph.id}
                  className="bg-white border border-[#dee2d6] rounded-[20px] p-6 shadow-[0_8px_24px_rgba(13,20,20,0.05)] flex flex-col gap-4 transition-transform duration-200 hover:-translate-y-1"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${badge.cls}`}
                    >
                      {badge.icon}
                      <span>{badge.label}</span>
                    </span>
                    <span className="size-[42px] rounded-[12px] bg-[#f3f8f2] text-[#004e89] grid place-items-center shrink-0">
                      <Pill size={20} />
                    </span>
                  </div>

                  <div>
                    <h2 className="font-bold text-[20px] leading-snug text-[#0c1514]">{name}</h2>
                    <p className="mt-0.5 text-xs font-medium text-[#5e6670]">{secondaryName}</p>
                  </div>

                  <div className="flex flex-col gap-2 text-sm text-[#5e6670]">
                    <div className="flex items-start gap-2">
                      <MapPin size={15} className="text-[#ff6b35] shrink-0 mt-0.5" />
                      <span>{address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={15} className="text-[#004e89] shrink-0" />
                      <span>{hours}</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-3 flex items-center gap-2">
                    <a
                      href={`tel:${ph.phone.replace(/\s+/g, "")}`}
                      className="flex-1 h-[44px] rounded-[12px] bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <Phone size={15} />
                      <span>{t.pharmaciesCall}</span>
                    </a>
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noreferrer"
                      className="h-[44px] px-4 rounded-[12px] border border-[#dee2d6] bg-[#f3f8f2] hover:border-[#004e89] transition-colors text-[#0c1514] font-bold text-sm flex items-center justify-center gap-1.5"
                    >
                      <MapPin size={15} />
                      <span>{t.pharmaciesMap}</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </main>

      <Footer t={t} locale={locale} />
    </div>
  );
}
