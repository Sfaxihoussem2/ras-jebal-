import type { CSSProperties, ReactNode } from "react";

/* Ciel animé de la page météo : purement décoratif, il suit le code météo, l'heure et l'état de la mer. */
export type SkyKind = "clear" | "clouds" | "overcast" | "fog" | "rain" | "snow" | "storm";
export const isSnow = (code: number) => (code >= 71 && code <= 77) || code === 85 || code === 86;
export const skyKind = (code: number): SkyKind => (code === 0 ? "clear" : code <= 2 ? "clouds" : code === 3 ? "overcast" : code <= 48 ? "fog" : code >= 95 ? "storm" : isSnow(code) ? "snow" : "rain");

/* Une couleur vive par temps. Le côté foncé est toujours sous le texte (--nd-sky s'inverse en arabe). */
const sky = (from: string, mid: string, to: string) => `linear-gradient(var(--nd-sky),${from},${mid} 55%,${to})`;
const SKY: Record<SkyKind, string> = {
  clear: sky("#0b62e6", "#0a8df0", "#19cdf7"), clouds: sky("#1d66e0", "#3a92ea", "#7fd0f5"), overcast: sky("#456fa8", "#5f8dc0", "#9cc3e2"), fog: sky("#54759a", "#7795b3", "#b3cbdc"),
  rain: sky("#155dfc", "#0a86f0", "#00d3f2"), snow: sky("#2b70d2", "#4f9fe8", "#a5e3fa"), storm: sky("#3a27b0", "#5b4be0", "#8f9bff"),
};
const DAWN = sky("#6d3bd8", "#e0527a", "#ffae3d");
const NIGHT = sky("#0e1756", "#1d3596", "#3a6fe0");
const CLOUD: Partial<Record<SkyKind, string>> = { clouds: "#ffffff", overcast: "#f1f5fa", rain: "#e9e4ff", snow: "#ffffff", storm: "#d5cdfa" };
/** Trait et remplissage des icônes, sur carte claire. */
export const weatherTint = (code: number): { color: string; fill: string } => ({
  clear: { color: "#f59e0b", fill: "#ffd84d" }, clouds: { color: "#3b8eea", fill: "#fff1b8" }, overcast: { color: "#a39dc4", fill: "#ebe8f7" }, fog: { color: "#94a3b8", fill: "#eef2f6" },
  rain: { color: "#4f39f6", fill: "#ddd6fe" }, snow: { color: "#38a5e8", fill: "#e0f4ff" }, storm: { color: "#7c3aed", fill: "#e2d5ff" },
})[skyKind(code)];

/* Positions fixes, réparties sans hasard : l'image ne saute pas à chaque mise à jour. */
const spread = (i: number, step: number) => (i * step) % 100;
/** Hauteur de repos des gouttes, quand les animations sont coupées. */
const rest = (i: number) => ({ "--nd-rest": `${spread(i, 37) * 0.7}%` }) as CSSProperties;
const drops = (code: number) => ([51, 56, 61, 66, 80].includes(code) ? 45 : [65, 67, 82].includes(code) || code >= 95 ? 120 : 80);

function CloudShape({ top, start, width, opacity, seconds, tint = "#fff" }: { top: string; start: string; width: number; opacity: number; seconds: number; tint?: string }) {
  return <svg viewBox="0 0 120 60" width={width} className="nd-sky-cloud absolute origin-top overflow-visible max-sm:scale-[.55]" style={{ top, insetInlineStart: start, opacity, animationDuration: `${seconds}s` }}><path fill={tint} d="M28 56a20 20 0 0 1-2-40 28 28 0 0 1 52-6 22 22 0 0 1 32 20 13 13 0 0 1-4 26z" /></svg>;
}

/** `progress` : avancée du soleil (ou de la lune), de 0 au lever à 1 au coucher. */
export function Sky({ code, day, progress, wave, children, footer }: { code: number; day: boolean; progress: number; wave: number; children: ReactNode; footer: ReactNode }) {
  const kind = skyKind(code); const tint = CLOUD[kind]; const p = Math.min(1, Math.max(0, progress)); const wet = kind === "rain" || kind === "storm";
  const seen = kind === "clear" || kind === "clouds"; const low = seen && (p < 0.09 || p > 0.91); const grey = !seen; const swell = Math.min(26, 12 + wave * 6);
  const hill = `M0 ${20 - swell / 2}${Array.from({ length: 8 }, (_, i) => `q50 ${i % 2 ? swell : -swell} 100 0`).join("")}V40H0Z`;
  return (
    <section className="relative isolate overflow-hidden rounded-2xl text-white shadow-[0_12px_30px_-12px_#0a86f066] [--nd-sky:115deg] rtl:[--nd-sky:245deg]" style={{ background: grey ? SKY[kind] : !day ? NIGHT : low ? DAWN : SKY[kind] }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {!day && seen && Array.from({ length: 34 }, (_, i) => <span key={i} className="nd-sky-star absolute rounded-full bg-white" style={{ left: `${spread(i * i + 3, 37.31)}%`, top: `${spread(i * i * i + 5, 19.73) * 0.6}%`, width: i % 4 ? 2 : 3, height: i % 4 ? 2 : 3, animationDelay: `${-(i % 7)}s` }} />)}
        {seen && <div className="absolute end-[6%] top-[5%] h-[38%] w-[36%] sm:h-[42%] sm:w-[42%]"><span className={`${day ? `nd-sky-sun ${low ? "bg-[radial-gradient(circle_at_40%_35%,#ffd36b,#ff7a2f)]" : "bg-[radial-gradient(circle_at_40%_35%,#fff3a6,#ffc91f_60%,#ffa800)]"}` : "bg-[#eef3f4] shadow-[0_0_40px_#ffffff55]"} absolute size-14 -translate-y-1/2 rounded-full sm:size-20`} style={{ insetInlineStart: `calc(${p} * (100% - 80px))`, top: `${90 - 70 * Math.sin(Math.PI * p)}%` }}>{!day && <><i className="absolute start-[22%] top-[28%] size-[18%] rounded-full bg-[#cfdadd]" /><i className="absolute start-[55%] top-[52%] size-[24%] rounded-full bg-[#cfdadd]" /></>}</span></div>}
        {kind === "clouds" && <><CloudShape tint={tint} top="13%" start="58%" width={170} opacity={0.85} seconds={26} /><CloudShape tint={tint} top="9%" start="80%" width={110} opacity={0.6} seconds={34} /></>}
        {grey && kind !== "fog" && <><CloudShape tint={tint} top="-6%" start="38%" width={250} opacity={0.4} seconds={30} /><CloudShape tint={tint} top="4%" start="64%" width={300} opacity={0.6} seconds={24} /><CloudShape tint={tint} top="-9%" start="82%" width={230} opacity={0.5} seconds={36} /><CloudShape tint={tint} top="-12%" start="4%" width={210} opacity={0.14} seconds={40} /></>}
        {kind === "fog" && [14, 30, 46, 60].map((top, i) => <span key={top} className="nd-sky-cloud absolute h-10 w-[130%] rounded-full bg-white/15 blur-xl" style={{ top: `${top}%`, left: "-15%", animationDuration: `${18 + i * 6}s` }} />)}
        {wet && <div className="absolute inset-0" dir="ltr">{Array.from({ length: drops(code) }, (_, i) => <span key={i} className="nd-sky-rain absolute w-[1.5px] rounded-full bg-gradient-to-b from-transparent to-white/70" style={{ ...rest(i), left: `${spread(i, 61.8)}%`, height: 18 + (i % 4) * 6, animationDuration: `${0.9 + (i % 5) * 0.13}s`, animationDelay: `${-spread(i, 37) / 50}s` }} />)}</div>}
        {kind === "snow" && Array.from({ length: 40 }, (_, i) => <span key={i} className="nd-sky-rain absolute size-1.5 rounded-full bg-white/80" style={{ ...rest(i), left: `${spread(i, 61.8)}%`, animationDuration: `${6 + (i % 5)}s`, animationDelay: `${-spread(i, 37) / 10}s` }} />)}
        {kind === "storm" && <><span className="nd-sky-flash absolute inset-0 bg-white" /><svg viewBox="0 0 40 80" className="nd-sky-bolt absolute end-[20%] top-[22%] h-28"><path fill="#ffd27a" d="M24 0 6 44h12l-6 36 24-48H22z" /></svg></>}
      </div>
      <div className="px-6 pb-20 pt-7 sm:px-9 sm:pb-24 sm:pt-9">{children}</div>
      <div className="relative bg-[#0b4bb3] px-6 pb-6 pt-3 sm:px-9">
        <div aria-hidden dir="ltr" className="pointer-events-none absolute inset-x-0 bottom-full h-10 overflow-hidden">
          <svg viewBox="0 0 800 40" preserveAspectRatio="none" className="nd-sky-wave absolute left-0 top-0 h-full w-[200%] opacity-50" style={{ animationDuration: "17s" }}><path d={hill} fill="#36b5f5" transform="translate(0 -5)" /></svg>
          <svg viewBox="0 0 800 40" preserveAspectRatio="none" className="nd-sky-wave absolute left-0 top-0 h-full w-[200%]" style={{ animationDuration: "11s", animationDirection: "reverse" }}><path d={hill} fill="#0b4bb3" transform="translate(0 7)" /></svg>
        </div>
        {footer}
      </div>
    </section>
  );
}
