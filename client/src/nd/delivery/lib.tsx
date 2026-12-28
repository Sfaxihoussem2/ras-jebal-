import { ReactNode, useEffect, useRef, useSyncExternalStore } from "react";
import { Bike, Cake, Check, Home, Store, X } from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import type { DeliveryStatus, PartStatus, PlaceKind, StoreKind, Vehicle } from "@shared/delivery";
import { round3 } from "@shared/delivery";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import type { AppRouter } from "../../../../server/routers";

/* Éléments communs aux espaces client, livreur, établissement et administration. */

type Out = inferRouterOutputs<AppRouter>["delivery"];
export type StoreFull = NonNullable<Out["store"]>;
export type Dish = StoreFull["items"][number];
export type Order = NonNullable<Out["track"]>;
export type PartnerStore = Out["partner"]["stores"][number];

export const dt = (n: number, locale: Locale) => `${n.toFixed(3).replace(".", ",")} ${locale === "ar" ? "د.ت" : "DT"}`;
export const clock = (d: string | Date, locale: Locale) => new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : "fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis" }).format(new Date(d));

export const PLACES: Record<PlaceKind, T3> = { home: ["Maison", "منزل", "House"], apartment: ["Appartement", "شقة", "Apartment"], work: ["Bureau", "مكتب", "Office"], other: ["Autre", "آخر", "Other"] };
export const KINDS: Record<StoreKind, T3> = { restaurant: ["Restaurant", "مطعم", "Restaurant"], patisserie: ["Pâtisserie", "مرطبات", "Pastry shop"] };
export const VEHICLE: Record<Vehicle, T3> = { scooter: ["Scooter", "دراجة نارية", "Scooter"], bike: ["Vélo", "دراجة", "Bicycle"], car: ["Voiture", "سيارة", "Car"] };
export const ORDER_STATUS: Record<DeliveryStatus, T3> = { placed: ["Recherche d'un livreur", "البحث عن موصّل", "Finding a courier"], assigned: ["Livreur trouvé", "تم إيجاد موصّل", "Courier found"], delivering: ["En route vers vous", "في الطريق إليك", "On its way"], delivered: ["Livrée", "تم التسليم", "Delivered"], cancelled: ["Annulée", "ملغاة", "Cancelled"] };
export const PART_STATUS: Record<PartStatus, T3> = { new: ["Commande reçue", "تم استلام الطلب", "Order received"], accepted: ["En préparation", "قيد التحضير", "Being prepared"], ready: ["Prête", "جاهزة", "Ready"], collected: ["Récupérée par le livreur", "استلمها الموصّل", "Picked up"], rejected: ["Refusée", "مرفوضة", "Declined"] };
export const DAYS: T3[] = [["Lundi", "الاثنين", "Monday"], ["Mardi", "الثلاثاء", "Tuesday"], ["Mercredi", "الأربعاء", "Wednesday"], ["Jeudi", "الخميس", "Thursday"], ["Vendredi", "الجمعة", "Friday"], ["Samedi", "السبت", "Saturday"], ["Dimanche", "الأحد", "Sunday"]];

const TONE = { wait: "bg-[#fff1e8] text-[#b54708]", ok: "bg-[var(--rj-lime,#dcfce9)] text-[var(--rj-forest,#123d2f)]", bad: "bg-[#fef3f2] text-[#b42318]", off: "bg-[#e3e8ef] text-[#475569]", neon: "bg-[var(--rj-neon,#2ef59a)] text-[var(--rj-ink,#07131f)]" };
export const Badge = ({ children, tone }: { children: ReactNode; tone: keyof typeof TONE }) => <span className={`inline-flex shrink-0 items-center rounded-full px-3 py-0.5 text-[13px] font-bold ${TONE[tone]}`}>{children}</span>;
export const orderTone = (s: DeliveryStatus): keyof typeof TONE => (s === "cancelled" ? "bad" : s === "placed" ? "wait" : "ok");
export const partTone = (s: PartStatus): keyof typeof TONE => (s === "rejected" ? "bad" : s === "new" || s === "accepted" ? "wait" : "ok");

/* ------------------------------- Panier et adresse ------------------------------- */
export type CartLine = { key: string; itemId: number; storeId: number; storeSlug: string; storeName: string; kind: StoreKind; point: { lat: number; lng: number } | null; name: string; image: string | null; unit: number; quantity: number; extras: string[]; extraNames: string[]; removed: string[]; note: string };
export type Place = { kind: PlaceKind; address: string; details: string; lat: number; lng: number };

/** Petit état partagé, gardé sur l'appareil et synchronisé entre les onglets. */
function persisted<T>(key: string, empty: T) {
  const listeners = new Set<() => void>();
  const load = (): T => { try { return (JSON.parse(localStorage.getItem(key) ?? "null") as T | null) ?? empty; } catch { return empty; } };
  let value = load();
  window.addEventListener("storage", e => { if (e.key === key) { value = load(); listeners.forEach(f => f()); } });
  const set = (next: T) => { value = next; try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* stockage plein ou refusé : l'état reste en mémoire */ } listeners.forEach(f => f()); };
  return { get: () => value, set, use: () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => value) };
}
const cartState = persisted<CartLine[]>("rj-delivery-cart", []);
export const placeState = persisted<Place | null>("rj-delivery-place", null);

export const cart = {
  add(line: Omit<CartLine, "key">) {
    const key = JSON.stringify([line.itemId, [...line.extras].sort(), [...line.removed].sort(), line.note]);
    const same = cartState.get().find(l => l.key === key);
    cartState.set(same ? cartState.get().map(l => (l === same ? { ...l, quantity: Math.min(20, l.quantity + line.quantity) } : l)) : [...cartState.get(), { ...line, key }]);
  },
  setQuantity(key: string, quantity: number) { cartState.set(cartState.get().flatMap(l => (l.key !== key ? [l] : quantity > 0 ? [{ ...l, quantity: Math.min(20, quantity) }] : []))); },
  clear() { cartState.set([]); },
};
export function useDeliveryCart() {
  const lines = cartState.use();
  const stores = Array.from(new Map(lines.map(l => [l.storeId, { id: l.storeId, slug: l.storeSlug, name: l.storeName, kind: l.kind, point: l.point }])).values());
  return { lines, stores, count: lines.reduce((n, l) => n + l.quantity, 0), subtotal: round3(lines.reduce((s, l) => s + l.unit * l.quantity, 0)) };
}

/* ------------------------------------ Trajet ------------------------------------ */
export type Stop = { key: string | number; title: ReactNode; note?: ReactNode; state: "todo" | "now" | "done" | "bad"; icon: "restaurant" | "patisserie" | "courier" | "home"; children?: ReactNode };
const ICON = { restaurant: Store, patisserie: Cake, courier: Bike, home: Home };
/** Le trajet de la commande : chaque établissement, le livreur, puis la maison. */
export function Route({ stops, dark = false }: { stops: Stop[]; dark?: boolean }) {
  return (
    <ol className="flex flex-col">{stops.map((s, i) => { const Icon = s.state === "done" ? Check : s.state === "bad" ? X : ICON[s.icon]; return (
      <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
        {i < stops.length - 1 && <span aria-hidden className={`absolute bottom-0 start-[19px] top-10 border-s-2 ${s.state === "done" ? (dark ? "border-[var(--rj-neon,#2ef59a)]" : "border-[var(--nd-brand)]") : dark ? "border-dashed border-white/20" : "border-dashed border-[var(--nd-field)]"}`} />}
        <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full ${s.state === "done" ? (dark ? "bg-[var(--rj-neon,#2ef59a)] text-[var(--rj-ink,#07131f)]" : "bg-[var(--nd-brand)] text-white") : s.state === "now" ? "bg-[var(--nd-promo)] text-white" : s.state === "bad" ? "bg-[#fef3f2] text-[var(--nd-danger)]" : dark ? "border-2 border-white/25 bg-[var(--rj-ink-700,#0f2942)] text-white/75" : "border-2 border-[var(--nd-field)] bg-white text-[var(--nd-muted)]"}`}><Icon size={18} /></span>
        <div className="min-w-0 flex-1 pt-1.5"><div className={`font-bold leading-tight ${dark ? "text-white" : ""}`}>{s.title}</div>{s.note && <div className={`mt-0.5 text-[14px] ${dark ? "text-white/70" : "text-[var(--nd-muted)]"}`}>{s.note}</div>}{s.children}</div>
      </li>); })}</ol>
  );
}

/* ----------------------------------- Fenêtre ----------------------------------- */
export function Modal({ title, onClose, locale, children, footer, wide }: { title: string; onClose: () => void; locale: Locale; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); document.body.style.overflow = "hidden"; return () => { d?.close(); document.body.style.overflow = ""; }; }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }} className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-2xl bg-white p-0 text-[var(--nd-ink)] backdrop:bg-black/50 sm:m-auto sm:rounded-2xl ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}>
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--nd-line)] px-5 py-3"><h2 className="text-[20px] font-extrabold"><bdi>{title}</bdi></h2><button type="button" onClick={onClose} aria-label={tr(["Fermer", "إغلاق", "Close"], locale)} className="grid size-10 place-items-center rounded-full hover:bg-[var(--nd-bg)]"><X size={20} /></button></div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="border-t border-[var(--nd-line)] p-4">{footer}</div>}
      </div>
    </dialog>
  );
}
export function Stepper({ value, onChange, min = 1, label, locale, variant = "light" }: { value: number; onChange: (n: number) => void; min?: number; label: string; locale: Locale; variant?: "light" | "dark" }) {
  const dark = variant === "dark";
  const b = dark
    ? "grid size-9 place-items-center rounded-full bg-white/12 text-[19px] font-bold text-white transition hover:bg-[var(--rj-neon,#2ef59a)] hover:text-[var(--rj-ink,#07131f)] disabled:opacity-35"
    : "grid size-10 place-items-center rounded-lg text-[20px] font-bold text-[var(--nd-brand)] hover:bg-[var(--nd-brand-soft)] disabled:opacity-35";
  return <div dir="ltr" className={`inline-flex shrink-0 items-center gap-1 ${dark ? "rounded-full bg-white/10 p-1 text-white" : "rounded-[10px] border border-[var(--nd-line)] bg-white"}`}><button type="button" className={b} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={tr([`Moins : ${label}`, `إنقاص: ${label}`, `Fewer: ${label}`], locale)}>−</button><span aria-live="polite" className="w-7 text-center font-bold">{value}</span><button type="button" className={b} disabled={value >= 20} onClick={() => onChange(value + 1)} aria-label={tr([`Plus : ${label}`, `زيادة: ${label}`, `More: ${label}`], locale)}>+</button></div>;
}
export const DishPhoto = ({ src, className }: { src: string | null; className: string }) => src ? <img src={src} alt="" loading="lazy" className={`bg-[var(--nd-line-soft)] object-cover ${className}`} /> : <span aria-hidden className={`grid place-items-center bg-[var(--nd-line-soft)] text-[var(--nd-placeholder)] ${className}`}><Store size={24} /></span>;

export const askLocation = () => new Promise<{ lat: number; lng: number }>((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), no, { enableHighAccuracy: true, timeout: 12_000 }) : no(new Error("geolocation")));
export const directions = (p: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
