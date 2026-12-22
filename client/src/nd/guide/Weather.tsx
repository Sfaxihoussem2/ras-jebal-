import { Cloud, CloudLightning, CloudMoon, CloudRain, CloudSun, Droplets, Gauge, Moon, Navigation2, Sun, Sunrise, Sunset, Umbrella, Waves, Wind, type LucideIcon } from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../../server/routers";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { EmptyState, Skeleton } from "../listing";
import { Page, Source, toMinutes, tunisMinutes, useNow } from "./Guide";

/* Météo : maintenant et course du soleil, courbe sur 24 h, semaine en barres, vent et mer. */
type W = NonNullable<inferRouterOutputs<AppRouter>["catalog"]["weather"]>;
const icon = (code: number, night = false): LucideIcon => (code === 0 ? (night ? Moon : Sun) : code <= 2 ? (night ? CloudMoon : CloudSun) : code <= 48 ? Cloud : code < 95 ? CloudRain : CloudLightning);
const words = (code: number): T3 => (code === 0 ? ["Dégagé", "صافٍ", "Clear"] : code <= 2 ? ["Éclaircies", "غائم جزئيًا", "Partly cloudy"] : code === 3 ? ["Couvert", "غائم", "Overcast"] : code <= 48 ? ["Brume", "ضباب", "Mist"] : code < 95 ? ["Pluie", "أمطار", "Rain"] : ["Orages", "عواصف رعدية", "Storms"]);
const COMPASS: T3[] = [["Nord", "شمالية", "North"], ["Nord-est", "شمالية شرقية", "North-east"], ["Est", "شرقية", "East"], ["Sud-est", "جنوبية شرقية", "South-east"], ["Sud", "جنوبية", "South"], ["Sud-ouest", "جنوبية غربية", "South-west"], ["Ouest", "غربية", "West"], ["Nord-ouest", "شمالية غربية", "North-west"]];
const day = (date: string, i: number, l: Locale) => (i === 0 ? tr(["Aujourd'hui", "اليوم", "Today"], l) : new Intl.DateTimeFormat(l === "ar" ? "ar-TN" : l === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)));

/** Un seul conseil, le plus utile pour les prochaines heures. */
function advice(w: W): T3 {
  const soon = w.hourly.slice(0, 12); const wet = soon.find(h => h.rain >= 50);
  if (soon.some(h => h.code >= 95)) return ["Risque d'orage dans les prochaines heures : restez à l'abri.", "احتمال عواصف رعدية في الساعات القادمة: ابقَ في مكان آمن.", "Storms possible in the next hours: stay under cover."];
  if (wet) return [`Pluie probable vers ${wet.time} : prenez un parapluie.`, `أمطار محتملة حوالي ${wet.time}: خذ مظلّتك.`, `Rain likely around ${wet.time}: take an umbrella.`];
  if (w.windGusts >= 50) return [`Rafales jusqu'à ${w.windGusts} km/h : prudence au bord de la mer.`, `هبّات رياح تصل إلى ${w.windGusts} كم/س: احذر قرب البحر.`, `Gusts up to ${w.windGusts} km/h: take care by the sea.`];
  if (w.isDay && w.uvMax >= 6) return ["Soleil fort : protégez-vous entre 11 h et 16 h.", "شمس قوية: احمِ نفسك بين 11 و16.", "Strong sun: protect yourself between 11:00 and 16:00."];
  if (w.feelsLike <= 8) return ["Il fait froid : couvrez-vous bien.", "الطقس بارد: ارتدِ ملابس دافئة.", "It is cold: wrap up."];
  return ["Pas de pluie prévue dans les prochaines heures.", "لا أمطار متوقّعة في الساعات القادمة.", "No rain expected in the next few hours."];
}

/** Course du soleil : arc du lever au coucher, avec sa position actuelle. */
function SunPath({ w, minutes, locale }: { w: W; minutes: number; locale: Locale }) {
  if (!w.sunrise || !w.sunset) return null;
  const a = toMinutes(w.sunrise); const b = toMinutes(w.sunset); const p = (minutes - a) / (b - a); const up = p >= 0 && p <= 1; const x = 120 - 100 * Math.cos(Math.PI * p); const y = 110 - 90 * Math.sin(Math.PI * p); const light = b - a;
  return (
    <figure className="m-0 w-full max-w-[320px]" dir="ltr"><svg viewBox="0 0 240 122" role="img" aria-label={tr([`Lever du soleil à ${w.sunrise}, coucher à ${w.sunset}`, `شروق الشمس ${w.sunrise}، الغروب ${w.sunset}`, `Sunrise at ${w.sunrise}, sunset at ${w.sunset}`], locale)} className="w-full"><path d="M20 110a100 90 0 0 1 200 0" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" strokeDasharray="4 5" />{up && <path d={`M20 110A100 90 0 0 1 ${x} ${y}`} fill="none" stroke="#ffd27a" strokeWidth="3" strokeLinecap="round" />}<path d="M4 110h232" stroke="#fff" strokeOpacity=".4" />{up && <><circle cx={x} cy={y} r="15" fill="#ffd27a" opacity=".3" /><circle cx={x} cy={y} r="8" fill="#ffd27a" /></>}<text x="120" y="86" textAnchor="middle" fill="#fff" fontSize="21" fontWeight="800">{Math.floor(light / 60)} h {String(light % 60).padStart(2, "0")}</text><text x="120" y="102" textAnchor="middle" fill="#fff" fillOpacity=".8" fontSize="10.5">{tr(["de jour", "ساعات النهار", "of daylight"], locale)}</text></svg>
      <figcaption className="flex justify-between text-[14px]"><span className="flex items-center gap-1.5"><Sunrise size={17} aria-hidden /><strong>{w.sunrise}</strong></span><span className="flex items-center gap-1.5"><strong>{w.sunset}</strong><Sunset size={17} aria-hidden /></span></figcaption></figure>
  );
}

function Hours({ w, locale }: { w: W; locale: Locale }) {
  const H = w.hourly; const step = 58; const lo = Math.min(...H.map(h => h.temp)); const hi = Math.max(...H.map(h => h.temp)); const y = (t: number) => 62 - ((t - lo) / Math.max(1, hi - lo)) * 38; const x = (i: number) => step / 2 + i * step; const width = H.length * step;
  const night = (t: string) => !!w.sunrise && (toMinutes(t) < toMinutes(w.sunrise) || toMinutes(t) >= toMinutes(w.sunset));
  return (
    <section className="nd-card p-5"><h2 className="mb-3 text-[19px] font-bold">{tr(["Les 24 prochaines heures", "الـ24 ساعة القادمة", "Next 24 hours"], locale)}</h2>
      <div className="overflow-x-auto pb-2" dir="ltr" tabIndex={0} role="group" aria-label={tr(["Heure par heure", "ساعة بساعة", "Hour by hour"], locale)}><div style={{ width }} className="relative">
        <ol className="flex">{H.map((h, i) => { const I = icon(h.code, night(h.time)); return <li key={i} style={{ width: step }} className="flex shrink-0 flex-col items-center gap-1.5 text-[13px]"><span className={i ? "text-[var(--nd-muted)]" : "font-bold text-[var(--nd-brand)]"}>{i ? h.time : tr(["Mainten.", "الآن", "Now"], locale)}</span><I size={22} className="text-[var(--nd-brand)]" aria-label={tr(words(h.code), locale)} /><span className="mt-[74px] font-bold">{h.temp}°</span><span aria-hidden className="flex h-8 w-6 items-end overflow-hidden rounded bg-[var(--nd-bg)]"><span className="w-full bg-[#7fb3bd]" style={{ height: `${h.rain}%` }} /></span><span className="text-[12px] text-[var(--nd-muted)]">{h.rain}%</span></li>; })}</ol>
        <svg aria-hidden width={width} height="74" className="pointer-events-none absolute left-0 top-[52px]"><path d={`M${H.map((h, i) => `${x(i)},${y(h.temp)}`).join("L")}L${x(H.length - 1)},74L${x(0)},74Z`} fill="var(--nd-brand-soft)" /><path d={`M${H.map((h, i) => `${x(i)},${y(h.temp)}`).join("L")}`} fill="none" stroke="var(--nd-brand)" strokeWidth="2.5" strokeLinejoin="round" />{H.map((h, i) => <circle key={i} cx={x(i)} cy={y(h.temp)} r={i ? 3 : 5.5} fill={i ? "#fff" : "var(--nd-promo)"} stroke={i ? "var(--nd-brand)" : "#fff"} strokeWidth="2" />)}</svg>
      </div></div><p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-[var(--nd-muted)]"><Umbrella size={14} aria-hidden />{tr(["Les colonnes montrent la probabilité de pluie.", "الأعمدة تبيّن احتمال الأمطار.", "Bars show the chance of rain."], locale)}</p></section>
  );
}

export function NdWeather() {
  const q = trpc.catalog.weather.useQuery(undefined, { staleTime: 900_000, refetchInterval: 900_000 }); const minutes = tunisMinutes(useNow(60_000));
  return (
    <Page here={["Météo", "الطقس", "Weather"]} title={["Météo à Ras Jebel", "الطقس في رأس الجبل", "Weather in Ras Jebel"]}>
      {locale => {
        const t = (x: T3) => tr(x, locale); const w = q.data; if (q.isLoading) return <Skeleton h="h-96" />;
        if (!w) return <EmptyState text={t(["La météo ne répond pas pour le moment. Réessayez dans quelques minutes.", "خدمة الطقس غير متاحة حاليًا. أعد المحاولة بعد دقائق.", "Weather is not responding right now. Try again in a few minutes."])} locale={locale} />;
        const Now = icon(w.weatherCode, !w.isDay); const lo = Math.min(...w.forecast.map(f => f.minTemp)); const span = Math.max(1, Math.max(...w.forecast.map(f => f.maxTemp)) - lo);
        const uv: T3 = w.uvMax >= 8 ? ["Très fort", "قوي جدًا", "Very high"] : w.uvMax >= 6 ? ["Fort", "قوي", "High"] : w.uvMax >= 3 ? ["Modéré", "متوسط", "Moderate"] : ["Faible", "ضعيف", "Low"]; const sea: T3 | null = w.sea && (w.sea.wave >= 2.5 ? ["Mer forte", "بحر هائج", "Rough sea"] : w.sea.wave >= 1.25 ? ["Mer agitée", "بحر مضطرب", "Moderate sea"] : w.sea.wave >= 0.5 ? ["Mer peu agitée", "بحر قليل الاضطراب", "Slight sea"] : ["Mer calme", "بحر هادئ", "Calm sea"]);
        const tile = (Icon: LucideIcon, label: T3, value: string, note: string) => <div className="nd-card flex flex-col gap-1 p-4"><span className="flex items-center gap-2 text-[13px] text-[var(--nd-muted)]"><Icon size={16} className="text-[var(--nd-brand)]" aria-hidden />{t(label)}</span><strong className="text-[21px]"><bdi dir="ltr">{value}</bdi></strong><span className="text-[13px] text-[var(--nd-ink-2)]">{note}</span></div>;
        return (
          <>
            <section className={`grid items-center gap-8 rounded-2xl p-6 text-white sm:p-9 lg:grid-cols-[1fr_auto] ${w.isDay ? "bg-[linear-gradient(120deg,#0b4a57,#1b7f92)]" : "bg-[linear-gradient(120deg,#0a2a33,#123f4a)]"}`}>
              <div><p className="text-[14px] font-semibold text-white/80">{t(["En ce moment", "الآن", "Right now"])}</p><div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-2"><strong dir="ltr" className="text-[84px] font-extrabold leading-none sm:text-[104px]">{w.temperature}°</strong><div><Now size={48} strokeWidth={1.5} aria-hidden /><p className="mt-1 text-[21px] font-bold">{locale === "ar" ? w.conditionAr : locale === "en" ? w.conditionEn : w.conditionFr}</p><p className="text-[15px] text-white/85">{t(["Ressenti", "المحسوسة", "Feels like"])} <bdi dir="ltr">{w.feelsLike}°</bdi> · <bdi dir="ltr">{w.minTemp}° / {w.maxTemp}°</bdi></p></div></div><p className="mt-5 inline-flex items-center gap-2.5 rounded-xl bg-white/15 px-4 py-3 text-[15px] font-semibold"><Umbrella size={18} className="shrink-0" aria-hidden />{t(advice(w))}</p></div>
              <SunPath {...{ w, minutes, locale }} />
            </section>
            {w.hourly.length > 1 && <Hours w={w} locale={locale} />}
            <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
              <section className="nd-card p-5"><h2 className="mb-1 text-[19px] font-bold">{t(["La semaine", "هذا الأسبوع", "This week"])}</h2><ul className="divide-y divide-[var(--nd-line-soft)]">{w.forecast.map((f, i) => { const I = icon(f.code); return <li key={f.date} className="grid grid-cols-[minmax(84px,1fr)_auto_minmax(90px,1.6fr)] items-center gap-3 py-3 sm:grid-cols-[130px_120px_1fr]"><span className={`text-[14.5px] first-letter:uppercase ${i ? "" : "font-bold"}`}>{day(f.date, i, locale)}</span><span className="flex items-center gap-2 text-[13px]"><I size={22} className="shrink-0 text-[var(--nd-brand)]" aria-hidden /><span className="hidden sm:inline">{t(words(f.code))}</span>{f.rain >= 20 && <bdi dir="ltr" className="font-semibold text-[#2d7f90]">{f.rain}%</bdi>}</span><span dir="ltr" className="flex items-center gap-2 text-[14px]"><span className="w-7 text-end text-[var(--nd-muted)]">{f.minTemp}°</span><span aria-hidden className="relative h-2 flex-1 rounded-full bg-[var(--nd-line-soft)]"><span className="absolute inset-y-0 rounded-full bg-[linear-gradient(90deg,#7fb3bd,#e8a15c)]" style={{ left: `${((f.minTemp - lo) / span) * 100}%`, right: `${100 - ((f.maxTemp - lo) / span) * 100}%` }} /></span><strong className="w-7">{f.maxTemp}°</strong></span></li>; })}</ul></section>
              <div className="grid grid-cols-2 gap-4">
                {w.sea && sea && <section className="col-span-2 flex items-center gap-4 rounded-2xl bg-[var(--nd-brand-soft)] p-5"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--nd-brand)] text-white"><Waves size={24} aria-hidden /></span><div><h2 className="text-[13px] text-[var(--nd-muted)]">{t(["Au large de Ras Jebel", "قبالة رأس الجبل", "Off Ras Jebel"])}</h2><p className="text-[19px] font-extrabold">{t(sea)}</p><p className="text-[14px]">{t(["Vagues", "الأمواج", "Waves"])} <bdi dir="ltr">{w.sea.wave} m</bdi> · {t(["eau", "الماء", "water"])} <bdi dir="ltr">{w.sea.temperature}°</bdi></p></div></section>}
                <div className="nd-card flex flex-col gap-1 p-4"><span className="flex items-center gap-2 text-[13px] text-[var(--nd-muted)]"><Wind size={16} className="text-[var(--nd-brand)]" aria-hidden />{t(["Vent", "الرياح", "Wind"])}</span><span className="flex items-center justify-between"><strong className="text-[21px]"><bdi dir="ltr">{w.windSpeed} km/h</bdi></strong><Navigation2 size={20} aria-hidden className="text-[var(--nd-promo)]" style={{ transform: `rotate(${w.windDirection + 180}deg)` }} /></span><span className="text-[13px] text-[var(--nd-ink-2)]">{t(COMPASS[Math.round(w.windDirection / 45) % 8])} · {t(["rafales", "هبّات", "gusts"])} <bdi dir="ltr">{w.windGusts}</bdi></span></div>
                {tile(Droplets, ["Humidité", "الرطوبة", "Humidity"], `${w.humidity}%`, t(w.humidity >= 80 ? ["Air très humide", "هواء رطب جدًا", "Very humid"] : w.humidity >= 50 ? ["Normale", "عادية", "Normal"] : ["Air sec", "هواء جاف", "Dry air"]))}
                {tile(Sun, ["Indice UV du jour", "مؤشر الأشعة اليوم", "UV index today"], String(w.uvMax), t(uv))}
                {tile(Gauge, ["Pression", "الضغط", "Pressure"], `${w.pressure} hPa`, t(w.pressure >= 1018 ? ["Haute, temps stable", "مرتفع، طقس مستقر", "High, settled"] : w.pressure >= 1005 ? ["Normale", "عادي", "Normal"] : ["Basse, temps variable", "منخفض، طقس متقلّب", "Low, unsettled"]))}
              </div>
            </div>
            <Source><span>{t(["Source", "المصدر", "Source"])} : <a href={w.sourceUrl} target="_blank" rel="noreferrer" className="nd-link">Open-Meteo</a> · {t(["mis à jour à", "آخر تحديث", "updated at"])} <bdi dir="ltr">{new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis" }).format(new Date(w.updatedAt))}</bdi></span></Source>
          </>
        );
      }}
    </Page>
  );
}
