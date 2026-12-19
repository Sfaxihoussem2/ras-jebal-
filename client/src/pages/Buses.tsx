import {
  AlertCircle,
  ArrowLeftRight,
  Bus,
  Clock,
  ExternalLink,
  Info,
  MapPin,
  Phone,
  Search,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { PracticalNotice } from "./directory/shared";
import { GoogleMapsButton } from "@/components/GoogleMapsButton";

type RouteTypeFilter = "all" | "local" | "regional" | "intercity";
type SeasonFilter = "winter" | "summer";

function addMinutesToTime(hhmm: string, minutesToAdd: number): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return "—";
  const total = (h * 60 + m + minutesToAdd) % (24 * 60);
  const outH = Math.floor(total / 60);
  const outM = total % 60;
  return `${String(outH).padStart(2, "0")}:${String(outM).padStart(2, "0")}`;
}

function getTunisNowMinutes(): number {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Tunis",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    return h * 60 + m;
  } catch {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
}

function parseHHMM(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function Buses() {
  const { locale, setLocale, t } = useLocale();
  const [typeFilter, setTypeFilter] = useState<RouteTypeFilter>("all");
  const [originFilter, setOriginFilter] = useState<string>("all");
  const [destinationFilter, setDestinationFilter] = useState<string>("all");
  const [season, setSeason] = useState<SeasonFilter>("winter");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [isReturn, setIsReturn] = useState(false);

  const busesQuery = trpc.catalog.buses.useQuery();
  const items = busesQuery.data?.items ?? [];
  const agency = busesQuery.data?.agency;
  const liveStatus = busesQuery.data?.liveApiStatus;

  const uniqueOrigins = useMemo(() => {
    const set = new Set<string>();
    items.forEach((r) => set.add(locale === "ar" ? r.originAr : locale === "fr" ? r.originFr : r.originEn));
    return Array.from(set);
  }, [items, locale]);

  const uniqueDestinations = useMemo(() => {
    const set = new Set<string>();
    items.forEach((r) =>
      set.add(locale === "ar" ? r.destinationAr : locale === "fr" ? r.destinationFr : r.destinationEn)
    );
    return Array.from(set);
  }, [items, locale]);

  const filtered = useMemo(() => {
    return items.filter((route) => {
      if (typeFilter !== "all" && route.type !== typeFilter) return false;
      const originLabel =
        locale === "ar" ? route.originAr : locale === "fr" ? route.originFr : route.originEn;
      const destLabel =
        locale === "ar"
          ? route.destinationAr
          : locale === "fr"
            ? route.destinationFr
            : route.destinationEn;
      if (originFilter !== "all" && originLabel !== originFilter) return false;
      if (destinationFilter !== "all" && destLabel !== destinationFilter) return false;
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return (
        route.destinationAr.toLowerCase().includes(needle) ||
        route.destinationFr.toLowerCase().includes(needle) ||
        route.destinationEn.toLowerCase().includes(needle) ||
        route.originFr.toLowerCase().includes(needle) ||
        route.viaAr.toLowerCase().includes(needle) ||
        route.viaFr.toLowerCase().includes(needle) ||
        route.lineCode.toLowerCase().includes(needle)
      );
    });
  }, [items, typeFilter, originFilter, destinationFilter, q, locale]);

  useEffect(() => {
    if (!filtered.length) {
      setSelectedId("");
      return;
    }
    if (!filtered.some((r) => r.id === selectedId)) {
      setSelectedId(filtered[0].id);
      setIsReturn(false);
    }
  }, [filtered, selectedId]);

  const selectedRoute = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  const badgeForType = (type: "local" | "regional" | "intercity") => {
    if (type === "intercity") return t.busesIntercity;
    if (type === "regional") return t.busesRegional;
    return t.busesLocal;
  };

  const nowMinutes = getTunisNowMinutes();

  const selectedOrigin = selectedRoute
    ? locale === "ar"
      ? selectedRoute.originAr
      : locale === "fr"
        ? selectedRoute.originFr
        : selectedRoute.originEn
    : "";
  const selectedDestination = selectedRoute
    ? locale === "ar"
      ? selectedRoute.destinationAr
      : locale === "fr"
        ? selectedRoute.destinationFr
        : selectedRoute.destinationEn
    : "";

  const displayOrigin = isReturn ? selectedDestination : selectedOrigin;
  const displayDestination = isReturn ? selectedOrigin : selectedDestination;
  const displayStops = selectedRoute
    ? isReturn
      ? [...selectedRoute.stops].reverse()
      : selectedRoute.stops
    : [];

  const departures = selectedRoute
    ? season === "winter"
      ? selectedRoute.departuresWinter
      : selectedRoute.departuresSummer
    : [];

  const nextDepartureIndex = useMemo(() => {
    if (isReturn || !departures.length) return -1;
    return departures.findIndex((time) => parseHHMM(time) >= nowMinutes);
  }, [departures, isReturn, nowMinutes]);

  const copyUi = {
    ar: {
      searchTitle: "البحث",
      typeLabel: "نوع الخط",
      originLabel: "نقطة الانطلاق",
      destLabel: "الوجهة",
      seasonLabel: "الموسم",
      allOrigins: "كل نقاط الانطلاق",
      allDests: "كل الوجهات",
      found: "مسار متاح",
      allLines: "كل الخطوط",
      showReturn: "عرض رحلة العودة",
      showOutbound: "عرض رحلة الذهاب",
      originUpper: "الانطلاق",
      destUpper: "الوجهة",
      allSchedules: "جميع الأوقات",
      departuresCount: "سفرة",
      departureCol: "ساعة الانطلاق",
      arrivalCol: "الوصول المقدّر",
      dayCol: "اليوم",
      noteCol: "ملاحظة",
      everyDay: "كل الأيام",
      nextBus: "الرحلة القادمة",
      inMin: "بعد",
      infoTitle: "معلومات الخط",
      lineLabel: "الخط",
      directionLabel: "الاتجاه",
      outbound: "ذهاب",
      inbound: "عودة",
      operatorLabel: "الشركة",
      stopsTitle: "محطات الوقوف على الخط (المسار عبر Google Maps)",
      serviceNormal: "خدمة عادية",
      indicativeNote: "أوقات استرشادية",
    },
    fr: {
      searchTitle: "RECHERCHER",
      typeLabel: "TYPE DE TRAJET",
      originLabel: "ORIGINE",
      destLabel: "DESTINATION",
      seasonLabel: "SAISON",
      allOrigins: "Toutes les origines",
      allDests: "Toutes les destinations",
      found: "trajets trouvés",
      allLines: "Toutes les lignes",
      showReturn: "Afficher le retour",
      showOutbound: "Afficher l'aller",
      originUpper: "ORIGINE",
      destUpper: "DESTINATION",
      allSchedules: "Tous les horaires",
      departuresCount: "départs",
      departureCol: "HEURE DE DÉPART",
      arrivalCol: "ARRIVÉE ESTIMÉE (RAS JEBEL)",
      dayCol: "JOUR",
      noteCol: "NOTE",
      everyDay: "Tous les jours",
      nextBus: "Prochain départ",
      inMin: "Dans",
      infoTitle: "Informations",
      lineLabel: "Ligne",
      directionLabel: "Direction",
      outbound: "Aller",
      inbound: "Retour",
      operatorLabel: "Opérateur",
      stopsTitle: "Arrêts desservis & itinéraires Google Maps",
      serviceNormal: "SERVICE NORMAL",
      indicativeNote: "Horaire indicatif SRTB",
    },
    en: {
      searchTitle: "SEARCH",
      typeLabel: "ROUTE TYPE",
      originLabel: "ORIGIN",
      destLabel: "DESTINATION",
      seasonLabel: "SEASON",
      allOrigins: "All origins",
      allDests: "All destinations",
      found: "routes found",
      allLines: "All lines",
      showReturn: "Show return",
      showOutbound: "Show outbound",
      originUpper: "ORIGIN",
      destUpper: "DESTINATION",
      allSchedules: "All schedules",
      departuresCount: "departures",
      departureCol: "DEPARTURE TIME",
      arrivalCol: "ESTIMATED ARRIVAL",
      dayCol: "DAY",
      noteCol: "NOTE",
      everyDay: "Every day",
      nextBus: "Next bus",
      inMin: "In",
      infoTitle: "Route Info",
      lineLabel: "Line",
      directionLabel: "Direction",
      outbound: "Outbound",
      inbound: "Return",
      operatorLabel: "Operator",
      stopsTitle: "Bus Stops & Google Maps Directions",
      serviceNormal: "REGULAR SERVICE",
      indicativeNote: "Indicative SRTB time",
    },
  }[locale];

  return (
    <div className="min-h-screen bg-[#f5f8fc] text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      {/* BizerteConnect-inspired Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#dbe7f3] bg-gradient-to-b from-[#eef5fc] via-[#f5f9fe] to-[#f5f8fc] py-10 lg:py-12">
        <div className="container flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#cde0f5] text-xs font-bold text-[#004e89] mb-3">
              <Bus size={14} /> {t.busesEyebrow}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-[#0c1514] flex items-center gap-3">
              <span>{t.busesTitle}</span>
              <span aria-hidden="true">🚌</span>
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#5e6670] leading-relaxed">
              {t.busesSubtitle}
            </p>
          </div>

          {/* Clean Bus Stop Vector Visual + Quick Source Links */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
            <svg
              viewBox="0 0 260 92"
              className="hidden sm:block w-[220px] h-[78px] opacity-90"
              aria-hidden="true"
            >
              <rect x="8" y="22" width="150" height="52" rx="10" fill="#dbeafe" stroke="#60a5fa" strokeWidth="2" />
              <rect x="20" y="32" width="28" height="20" rx="4" fill="#ffffff" />
              <rect x="54" y="32" width="28" height="20" rx="4" fill="#ffffff" />
              <rect x="88" y="32" width="28" height="20" rx="4" fill="#ffffff" />
              <rect x="122" y="32" width="26" height="24" rx="4" fill="#bfdbfe" />
              <circle cx="42" cy="76" r="9" fill="#004e89" />
              <circle cx="128" cy="76" r="9" fill="#004e89" />
              <rect x="182" y="18" width="54" height="62" rx="8" fill="#e0f2fe" stroke="#93c5fd" strokeWidth="2" />
              <rect x="192" y="28" width="34" height="20" rx="4" fill="#ffffff" />
              <circle cx="244" cy="24" r="9" fill="#004e89" />
              <rect x="242" y="33" width="4" height="47" fill="#64748b" />
              <line x1="0" y1="84" x2="260" y2="84" stroke="#94a3b8" strokeWidth="2" />
            </svg>
            <div className="flex flex-wrap gap-2">
              <a
                href={busesQuery.data?.bizerteConnectUrl ?? "https://bizerteconnect.com/bus-schedules"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-[38px] px-4 rounded-full bg-[#004e89] hover:bg-[#003d6b] transition-colors !text-white font-bold text-xs"
              >
                <span className="!text-white">{t.busesSourceBc}</span>
                <ExternalLink size={13} />
              </a>
              <a
                href={busesQuery.data?.srtbUrl ?? "https://www.srtbizerte.com.tn"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-[38px] px-4 rounded-full border border-[#cbd5e1] bg-white hover:border-[#004e89] transition-colors text-[#0c1514] font-bold text-xs"
              >
                <span>{t.busesSourceSrtb}</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <PracticalNotice kind="busNotices" />
      <main className="container py-8 lg:py-10 flex flex-col gap-6">
        {/* Search & Filter Card (matching BizerteConnect layout) */}
        <section className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 sm:p-6 shadow-[0_8px_24px_rgba(13,20,20,0.04)]">
          <div className="mb-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-2">
              {copyUi.searchTitle}
            </label>
            <div className="relative">
              <Search size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#64748b]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.busesSearch}
                className="w-full h-[46px] rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] ps-11 pe-4 text-sm text-[#0c1514] outline-none focus:border-[#004e89] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-1.5">
                {copyUi.typeLabel}
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as RouteTypeFilter)}
                className="w-full h-[42px] rounded-[12px] border border-[#cbd5e1] bg-white px-3 text-sm font-medium text-[#0c1514] outline-none focus:border-[#004e89]"
              >
                <option value="all">{t.busesAll}</option>
                <option value="local">{t.busesLocal}</option>
                <option value="regional">{t.busesRegional}</option>
                <option value="intercity">{t.busesIntercity}</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-1.5">
                {copyUi.originLabel}
              </label>
              <select
                value={originFilter}
                onChange={(e) => setOriginFilter(e.target.value)}
                className="w-full h-[42px] rounded-[12px] border border-[#cbd5e1] bg-white px-3 text-sm font-medium text-[#0c1514] outline-none focus:border-[#004e89]"
              >
                <option value="all">{copyUi.allOrigins}</option>
                {uniqueOrigins.map((orig) => (
                  <option key={orig} value={orig}>
                    {orig}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-1.5">
                {copyUi.destLabel}
              </label>
              <select
                value={destinationFilter}
                onChange={(e) => setDestinationFilter(e.target.value)}
                className="w-full h-[42px] rounded-[12px] border border-[#cbd5e1] bg-white px-3 text-sm font-medium text-[#0c1514] outline-none focus:border-[#004e89]"
              >
                <option value="all">{copyUi.allDests}</option>
                {uniqueDestinations.map((dest) => (
                  <option key={dest} value={dest}>
                    {dest}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-1.5">
                {copyUi.seasonLabel}
              </label>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as SeasonFilter)}
                className="w-full h-[42px] rounded-[12px] border border-[#cbd5e1] bg-white px-3 text-sm font-medium text-[#0c1514] outline-none focus:border-[#004e89]"
              >
                <option value="winter">{t.busesSeasonWinter}</option>
                <option value="summer">{t.busesSeasonSummer}</option>
              </select>
            </div>
          </div>
        </section>

        {/* Breadcrumb & Count + API Transparency Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <nav className="text-xs text-[#64748b] flex items-center gap-1.5">
              <Link href="/" className="hover:text-[#004e89] font-medium">
                {t.navHome}
              </Link>
              <span>/</span>
              <span className="font-bold text-[#0c1514]">{t.navBuses}</span>
            </nav>
            <p className="mt-1.5 text-sm font-extrabold text-[#004e89] flex items-center gap-1.5">
              <Sparkles size={15} className="text-[#38bdf8]" />
              <span>
                {filtered.length} {copyUi.found}
              </span>
            </p>
          </div>

          <div className="rounded-[14px] border border-[#fde68a] bg-[#fffbeb] px-4 py-2.5 text-xs text-[#78350f] flex items-start gap-2 max-w-2xl">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#d97706]" />
            <span>{liveStatus?.notice[locale] ?? t.busesNotice}</span>
          </div>
        </div>

        {/* 3-Column Master-Detail Layout (BizerteConnect style) */}
        {selectedRoute ? (
          <div className="grid grid-cols-1 lg:grid-cols-[285px_1fr_285px] gap-5 items-start">
            {/* LEFT: All Lines List */}
            <aside className="rounded-[20px] border border-[#e2e8f0] bg-white p-4 shadow-[0_6px_20px_rgba(13,20,20,0.03)]">
              <h2 className="text-sm font-extrabold text-[#0c1514] px-2 pb-3 border-b border-[#f1f5f9]">
                {copyUi.allLines}
              </h2>
              <div className="mt-3 flex flex-col gap-2 max-h-[540px] overflow-y-auto pe-1">
                {filtered.map((route) => {
                  const active = route.id === selectedRoute.id;
                  const destLabel =
                    locale === "ar"
                      ? route.destinationAr
                      : locale === "fr"
                        ? route.destinationFr
                        : route.destinationEn;
                  const originLabel =
                    locale === "ar"
                      ? route.originAr
                      : locale === "fr"
                        ? route.originFr
                        : route.originEn;

                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(route.id);
                        setIsReturn(false);
                      }}
                      className={`w-full text-start rounded-[14px] border p-3 flex items-center gap-3 transition-colors cursor-pointer ${
                        active
                          ? "bg-[#eef6fb] border-[#60a5fa]"
                          : "bg-white border-transparent hover:bg-[#f8fafc] hover:border-[#e2e8f0]"
                      }`}
                    >
                      <span
                        className="size-[40px] rounded-full text-white font-['Inter',sans-serif] font-extrabold text-[10px] grid place-items-center shrink-0 tracking-tight"
                        style={{ backgroundColor: route.badgeColor }}
                      >
                        {route.lineCode.replace("SRTB-", "")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <strong className="block text-xs font-extrabold text-[#0c1514] truncate">
                          {route.lineCode} · {originLabel}
                        </strong>
                        <span className="block text-xs text-[#64748b] truncate">{destLabel}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* MIDDLE: Route Header, Visual Line, Stops + Schedule Table */}
            <section className="flex flex-col gap-5 min-w-0">
              <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 sm:p-6 shadow-[0_6px_20px_rgba(13,20,20,0.03)]">
                {/* Title + Reverse Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="px-3.5 py-1.5 rounded-[10px] bg-[#004e89] text-white font-['Inter',sans-serif] font-extrabold text-xs">
                      {selectedRoute.lineCode}
                    </span>
                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#0c1514]">
                        {displayOrigin} — {displayDestination}
                      </h2>
                      <p className="text-xs text-[#64748b]">
                        {locale === "ar"
                          ? selectedRoute.viaAr
                          : locale === "fr"
                            ? selectedRoute.viaFr
                            : selectedRoute.viaEn}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsReturn((v) => !v)}
                    className="inline-flex items-center gap-2 h-[38px] px-4 rounded-full border border-[#bfdbfe] bg-[#eef6fb] hover:bg-[#dbeafe] text-[#004e89] font-bold text-xs transition-colors cursor-pointer"
                  >
                    <ArrowLeftRight size={14} />
                    <span>{isReturn ? copyUi.showOutbound : copyUi.showReturn}</span>
                  </button>
                </div>

                {/* Origin -> Bus -> Destination Visual Track */}
                <div className="mt-5 rounded-[14px] border border-[#e2e8f0] bg-[#f8fafc] p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                      {copyUi.originUpper}
                    </span>
                    <strong className="text-sm font-extrabold text-[#0c1514] truncate block">
                      {displayOrigin}
                    </strong>
                  </div>

                  <div className="flex-1 flex items-center gap-2 px-2 min-w-[80px]">
                    <span className="size-2.5 rounded-full bg-[#004e89] shrink-0" />
                    <div className="flex-1 border-b-2 border-dashed border-[#94a3b8]" />
                    <span className="size-8 rounded-full bg-[#e0f2fe] text-[#004e89] grid place-items-center shrink-0">
                      <Bus size={15} />
                    </span>
                    <div className="flex-1 border-b-2 border-dashed border-[#94a3b8]" />
                    <span className="size-2.5 rounded-full bg-[#ff6b35] shrink-0" />
                  </div>

                  <div className="min-w-0 text-end">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                      {copyUi.destUpper}
                    </span>
                    <strong className="text-sm font-extrabold text-[#0c1514] truncate block">
                      {displayDestination}
                    </strong>
                  </div>
                </div>

                {/* Estimated Arrival Summary Note for Ras Jebel Lines */}
                {selectedRoute.servesRasJebel && (
                  <div className="mt-4 rounded-[12px] bg-[#eef6fb] border border-[#bfdbfe] px-4 py-2.5 text-xs font-semibold text-[#004e89] flex items-center gap-2">
                    <Clock size={14} className="shrink-0" />
                    <span>{selectedRoute.scheduleFrequencyNote[locale]}</span>
                  </div>
                )}

                {/* Stops with Google Maps */}
                <div className="mt-5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#64748b] mb-3">
                    {copyUi.stopsTitle}
                  </h3>
                  <div className="grid gap-2">
                    {displayStops.map((stop, idx) => (
                      <div
                        key={stop.id}
                        className="rounded-[12px] border border-[#e2e8f0] bg-[#fcfdff] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="size-6 rounded-full bg-[#004e89] text-white text-[11px] font-bold grid place-items-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <strong className="block text-xs font-bold text-[#0c1514] truncate">
                              {stop.name[locale]}
                            </strong>
                            <span className="block text-[11px] text-[#64748b] truncate">
                              {stop.address[locale]}
                              {!isReturn && stop.offsetMin > 0
                                ? ` · +${stop.offsetMin} ${t.busesMinutes}`
                                : ""}
                            </span>
                          </div>
                        </div>
                        <GoogleMapsButton
                          lat={stop.lat}
                          lng={stop.lng}
                          query={stop.name.fr}
                          label="Google Maps"
                          variant="compact"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* All Schedules Table Card */}
              <div className="rounded-[20px] border border-[#e2e8f0] bg-white overflow-hidden shadow-[0_6px_20px_rgba(13,20,20,0.03)]">
                <div className="px-5 py-4 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2 bg-[#f8fafc]">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-extrabold text-[#0c1514]">{copyUi.allSchedules}</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e0f2fe] text-[#004e89] text-[11px] font-extrabold">
                      {copyUi.serviceNormal} · {season === "winter" ? t.busesSeasonWinter : t.busesSeasonSummer}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#64748b]">
                    {isReturn ? "—" : `${departures.length} ${copyUi.departuresCount}`}
                  </span>
                </div>

                {isReturn ? (
                  <div className="p-6 flex flex-col items-start gap-3 text-sm text-[#475569]">
                    <div className="flex items-start gap-2.5 rounded-[14px] border border-[#fde68a] bg-[#fffbeb] p-4 text-[#78350f] w-full">
                      <AlertCircle size={18} className="shrink-0 mt-0.5 text-[#d97706]" />
                      <p className="leading-6">{selectedRoute.returnNote[locale]}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`tel:${(agency?.phone ?? "+21672447015").replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-2 h-[40px] px-4 rounded-full bg-[#004e89] !text-white text-xs font-bold"
                      >
                        <Phone size={14} /> <span className="!text-white">{t.busesCallAgency}: {agency?.phone}</span>
                      </a>
                      <a
                        href={busesQuery.data?.srtbUrl ?? "https://www.srtbizerte.com.tn"}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 h-[40px] px-4 rounded-full border border-[#cbd5e1] bg-white text-xs font-bold text-[#0c1514]"
                      >
                        {t.busesSourceSrtb} <ExternalLink size={13} />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-start border-collapse">
                      <thead>
                        <tr className="border-b border-[#e2e8f0] text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                          <th className="py-3 px-4 text-start">#</th>
                          <th className="py-3 px-4 text-start">{copyUi.departureCol}</th>
                          {selectedRoute.servesRasJebel && (
                            <th className="py-3 px-4 text-start">{copyUi.arrivalCol}</th>
                          )}
                          <th className="py-3 px-4 text-start">{copyUi.dayCol}</th>
                          <th className="py-3 px-4 text-start">{copyUi.noteCol}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f1f5f9] text-sm">
                        {departures.map((time, index) => {
                          const estArrival = addMinutesToTime(time, selectedRoute.durationMin);
                          const isNext = index === nextDepartureIndex;
                          const diffMin = parseHHMM(time) - nowMinutes;

                          return (
                            <tr
                              key={time}
                              className={isNext ? "bg-[#eef6fb]/70" : "hover:bg-[#f8fafc]"}
                            >
                              <td className="py-3 px-4 font-bold text-[#64748b]">{index + 1}</td>
                              <td className="py-3 px-4 font-['Inter',sans-serif] font-extrabold text-[#0c1514]">
                                <div className="flex items-center gap-2">
                                  <span>{time}</span>
                                  {isNext && diffMin >= 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#004e89] text-white text-[10px] font-bold">
                                      {copyUi.nextBus} · {copyUi.inMin} {diffMin} {t.busesMinutes}
                                    </span>
                                  )}
                                </div>
                              </td>
                              {selectedRoute.servesRasJebel && (
                                <td className="py-3 px-4 font-['Inter',sans-serif] font-bold text-[#004e89]">
                                  ~ {estArrival}{" "}
                                  <span className="text-[11px] font-medium text-[#64748b]">
                                    (+{selectedRoute.durationMin} {t.busesMinutes})
                                  </span>
                                </td>
                              )}
                              <td className="py-3 px-4 text-xs text-[#475569]">{copyUi.everyDay}</td>
                              <td className="py-3 px-4 text-xs text-[#64748b]">{copyUi.indicativeNote}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            {/* RIGHT: Information Sidebar + SRTB Agency Card */}
            <aside className="flex flex-col gap-5">
              <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_6px_20px_rgba(13,20,20,0.03)]">
                <h2 className="text-sm font-extrabold text-[#0c1514] flex items-center gap-2 pb-3 border-b border-[#f1f5f9]">
                  <Info size={16} className="text-[#004e89]" />
                  <span>{copyUi.infoTitle}</span>
                </h2>
                <dl className="mt-3 divide-y divide-[#f1f5f9] text-sm">
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#64748b] text-xs">{copyUi.lineLabel}</dt>
                    <dd className="font-extrabold text-[#0c1514] font-['Inter',sans-serif]">
                      {selectedRoute.lineCode}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#64748b] text-xs">{copyUi.typeLabel}</dt>
                    <dd className="font-bold text-[#0c1514] text-xs">
                      {badgeForType(selectedRoute.type)}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#64748b] text-xs">{copyUi.originLabel}</dt>
                    <dd className="font-bold text-[#0c1514] text-xs text-end">{displayOrigin}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#64748b] text-xs">{copyUi.destLabel}</dt>
                    <dd className="font-bold text-[#0c1514] text-xs text-end">{displayDestination}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#64748b] text-xs">{copyUi.directionLabel}</dt>
                    <dd className="font-bold text-[#004e89] text-xs">
                      {isReturn ? copyUi.inbound : copyUi.outbound}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#64748b] text-xs">{copyUi.operatorLabel}</dt>
                    <dd className="font-bold text-[#0c1514] text-xs">{selectedRoute.operator}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#64748b] text-xs">{t.busesDuration}</dt>
                    <dd className="font-bold text-[#0c1514] text-xs">
                      ~{selectedRoute.durationMin} {t.busesMinutes}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* SRTB Ras Jebel Agency Card with Google Maps */}
              <div className="rounded-[20px] bg-[#0c1514] text-white p-5 flex flex-col gap-3.5">
                <div className="flex items-start gap-3">
                  <span className="size-10 rounded-[12px] bg-white/10 grid place-items-center text-[#fcb07e] shrink-0">
                    <Bus size={20} />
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
                    <span className="mt-1 flex items-start gap-1.5 text-xs text-white/75">
                      <MapPin size={13} className="shrink-0 mt-0.5 text-[#ff6b35]" />
                      {agency
                        ? locale === "ar"
                          ? agency.addressAr
                          : agency.addressFr
                        : "Avenue Habib Bourguiba, 7070 Ras Jebel"}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`tel:${(agency?.phone ?? "+21672447015").replace(/\s+/g, "")}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-[40px] px-3 rounded-[12px] bg-[#004e89] hover:bg-[#003d6b] transition-colors !text-white text-xs font-bold"
                  >
                    <Phone size={13} />
                    <span className="!text-white">{t.busesCallAgency}</span>
                  </a>
                  <GoogleMapsButton
                    lat={agency?.lat ?? 37.2146}
                    lng={agency?.lng ?? 10.1245}
                    query="Agence SRTB Ras Jebel"
                    label="Google Maps"
                    variant="outline"
                    className="!h-[40px] !bg-white !text-[#0c1514]"
                  />
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-12 text-center text-[#64748b]">
            {t.empty}
          </div>
        )}
      </main>

      <Footer t={t} locale={locale} />
    </div>
  );
}
