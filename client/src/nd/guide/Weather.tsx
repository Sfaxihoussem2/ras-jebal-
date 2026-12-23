import { Clock, Cloud, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Droplets, Gauge, Moon, Sun, Sunrise, Sunset, Umbrella, Waves, Wind, type LucideIcon } from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../../server/routers";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Skeleton } from "../listing";
import { Page, Source, toMinutes, tunisMinutes, useNow } from "./Guide";
import { Sky, isSnow, skyKind, weatherTint } from "./Sky";
import { skyTime } from "./skyTime";

/* Météo : ciel animé, 5 jours, courbe des 12 prochaines heures, soleil, UV et mer. */
type W = NonNullable<inferRouterOutputs<AppRouter>["catalog"]["weather"]>;
const icon = (code: number, night = false): LucideIcon => (code === 0 ? (night ? Moon : Sun) : code <= 2 ? (night ? CloudMoon : CloudSun) : code <= 48 ? Cloud : isSnow(code) ? CloudSnow : code < 95 ? CloudRain : CloudLightning);
const words = (code: number): T3 => (code === 0 ? ["Dégagé", "صافٍ", "Clear"] : code <= 2 ? ["Éclaircies", "غائم جزئيًا", "Partly cloudy"] : code === 3 ? ["Couvert", "غائم", "Overcast"] : code <= 48 ? ["Brume", "ضباب", "Mist"] : isSnow(code) ? ["Neige", "ثلوج", "Snow"] : code < 95 ? ["Pluie", "أمطار", "Rain"] : ["Orages", "عواصف رعدية", "Storms"]);
const COMPASS: T3[] = [["Nord", "شمالية", "North"], ["Nord-est", "شمالية شرقية", "North-east"], ["Est", "شرقية", "East"], ["Sud-est", "جنوبية شرقية", "South-east"], ["Sud", "جنوبية", "South"], ["Sud-ouest", "جنوبية غربية", "South-west"], ["Ouest", "غربية", "West"], ["Nord-ouest", "شمالية غربية", "North-west"]];
const day = (date: string, l: Locale) => new Intl.DateTimeFormat(l === "ar" ? "ar-TN" : l === "en" ? "en-GB" : "fr-FR", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

/** Un seul conseil, le plus utile pour les prochaines heures. */
function advice(w: W, isDay: boolean): T3 {
  const soon = w.hourly.slice(0, 12); const wet = soon.find(h => h.rain >= 50);
  if (soon.some(h => h.code >= 95)) return ["Risque d'orage dans les prochaines heures : restez à l'abri.", "احتمال عواصف رعدية في الساعات القادمة: ابقَ في مكان آمن.", "Storms possible in the next hours: stay under cover."];
  if (skyKind(w.weatherCode) === "rain") return ["Il pleut en ce moment : prenez un parapluie.", "المطر يهطل الآن: خذ مظلّتك.", "It is raining now: take an umbrella."];
  if (wet) return [`Pluie probable vers ${wet.time} : prenez un parapluie.`, `أمطار محتملة حوالي ${wet.time}: خذ مظلّتك.`, `Rain likely around ${wet.time}: take an umbrella.`];
  if (w.windGusts >= 50) return [`Rafales jusqu'à ${w.windGusts} km/h : prudence au bord de la mer.`, `هبّات رياح تصل إلى ${w.windGusts} كم/س: احذر قرب البحر.`, `Gusts up to ${w.windGusts} km/h: take care by the sea.`];
  if (isDay && w.uvMax >= 6) return ["Soleil fort : protégez-vous entre 11 h et 16 h.", "شمس قوية: احمِ نفسك بين 11 و16.", "Strong sun: protect yourself between 11:00 and 16:00."];
  if (w.feelsLike <= 8) return ["Il fait froid : couvrez-vous bien.", "الطقس بارد: ارتدِ ملابس دافئة.", "It is cold: wrap up."];
  return ["Pas de pluie prévue dans les prochaines heures.", "لا أمطار متوقّعة في الساعات القادمة.", "No rain expected in the next few hours."];
}

/** Courbe des 12 prochaines heures : occupe toute la largeur, défile sur mobile. */
function Hours({ w, locale }: { w: W; locale: Locale }) {
  const H = w.hourly.slice(0, 12); const temps = H.map(h => h.temp); const lo = Math.min(...temps); const hi = Math.max(...temps);
  const x = (i: number) => ((i + 0.5) / H.length) * 100; const y = (temp: number) => 78 - ((temp - lo) / Math.max(1, hi - lo)) * 48; const line = H.map((h, i) => `${x(i)},${y(h.temp)}`).join("L");
  return (
    <section className="nd-card p-5 sm:p-6"><h2 className="mb-4 text-[19px] font-bold">{tr(["Température heure par heure", "الحرارة ساعة بساعة", "Temperature hour by hour"], locale)}</h2>
      <div className="overflow-x-auto pb-1" dir="ltr" tabIndex={0} role="group" aria-label={tr(["Les 12 prochaines heures", "الساعات الـ12 القادمة", "Next 12 hours"], locale)}><div className="min-w-[660px]">
        <div aria-hidden className="relative h-[170px]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full"><defs><linearGradient id="nd-temp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b7fff" stopOpacity=".28" /><stop offset="1" stopColor="#2b7fff" stopOpacity="0" /></linearGradient></defs><path d={`M${line}L${x(H.length - 1)},100L${x(0)},100Z`} fill="url(#nd-temp)" /><path d={`M${line}`} fill="none" stroke="#2b7fff" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
          {H.map((h, i) => <span key={i} className="absolute" style={{ left: `${x(i)}%`, top: `${y(h.temp)}%` }}><span className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#2b7fff]" style={{ width: i ? 12 : 16, height: i ? 12 : 16, background: i ? undefined : "#155dfc" }} /><strong className="absolute bottom-[11px] -translate-x-1/2 text-[15px]">{h.temp}°</strong></span>)}
        </div>
        <ol className="flex pt-2">{H.map((h, i) => <li key={i} className={`flex-1 text-center text-[13px] ${i ? "text-[var(--nd-muted)]" : "font-bold text-[#155dfc]"}`}><span className="sr-only">{h.temp}° · </span>{h.time}</li>)}</ol>
      </div></div></section>
  );
}

export function NdWeather() {
  // Relevé redemandé toutes les 3 minutes et au retour sur l'onglet ; sans réponse, toutes les 20 secondes.
  const q = trpc.catalog.weather.useQuery(undefined, { staleTime: 60_000, refetchOnWindowFocus: true, refetchInterval: query => (query.state.data ? 180_000 : 20_000) });
  const minutes = tunisMinutes(useNow(10_000));
  return (
    <Page here={["Météo", "الطقس", "Weather"]} title={["Météo à Ras Jebel", "الطقس في رأس الجبل", "Weather in Ras Jebel"]} intro={["Le temps qu'il fait et les prévisions pour organiser votre journée.", "حالة الطقس والتوقعات لتنظيم يومك.", "Current conditions and forecast to plan your day."]}>
      {locale => {
        const t = (x: T3) => tr(x, locale); const w = q.data; if (q.isLoading) return <Skeleton h="h-96" />;
        if (!w) return <div role="status" className="nd-card flex flex-col items-center gap-4 p-10 text-center"><Cloud size={36} className="text-[var(--nd-brand)]" aria-hidden /><p className="font-bold">{t(["La météo ne répond pas pour le moment.", "خدمة الطقس غير متاحة حاليًا.", "Weather is not responding right now."])}</p><button type="button" className="nd-btn nd-btn--m" disabled={q.isFetching} onClick={() => q.refetch()}>{t(q.isFetching ? ["Chargement…", "جارٍ التحميل…", "Loading…"] : ["Réessayer", "إعادة المحاولة", "Try again"])}</button></div>;
        const rise = toMinutes(w.sunrise || "06:30"); const set = toMinutes(w.sunset || "18:30");
        const time = skyTime(minutes, rise, set); const clock = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
        const wind = -Math.sin((w.windDirection * Math.PI) / 180) * w.windSpeed;
        const uv: T3 = w.uvMax >= 8 ? ["Très fort", "قوي جدًا", "Very high"] : w.uvMax >= 6 ? ["Fort", "قوي", "High"] : w.uvMax >= 3 ? ["Modéré", "متوسط", "Moderate"] : ["Faible", "ضعيف", "Low"]; const sea: T3 | null = w.sea && (w.sea.wave >= 2.5 ? ["Mer forte", "بحر هائج", "Rough sea"] : w.sea.wave >= 1.25 ? ["Mer agitée", "بحر مضطرب", "Moderate sea"] : w.sea.wave >= 0.5 ? ["Mer peu agitée", "بحر قليل الاضطراب", "Slight sea"] : ["Mer calme", "بحر هادئ", "Calm sea"]);
        const stat = (Icon: LucideIcon, label: T3, value: string, note?: string) => <div className="flex items-start gap-3"><Icon size={20} className="mt-0.5 shrink-0 text-white/80" aria-hidden /><div><dt className="text-[13.5px] text-white/80">{t(label)}</dt><dd className="text-[17px] font-bold"><bdi dir="ltr">{value}</bdi></dd>{note && <dd className="text-[12.5px] text-white/80">{note}</dd>}</div></div>;
        const card = (Icon: LucideIcon, color: string, soft: string, label: T3, value: string, note?: string) => <section className="nd-card flex items-center gap-4 p-5" style={{ borderColor: `${color}40` }}><span className="grid size-12 shrink-0 place-items-center rounded-full" style={{ background: soft, color }}><Icon size={26} aria-hidden /></span><div><h2 className="text-[13.5px] text-[var(--nd-muted)]">{t(label)}</h2><p className="text-[21px] font-extrabold leading-tight">{value}</p>{note && <p className="text-[13px] text-[var(--nd-ink-2)]">{note}</p>}</div></section>;
        return (
          <>
            <Sky code={w.weatherCode} time={time} wind={wind} wave={w.sea?.wave ?? 0.5} footer={<>
              <dl className="grid grid-cols-2 gap-5 lg:grid-cols-4">
                {stat(Wind, ["Vent", "الرياح", "Wind"], `${w.windSpeed} km/h`, `${t(COMPASS[Math.round(w.windDirection / 45) % 8])} · ${t(["rafales", "هبّات", "gusts"])} ${w.windGusts}`)}
                {stat(Droplets, ["Humidité", "الرطوبة", "Humidity"], `${w.humidity}%`)}
                {stat(Gauge, ["Pression", "الضغط", "Pressure"], `${w.pressure} hPa`)}
                {stat(Umbrella, ["Pluie aujourd'hui", "أمطار اليوم", "Rain today"], `${w.forecast[0]?.rain ?? 0}%`)}
              </dl>
              <p className="mt-5 flex items-center gap-2 text-[13px] text-white/80"><Clock size={15} aria-hidden />{t(["Mis à jour à", "آخر تحديث", "Updated at"])} <bdi dir="ltr">{new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis" }).format(new Date(w.updatedAt))}</bdi></p>
            </>}>
              <p className="text-[14px] font-semibold text-white/90">{t(["En ce moment", "الآن", "Right now"])} · {t(time.name)} · <bdi dir="ltr">{clock}</bdi></p>
              <strong dir="ltr" className="mt-1 block w-fit text-[88px] font-extrabold leading-none sm:text-[120px]">{w.temperature}°</strong>
              <p className="mt-3 text-[26px] font-bold leading-tight">{locale === "ar" ? w.conditionAr : locale === "en" ? w.conditionEn : w.conditionFr}</p>
              <p className="mt-1 text-[15px]">{t(["Ressenti", "المحسوسة", "Feels like"])} <bdi dir="ltr">{w.feelsLike}°</bdi> · {t(["min", "الدنيا", "low"])} <bdi dir="ltr">{w.minTemp}°</bdi> · {t(["max", "القصوى", "high"])} <bdi dir="ltr">{w.maxTemp}°</bdi></p>
              <p className="mt-5 inline-flex items-center gap-2.5 rounded-xl bg-[#0b3f9c]/60 px-4 py-2.5 text-[15px] font-semibold"><Umbrella size={18} className="shrink-0" aria-hidden />{t(advice(w, time.day))}</p>
            </Sky>
            <section className="nd-card p-5 sm:p-6"><h2 className="mb-4 text-[19px] font-bold">{t(["Prévisions sur 5 jours", "توقعات 5 أيام", "5-day forecast"])}</h2>
              <ul className="grid gap-3 sm:grid-cols-5">{w.forecast.slice(1, 6).map(f => { const I = icon(f.code); const c = weatherTint(f.code); return (
                <li key={f.date} className="border border-[#e4edf7] bg-[#f8fbff] grid grid-cols-[1fr_auto_auto] items-center gap-x-4 rounded-2xl px-4 py-3 sm:flex sm:flex-col sm:gap-2 sm:py-5 sm:text-center">
                  <h3 className="text-[15px] font-bold first-letter:uppercase">{day(f.date, locale)}</h3><I size={36} strokeWidth={1.8} style={{ color: c.color, fill: c.fill }} aria-hidden />
                  <p dir="ltr" className="text-[17px]"><strong>{f.maxTemp}°</strong> <span className="text-[var(--nd-muted)]">{f.minTemp}°</span></p>
                  <p className="text-[14px] text-[var(--nd-ink-2)]">{t(words(f.code))}</p><p className="col-start-3 flex items-center gap-1 text-[13.5px] font-semibold text-[#0069a8]"><Droplets size={14} aria-hidden /><span className="sr-only">{t(["Risque de pluie", "احتمال المطر", "Chance of rain"])}</span><bdi dir="ltr">{f.rain}%</bdi></p>
                </li>); })}</ul></section>
            {w.hourly.length > 1 && <Hours w={w} locale={locale} />}
            <div className="grid gap-4 sm:grid-cols-2">
              {w.sunrise && card(Sunrise, "#f08c00", "#fff0cc", ["Lever du soleil", "شروق الشمس", "Sunrise"], w.sunrise)}
              {w.sunset && card(Sunset, "#f0532d", "#ffe6dc", ["Coucher du soleil", "غروب الشمس", "Sunset"], w.sunset)}
              {card(Sun, w.uvMax >= 6 ? "#d9480f" : w.uvMax >= 3 ? "#c77700" : "#007a55", w.uvMax >= 6 ? "#ffe8dc" : w.uvMax >= 3 ? "#fff3cf" : "#e3f8ee", ["Indice UV du jour", "مؤشر الأشعة اليوم", "UV index today"], t(uv), `${t(["Indice", "المؤشر", "Index"])} : ${w.uvMax}`)}
              {w.sea && sea && card(Waves, "#0084d1", "#dff2fe", ["Au large de Ras Jebel", "قبالة رأس الجبل", "Off Ras Jebel"], t(sea), `${t(["Vagues", "الأمواج", "Waves"])} ${w.sea.wave} m · ${t(["eau", "الماء", "water"])} ${w.sea.temperature}°`)}
            </div>
            <Source><span>{t(["Source", "المصدر", "Source"])} : <a href={w.sourceUrl} target="_blank" rel="noreferrer" className="nd-link">Open-Meteo</a></span></Source>
          </>
        );
      }}
    </Page>
  );
}
