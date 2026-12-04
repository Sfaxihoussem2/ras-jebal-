import {
  AlertCircle,
  Bus,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Search,
  Snowflake,
  Sun,
} from "lucide-react";
import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Footer, Header, useLocale } from "@/components/marketplace";

type RouteTypeFilter = "all" | "local" | "regional" | "intercity";
type SeasonFilter = "winter" | "summer";

export default function Buses() {
  const { locale, setLocale, t } = useLocale();
  const [typeFilter, setTypeFilter] = useState<RouteTypeFilter>("all");
  const [season, setSeason] = useState<SeasonFilter>("winter");
  const [q, setQ] = useState("");

  const busesQuery = trpc.catalog.buses.useQuery();
  const items = busesQuery.data?.items ?? [];
  const agency = busesQuery.data?.agency;

  const filtered = useMemo(() => {
    return items.filter((route) => {
      if (typeFilter !== "all" && route.type !== typeFilter) return false;
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return (
        route.destinationAr.toLowerCase().includes(needle) ||
        route.destinationFr.toLowerCase().includes(needle) ||
        route.destinationEn.toLowerCase().includes(needle) ||
        route.viaAr.toLowerCase().includes(needle) ||
        route.viaFr.toLowerCase().includes(needle) ||
        route.lineCode.toLowerCase().includes(needle)
      );
    });
  }, [items, typeFilter, q]);

  const badgeForType = (type: "local" | "regional" | "intercity") => {
    if (type === "intercity") {
      return { label: t.busesIntercity, cls: "bg-[#0c1514] text-[#fcb07e]" };
    }
    if (type === "regional") {
      return { label: t.busesRegional, cls: "bg-[#004e89] text-white" };
    }
    return { label: t.busesLocal, cls: "bg-[#ff6b35] text-white" };
  };

  return (
    <div className="min-h-screen bg-white text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      <main className="py-12 lg:py-16">
        <div className="container flex flex-col gap-10">
          {/* Header Zone */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#dee2d6] pb-10">
            <div className="max-w-3xl">
              <span className="inline-flex items-center px-[16px] py-[6px] mb-4 rounded-full border border-[#0c1514] text-[13px] font-medium text-[#0c1514]">
                {t.busesEyebrow}
              </span>
              <h1 className="text-4xl font-extrabold tracking-tight text-[#0c1514] md:text-5xl lg:text-[54px] leading-tight">
                {t.busesTitle}
              </h1>
              <p className="mt-4 text-base leading-7 text-[#5e6670]">{t.busesSubtitle}</p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href={busesQuery.data?.bizerteConnectUrl ?? "https://bizerteconnect.com/"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-[46px] px-5 rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white font-bold text-sm"
              >
                <span>{t.busesSourceBc}</span>
                <ExternalLink size={15} />
              </a>
              <a
                href={busesQuery.data?.srtbUrl ?? "https://www.srtbizerte.com.tn"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-[46px] px-5 rounded-full border border-[#0c1514] bg-white hover:bg-[#f3f8f2] transition-colors text-[#0c1514] font-bold text-sm"
              >
                <span>{t.busesSourceSrtb}</span>
                <ExternalLink size={15} />
              </a>
            </div>
          </div>

          {/* Agency Card + Notice */}
          <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
            <div className="rounded-[20px] border border-[#dee2d6] bg-[#f3f8f2] p-6 flex items-start gap-4">
              <span className="size-[44px] rounded-[12px] bg-[#ff6b35] text-white grid place-items-center shrink-0">
                <AlertCircle size={20} />
              </span>
              <div className="flex flex-col gap-1">
                <strong className="text-sm font-bold text-[#0c1514]">
                  {locale === "ar" ? "تنبيه التوقيت" : locale === "fr" ? "Info horaires" : "Schedule note"}
                </strong>
                <p className="text-sm leading-6 text-[#5e6670]">{t.busesNotice}</p>
              </div>
            </div>

            <div className="rounded-[20px] bg-[#0c1514] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <span className="size-[48px] rounded-[14px] bg-white/10 border border-white/15 grid place-items-center text-[#fcb07e] shrink-0">
                  <Bus size={24} />
                </span>
                <div>
                  <strong className="block text-sm font-bold text-[#fcb07e]">
                    {agency
                      ? locale === "ar"
                        ? agency.nameAr
                        : locale === "fr"
                          ? agency.nameFr
                          : agency.nameEn
                      : "SRTB Ras Jebel"}
                  </strong>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-white/75">
                    <MapPin size={12} />
                    {agency
                      ? locale === "ar"
                        ? agency.addressAr
                        : agency.addressFr
                      : "Avenue Habib Bourguiba, Ras Jebel"}
                  </span>
                </div>
              </div>
              <a
                href={`tel:${(agency?.phone ?? "+21672447015").replace(/\s+/g, "")}`}
                className="inline-flex items-center justify-center gap-2 h-[42px] px-4 rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors text-white text-xs font-bold shrink-0"
              >
                <Phone size={14} />
                <span>{t.busesCallAgency}</span>
              </a>
            </div>
          </div>

          {/* Filter Tabs + Season Toggle + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5" role="tablist">
              {(
                [
                  ["all", t.busesAll],
                  ["local", t.busesLocal],
                  ["regional", t.busesRegional],
                  ["intercity", t.busesIntercity],
                ] as const
              ).map(([key, label]) => {
                const active = typeFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTypeFilter(key)}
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

            <div className="flex flex-wrap items-center gap-3">
              {/* Season Switcher */}
              <div className="inline-flex items-center rounded-full border border-[#dee2d6] bg-[#f3f8f2] p-1">
                <button
                  type="button"
                  onClick={() => setSeason("winter")}
                  className={`inline-flex items-center gap-1.5 h-[36px] px-4 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    season === "winter" ? "bg-[#0c1514] text-white" : "text-[#5e6670]"
                  }`}
                >
                  <Snowflake size={13} />
                  <span>{t.busesSeasonWinter}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSeason("summer")}
                  className={`inline-flex items-center gap-1.5 h-[36px] px-4 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    season === "summer" ? "bg-[#ff6b35] text-white" : "text-[#5e6670]"
                  }`}
                >
                  <Sun size={13} />
                  <span>{t.busesSeasonSummer}</span>
                </button>
              </div>

              {/* Search */}
              <div className="relative w-full sm:w-[270px]">
                <Search
                  size={16}
                  className="absolute start-3.5 top-1/2 -translate-y-1/2 text-[#5e6670]"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t.busesSearch}
                  className="w-full h-[44px] rounded-full border border-[#dee2d6] bg-[#f3f8f2] ps-10 pe-4 text-sm text-[#0c1514] outline-none focus:border-[#004e89] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Bus Routes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((route) => {
              const badge = badgeForType(route.type);
              const origin =
                locale === "ar"
                  ? route.originAr
                  : locale === "fr"
                    ? route.originFr
                    : route.originEn;
              const dest =
                locale === "ar"
                  ? route.destinationAr
                  : locale === "fr"
                    ? route.destinationFr
                    : route.destinationEn;
              const via =
                locale === "ar" ? route.viaAr : locale === "fr" ? route.viaFr : route.viaEn;
              const note =
                locale === "ar" ? route.noteAr : locale === "fr" ? route.noteFr : route.noteEn;
              const times =
                season === "winter" ? route.departuresWinter : route.departuresSummer;

              return (
                <article
                  key={route.id}
                  className="bg-white border border-[#dee2d6] rounded-[20px] p-6 shadow-[0_8px_24px_rgba(13,20,20,0.05)] flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-['Inter',sans-serif] text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#f3f8f2] border border-[#dee2d6] text-[#0c1514]">
                        {route.lineCode}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#004e89]">{route.operator}</span>
                  </div>

                  <div>
                    <h2 className="font-bold text-[20px] leading-snug text-[#0c1514]">
                      {origin} ↔ {dest}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[#5e6670]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} className="text-[#ff6b35]" /> {via}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} className="text-[#004e89]" /> {t.busesDuration}:{" "}
                        {route.durationMin} {t.busesMinutes}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-[#5e6670] mb-2">{t.busesDepartures}</p>
                    <div className="flex flex-wrap gap-2">
                      {times.map((time) => (
                        <span
                          key={time}
                          className="font-['Inter',sans-serif] text-xs font-bold px-3 py-1.5 rounded-[10px] bg-[#f3f8f2] border border-[#dee2d6] text-[#0c1514]"
                        >
                          {time}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="mt-auto pt-2 text-xs text-[#5e6670] border-t border-[#dee2d6]">
                    {note}
                  </p>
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
