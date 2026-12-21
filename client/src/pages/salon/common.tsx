import { CSSProperties, ReactNode, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Moon, Sun } from "lucide-react";
import { readableAccent, textOn } from "@shared/salon";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import "./salon.css";

export type Theme = "light" | "dark";
export const BACKGROUNDS: Record<Theme, string> = { light: "#ffffff", dark: "#16211f" };

export const brandStyle = (accent: string, theme: Theme) => ({ "--s-brand": accent, "--s-on-brand": textOn(accent), "--s-accent": readableAccent(accent, BACKGROUNDS[theme]) }) as CSSProperties;

/** Le thème choisi par le salon, que chaque visiteur peut changer pour lui-même. */
export function useSalonTheme(fallback: Theme | undefined) {
  const [own, setOwn] = useState(() => localStorage.getItem("rj-salon-theme") as Theme | null);
  const theme = own ?? fallback ?? "light";
  const toggle = () => { const next = theme === "dark" ? "light" : "dark"; localStorage.setItem("rj-salon-theme", next); setOwn(next); };
  return { theme, toggle };
}

export function ThemeButton({ theme, toggle, locale }: { theme: Theme; toggle: () => void; locale: Locale }) {
  return <button type="button" className="s-ghost" onClick={toggle} aria-label={theme === "dark" ? tr(["Passer en mode clair", "الوضع الفاتح", "Switch to light mode"], locale) : tr(["Passer en mode sombre", "الوضع الداكن", "Switch to dark mode"], locale)}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>;
}

export function LanguageSelect({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  return <select aria-label="Langue / اللغة / Language" value={locale} onChange={e => setLocale(e.target.value as Locale)} className="s-ghost"><option value="ar">العربية</option><option value="fr">Français</option><option value="en">English</option></select>;
}

export function Avatar({ name, photo, className = "h-11 w-11" }: { name: string; photo: string | null; className?: string }) {
  if (photo) return <img src={photo} alt="" className={`${className} shrink-0 rounded-full object-cover`} />;
  return <span aria-hidden className={`${className} grid shrink-0 place-items-center rounded-full border border-current font-black s-accent`}>{Array.from(name)[0]?.toUpperCase()}</span>;
}

export const STATE_LABEL: Record<string, T3> = {
  open: ["Ouvert", "مفتوح", "Open"], closed: ["Fermé", "مغلق", "Closed"], paused: ["En pause", "متوقف مؤقتاً", "Paused"], disabled: ["File non activée", "الطابور غير مفعّل", "Queue not enabled"],
};
export const minutes = (n: number, locale: Locale) => tr([`${n} min`, `${n} دق`, `${n} min`], locale);

export function Notice({ children }: { children: ReactNode }) {
  return <p role="status" className="s-card p-6 text-center font-bold">{children}</p>;
}

export function useQr(url: string) {
  const [src, setSrc] = useState("");
  useEffect(() => { let live = true; if (url) QRCode.toDataURL(url, { width: 1200, margin: 2 }).then(data => { if (live) setSrc(data); }).catch(() => undefined); return () => { live = false; }; }, [url]);
  return src;
}

/* --------------------------------- Sonnerie --------------------------------- */
let audio: AudioContext | null = null;
/** À appeler depuis un clic : les navigateurs bloquent le son sinon. */
export async function enableSound() {
  audio ??= new AudioContext();
  await audio.resume();
}
export function chime() {
  if (!audio || audio.state !== "running") return;
  [880, 1109, 1319].forEach((frequency, i) => {
    const start = audio!.currentTime + i * 0.22;
    const tone = audio!.createOscillator(); const gain = audio!.createGain();
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start); gain.gain.exponentialRampToValueAtTime(0.4, start + 0.03); gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
    tone.connect(gain).connect(audio!.destination); tone.start(start); tone.stop(start + 0.75);
  });
}

/** Réduit une photo avant l'envoi : elle est stockée en base et chargée par tous les écrans. */
export async function shrinkImage(file: File, maxSide: number) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff"; context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.7, 0.5]) { const data = canvas.toDataURL("image/jpeg", quality); if (data.length < 850_000) return data; }
  throw new Error("Image trop lourde");
}
