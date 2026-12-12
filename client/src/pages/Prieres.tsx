import { AlertCircle, Clock, ExternalLink, MapPin, Moon, Sun, Sunrise, Sunset } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { GoogleMapsButton } from "@/components/GoogleMapsButton";

export default function Prieres() {
  const { locale, setLocale, t } = useLocale();
  const query = trpc.catalog.prayerTimes.useQuery();
  const data = query.data;

  const copyUi = {
    ar: {
      eyebrow: "مواقيت الصلاة — رأس الجبل",
      title: "أوقات الصلاة في رأس الجبل",
      subtitle: "مواقيت الصلاة اليومية لمدينة رأس الجبل (ولاية بنزرت) مع مواقع المساجد الرئيسية عبر Google Maps.",
      live: "مواقيت محدثة عبر Aladhan API",
      fallback: "مواقيت تقديرية (تعذر الاتصال بالمصدر الخارجي حالياً)",
      mosquesTitle: "مساجد ومعالم دينية في رأس الجبل",
      source: "المصدر الرسمي",
      prayers: [
        { key: "Fajr", label: "الفجر", icon: Moon },
        { key: "Sunrise", label: "الشروق", icon: Sunrise },
        { key: "Dhuhr", label: "الظهر", icon: Sun },
        { key: "Asr", label: "العصر", icon: Sun },
        { key: "Maghrib", label: "المغرب", icon: Sunset },
        { key: "Isha", label: "العشاء", icon: Moon },
      ] as const,
    },
    fr: {
      eyebrow: "Horaires de prière — Ras Jebel",
      title: "Horaires de prière à Ras Jebel",
      subtitle: "Heures officielles des cinq prières quotidiennes à Ras Jebel (Bizerte) et localisation Google Maps des mosquées.",
      live: "Horaires synchronisés en direct (Aladhan API)",
      fallback: "Horaires indicatifs (API externe momentanément indisponible)",
      mosquesTitle: "Principales mosquées de Ras Jebel",
      source: "Source officielle",
      prayers: [
        { key: "Fajr", label: "Fajr", icon: Moon },
        { key: "Sunrise", label: "Chourouk", icon: Sunrise },
        { key: "Dhuhr", label: "Dhuhr", icon: Sun },
        { key: "Asr", label: "Asr", icon: Sun },
        { key: "Maghrib", label: "Maghrib", icon: Sunset },
        { key: "Isha", label: "Isha", icon: Moon },
      ] as const,
    },
    en: {
      eyebrow: "Prayer Times — Ras Jebel",
      title: "Prayer Times in Ras Jebel",
      subtitle: "Daily prayer times for Ras Jebel (Bizerte) and Google Maps directions to local mosques.",
      live: "Live synced via Aladhan API",
      fallback: "Indicative fallback times (external API temporarily unavailable)",
      mosquesTitle: "Main Mosques in Ras Jebel",
      source: "Official source",
      prayers: [
        { key: "Fajr", label: "Fajr", icon: Moon },
        { key: "Sunrise", label: "Sunrise", icon: Sunrise },
        { key: "Dhuhr", label: "Dhuhr", icon: Sun },
        { key: "Asr", label: "Asr", icon: Sun },
        { key: "Maghrib", label: "Maghrib", icon: Sunset },
        { key: "Isha", label: "Isha", icon: Moon },
      ] as const,
    },
  }[locale];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      <main className="container py-10 lg:py-14 flex flex-col gap-8">
        <div className="rounded-[26px] bg-gradient-to-br from-[#0c1514] via-[#0d2838] to-[#004e89] text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/12 border border-white/20 text-xs font-bold text-[#fcb07e] mb-4">
              <Moon size={14} /> {copyUi.eyebrow}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold leading-tight">
              {copyUi.title}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-white/80 leading-7">{copyUi.subtitle}</p>
          </div>

          <div className="rounded-[18px] bg-white/10 border border-white/15 backdrop-blur-md p-5 min-w-[260px]">
            <p className="text-xs font-bold text-[#fcb07e]">{data?.city[locale] ?? "Ras Jebel"}</p>
            <p className="mt-1 text-lg font-extrabold">{data?.dateReadable ?? "—"}</p>
            {data?.hijriDate && <p className="mt-1 text-xs text-white/80">{data.hijriDate}</p>}
            <p className="mt-3 text-[11px] text-white/70">{data?.methodName}</p>
          </div>
        </div>

        {/* Status notice */}
        <div
          className={`rounded-[16px] border px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3 flex-wrap ${
            data?.liveFetched
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={15} />
            {data?.liveFetched ? copyUi.live : copyUi.fallback}
          </span>
          {data?.sourceUrl && (
            <a
              href={data.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold underline"
            >
              {copyUi.source} <ExternalLink size={12} />
            </a>
          )}
        </div>

        {/* 6 Prayer Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {copyUi.prayers.map((p) => {
            const Icon = p.icon;
            const timeValue = data?.timings?.[p.key] ?? "—";
            return (
              <div
                key={p.key}
                className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_6px_20px_rgba(13,20,20,0.04)] flex flex-col items-center text-center gap-3"
              >
                <span className="size-11 rounded-[14px] bg-[#eef6fb] text-[#004e89] grid place-items-center">
                  <Icon size={20} />
                </span>
                <span className="text-sm font-bold text-[#5e6670]">{p.label}</span>
                <strong className="font-['Inter',sans-serif] text-2xl font-extrabold text-[#0c1514]">
                  {timeValue}
                </strong>
              </div>
            );
          })}
        </section>

        {/* Mosques of Ras Jebel with Google Maps */}
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-extrabold text-[#0c1514] flex items-center gap-2">
            <Clock size={20} className="text-[#004e89]" />
            <span>{copyUi.mosquesTitle}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(data?.mosques ?? []).map((mosque) => (
              <article
                key={mosque.id}
                className="rounded-[20px] border border-[#e2e8f0] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-lg font-extrabold text-[#0c1514]">{mosque.name[locale]}</h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#5e6670]">
                    <MapPin size={14} className="text-[#ff6b35]" />
                    <span>{mosque.address[locale]}</span>
                  </p>
                </div>
                <GoogleMapsButton
                  lat={mosque.lat}
                  lng={mosque.lng}
                  query={mosque.name.fr}
                  label={t.directions}
                  variant="primary"
                />
              </article>
            ))}
          </div>
        </section>
      </main>

      <Footer t={t} locale={locale} />
    </div>
  );
}
