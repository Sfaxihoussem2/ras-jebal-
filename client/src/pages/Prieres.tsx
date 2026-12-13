import { AlertCircle, Clock, ExternalLink, MapPin, Moon, Settings, Sun, Sunrise, Sunset } from "lucide-react";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { GoogleMapsButton } from "@/components/GoogleMapsButton";
import { formatCountdown, getNextPrayer } from "@/lib/prayerTimes";

export default function Prieres() {
  const { locale, setLocale, t } = useLocale();
  const query = trpc.catalog.prayerTimes.useQuery();
  const data = query.data;
  const [now, setNow] = useState(() => new Date());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [selectedPrayers, setSelectedPrayers] = useState<Array<"Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha">>([
    "Fajr",
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha",
  ]);
  const [offsetMinutes, setOffsetMinutes] = useState<0 | 5 | 10 | 15>(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission | "unsupported">(
    "Notification" in window ? Notification.permission : "unsupported"
  );

  const publicKeyQuery = trpc.catalog.prayerPushPublicKey.useQuery();
  const savePrayerPreferences = trpc.catalog.savePrayerPreferences.useMutation();
  const removePrayerSubscription = trpc.catalog.removePrayerSubscription.useMutation();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("rj-prayer-preferences") ?? "null");
      if (saved) {
        setPushEnabled(Boolean(saved.enabled));
        setSelectedPrayers(Array.isArray(saved.prayers) ? saved.prayers : ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]);
        setOffsetMinutes([0, 5, 10, 15].includes(saved.offsetMinutes) ? saved.offsetMinutes : 0);
        setSoundEnabled(saved.soundEnabled !== false);
      }
    } catch {
      // Keep secure defaults when browser storage is unavailable or malformed.
    }
  }, []);

  const nextPrayer = data?.timings ? getNextPrayer(now, data.timings) : null;
  const persistPreferences = (
    enabled: boolean,
    prayers: Array<"Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha">,
    offset: 0 | 5 | 10 | 15,
    sound: boolean
  ) => {
    try {
      localStorage.setItem("rj-prayer-preferences", JSON.stringify({
        enabled,
        prayers,
        offsetMinutes: offset,
        soundEnabled: sound,
      }));
    } catch {
      // Browser storage is optional; the server subscription may still persist.
    }
  };

  const base64ToArrayBuffer = (value: string) => {
    const padding = "=".repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    const bytes = new Uint8Array(raw.length);
    for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
    return bytes;
  };

  const enablePushNotifications = async () => {
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPermissionStatus("unsupported");
      return;
    }
    const permission = await Notification.requestPermission();
    setPermissionStatus(permission);
    if (permission !== "granted") {
      setPushEnabled(false);
      persistPreferences(false, selectedPrayers, offsetMinutes, soundEnabled);
      return;
    }
    if (!publicKeyQuery.data?.configured || !publicKeyQuery.data.publicKey) {
      setPushEnabled(false);
      persistPreferences(false, selectedPrayers, offsetMinutes, soundEnabled);
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64ToArrayBuffer(publicKeyQuery.data.publicKey),
      });
      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return;
      await savePrayerPreferences.mutateAsync({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        enabled: true,
        prayers: selectedPrayers,
        offsetMinutes,
        soundEnabled,
        locale,
      });
      setPushEnabled(true);
      persistPreferences(true, selectedPrayers, offsetMinutes, soundEnabled);
    } catch (error) {
      console.warn("[Prayer Push] Subscription failed.", error);
      setPushEnabled(false);
      persistPreferences(false, selectedPrayers, offsetMinutes, soundEnabled);
    }
  };

  const disablePushNotifications = async () => {
    setPushEnabled(false);
    persistPreferences(false, selectedPrayers, offsetMinutes, soundEnabled);
    if (!("serviceWorker" in navigator)) return;
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) return;
      await removePrayerSubscription.mutateAsync({ endpoint: subscription.endpoint });
      await subscription.unsubscribe();
    } catch (error) {
      console.warn("[Prayer Push] Unsubscription failed.", error);
    }
  };

  const syncPushPreferences = async (
    enabled: boolean,
    prayers: Array<"Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha">,
    offset: 0 | 5 | 10 | 15,
    sound: boolean
  ) => {
    persistPreferences(enabled, prayers, offset, sound);
    if (!enabled || !("serviceWorker" in navigator)) return;
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      const json = subscription?.toJSON();
      if (!subscription || !json?.endpoint || !json.keys?.p256dh || !json.keys?.auth) return;
      await savePrayerPreferences.mutateAsync({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        enabled: true,
        prayers,
        offsetMinutes: offset,
        soundEnabled: sound,
        locale,
      });
    } catch (error) {
      console.warn("[Prayer Push] Preference update failed.", error);
    }
  };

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
            <p className="mt-1 text-lg font-extrabold">{data?.dateReadable || "—"}</p>
            {data?.hijriDate && <p className="mt-1 text-xs text-white/80">{data.hijriDate}</p>}
            <p className="mt-2 text-sm font-extrabold" dir="ltr">
              {now.toLocaleTimeString(locale === "ar" ? "ar-TN" : locale === "fr" ? "fr-TN" : "en-TN", {
                timeZone: "Africa/Tunis",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </p>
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
          {!data?.liveFetched && data?.fallbackReason && (
            <span>{data.fallbackReason}</span>
          )}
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

        {nextPrayer && data?.timings && (
          <section className="rounded-[22px] border border-[#b7d7c8] bg-[#eef8f3] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div>
              <p className="text-xs font-bold text-[#0f766e]">
                {locale === "ar" ? "الصلاة القادمة" : locale === "fr" ? "Prochaine prière" : "Next prayer"}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0c1514]">
                {copyUi.prayers.find((p) => p.key === nextPrayer.key)?.label ?? nextPrayer.key}
                <span className="mx-2 text-[#004e89]" dir="ltr">{nextPrayer.time}</span>
              </h2>
            </div>
            <div className="font-['Inter',sans-serif] text-3xl font-extrabold text-[#004e89]" dir="ltr">
              {formatCountdown(nextPrayer.target.getTime() - now.getTime())}
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen((open) => !open)}
              className="inline-flex items-center gap-2 rounded-full border border-[#004e89]/20 bg-white px-4 py-2.5 text-sm font-bold text-[#004e89]"
              aria-expanded={settingsOpen}
            >
              <Settings size={16} />
              {locale === "ar" ? "إعدادات الصلاة" : locale === "fr" ? "Paramètres des prières" : "Prayer settings"}
            </button>
          </section>
        )}

        {settingsOpen && (
          <section className="rounded-[22px] border border-[#e2e8f0] bg-white p-5 sm:p-6">
            <h2 className="text-xl font-extrabold">
              {locale === "ar" ? "إعدادات الصلاة" : locale === "fr" ? "Paramètres des prières" : "Prayer settings"}
            </h2>
            <div className="mt-4 flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4 rounded-[16px] bg-[#f8fafc] px-4 py-3">
                <div>
                  <strong className="block text-sm">
                    {locale === "ar" ? "تفعيل جميع الإشعارات" : locale === "fr" ? "Activer toutes les notifications" : "Enable all notifications"}
                  </strong>
                  <span className="mt-1 block text-xs text-[#64748b]">
                    {permissionStatus === "unsupported"
                      ? (locale === "ar" ? "المتصفح لا يدعم الإشعارات." : "This browser does not support push notifications.")
                      : permissionStatus === "denied"
                        ? (locale === "ar" ? "تم رفض الإذن. فعّله من إعدادات المتصفح." : "Permission denied. Enable it in browser settings.")
                        : !publicKeyQuery.data?.configured
                          ? (locale === "ar" ? "إشعارات الخادم غير مهيأة بعد." : "Server push is not configured yet.")
                          : (locale === "ar" ? "يعمل حتى عند إغلاق الصفحة." : "Works while the page is closed.")}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={pushEnabled ? disablePushNotifications : enablePushNotifications}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${pushEnabled ? "bg-[#004e89]" : "bg-[#cbd5e1]"}`}
                  aria-pressed={pushEnabled}
                >
                  <span className={`absolute top-1 size-5 rounded-full bg-white transition-transform ${pushEnabled ? "start-6" : "start-1"}`} />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {copyUi.prayers.filter((prayer) => prayer.key !== "Sunrise").map((prayer) => (
                  <label key={prayer.key} className="flex items-center gap-2 rounded-[14px] border border-[#e2e8f0] px-3 py-3 text-sm font-bold">
                    <input
                      type="checkbox"
                      checked={selectedPrayers.includes(prayer.key as "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha")}
                      onChange={(event) => {
                        const key = prayer.key as "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
                        const next = event.target.checked
                          ? [...selectedPrayers, key]
                          : selectedPrayers.filter((item) => item !== key);
                        setSelectedPrayers(next);
                        void syncPushPreferences(pushEnabled, next, offsetMinutes, soundEnabled);
                      }}
                    />
                    <span>{prayer.label}</span>
                  </label>
                ))}
              </div>

              <div>
                <p className="mb-2 text-sm font-bold">
                  {locale === "ar" ? "التنبيه قبل الصلاة" : locale === "fr" ? "Alerte avant la prière" : "Alert before prayer"}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {([0, 5, 10, 15] as const).map((offset) => (
                    <button
                      key={offset}
                      type="button"
                      onClick={() => {
                        setOffsetMinutes(offset);
                        void syncPushPreferences(pushEnabled, selectedPrayers, offset, soundEnabled);
                      }}
                      className={`rounded-full px-3 py-2 text-xs font-bold ${offsetMinutes === offset ? "bg-[#004e89] text-white" : "border border-[#e2e8f0] text-[#475569]"}`}
                    >
                      {offset === 0
                        ? (locale === "ar" ? "الوقت" : locale === "fr" ? "À l'heure" : "On time")
                        : `${offset} ${locale === "ar" ? "د" : "min"}`}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 rounded-[14px] border border-[#e2e8f0] px-4 py-3 text-sm font-bold">
                <span>{locale === "ar" ? "تفعيل الصوت" : locale === "fr" ? "Activer le son" : "Enable sound"}</span>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(event) => {
                    setSoundEnabled(event.target.checked);
                    void syncPushPreferences(pushEnabled, selectedPrayers, offsetMinutes, event.target.checked);
                  }}
                />
              </label>
            </div>
          </section>
        )}

        {!data?.timings && (
          <section className="rounded-[22px] border border-dashed border-amber-300 bg-amber-50 p-8 text-center text-sm font-bold text-amber-900">
            {locale === "ar"
              ? "مواقيت اليوم غير متاحة حاليًا. سيتم إعادة المحاولة تلقائيًا."
              : locale === "fr"
                ? "Les horaires du jour ne sont pas disponibles actuellement. Nouvelle tentative automatique."
                : "Today's prayer times are currently unavailable. Automatic retry is in progress."}
          </section>
        )}

        {/* Five Prayer Cards */}
        {data?.timings && (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {copyUi.prayers.filter((p) => p.key !== "Sunrise").map((p) => {
            const Icon = p.icon;
            const timeValue = data.timings?.[p.key] ?? "—";
            const isNext = nextPrayer?.key === p.key;
            return (
              <div
                key={p.key}
                className={`rounded-[20px] border p-5 shadow-[0_6px_20px_rgba(13,20,20,0.04)] flex flex-col items-center text-center gap-3 ${
                  isNext
                    ? "border-[#004e89] bg-[#eef6fb] ring-2 ring-[#004e89]/10"
                    : "border-[#e2e8f0] bg-white"
                }`}
              >
                <span className={`size-11 rounded-[14px] grid place-items-center ${isNext ? "bg-[#004e89] text-white" : "bg-[#eef6fb] text-[#004e89]"}`}>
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
        )}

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
