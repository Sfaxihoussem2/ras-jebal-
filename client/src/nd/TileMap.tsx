import { ReactNode, useEffect, useRef, useState } from "react";
import { MapPin, Minus, Plus } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/verticals";

/* Carte OpenStreetMap légère : déplacement, zoom et repères, sans clé ni bibliothèque. */
type Point = { lat: number; lng: number };
export type Pin = Point & { id: number; label: string };
const TILE = 256; const MIN = 9; const MAX = 18; const RAS_JEBEL = { lat: 37.2148, lng: 10.1236 };
const toWorld = ({ lat, lng }: Point) => { const s = Math.sin((lat * Math.PI) / 180); return { x: (lng + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) }; };
const toPoint = (x: number, y: number): Point => ({ lng: x * 360 - 180, lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI });
const clamp = (z: number) => Math.max(MIN, Math.min(MAX, z));

export function TileMap({ pins, selected, onSelect, onPick, locale, className = "h-[420px]", popup }: { pins: Pin[]; selected?: number | null; onSelect?: (id: number) => void; onPick?: (p: Point) => void; locale: Locale; className?: string; popup?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null); const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 }); const [view, setView] = useState(() => ({ ...toWorld(RAS_JEBEL), z: 14 }));
  useEffect(() => { const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height })); if (box.current) o.observe(box.current); return () => o.disconnect(); }, []);
  // Cadre tous les repères quand la liste change.
  const key = pins.map(p => p.id).join();
  useEffect(() => {
    if (!pins.length || !size.w) return;
    const w = pins.map(toWorld); const xs = w.map(p => p.x); const ys = w.map(p => p.y); const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const fit = Math.min(Math.log2((size.w - 80) / TILE / Math.max(x1 - x0, 1e-9)), Math.log2((size.h - 100) / TILE / Math.max(y1 - y0, 1e-9)));
    setView({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(16, clamp(Math.floor(fit))) });
  }, [key, size.w > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const p = pins.find(x => x.id === selected); if (p) setView(v => ({ ...v, ...toWorld(p) })); }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  const scale = TILE * 2 ** view.z; const left = view.x * scale - size.w / 2; const top = view.y * scale - size.h / 2; const n = 2 ** view.z;
  const tiles: [number, number][] = [];
  if (size.w) for (let x = Math.floor(left / TILE); x * TILE < left + size.w; x++) for (let y = Math.floor(top / TILE); y * TILE < top + size.h; y++) if (y >= 0 && y < n) tiles.push([x, y]);
  const at = (p: Point) => { const w = toWorld(p); return { left: w.x * scale - left, top: w.y * scale - top }; };
  const zoom = (by: number) => setView(v => ({ ...v, z: clamp(v.z + by) }));
  const keys: Record<string, () => void> = { ArrowLeft: () => setView(v => ({ ...v, x: v.x - 80 / scale })), ArrowRight: () => setView(v => ({ ...v, x: v.x + 80 / scale })), ArrowUp: () => setView(v => ({ ...v, y: v.y - 80 / scale })), ArrowDown: () => setView(v => ({ ...v, y: v.y + 80 / scale })), "+": () => zoom(1), "-": () => zoom(-1) };
  const round = "grid size-10 place-items-center bg-white hover:bg-[var(--nd-brand-soft)] disabled:opacity-40";
  return (
    <div dir="ltr" className={`relative isolate overflow-hidden rounded-xl border border-[var(--nd-line)] bg-[#dce5e8] ${className}`}>
      <div ref={box} role="application" tabIndex={0} aria-label={tr(["Carte : flèches pour se déplacer, + et − pour zoomer", "خريطة: الأسهم للتحريك و + − للتكبير", "Map: arrows to move, + and − to zoom"], locale)} className={`absolute inset-0 touch-none overflow-hidden outline-offset-[-3px] ${onPick ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"}`}
        onKeyDown={e => { if (e.target === e.currentTarget && keys[e.key]) { e.preventDefault(); keys[e.key](); } }} onDoubleClick={() => !onPick && zoom(1)}
        onPointerDown={e => { if ((e.target as Element).closest("button")) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, cx: view.x, cy: view.y, moved: false }; }}
        onPointerMove={e => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; const dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true; if (d.moved) setView(v => ({ ...v, x: d.cx - dx / scale, y: d.cy - dy / scale })); }}
        onPointerUp={e => { const d = drag.current; drag.current = null; if (d && !d.moved && onPick) { const r = e.currentTarget.getBoundingClientRect(); onPick(toPoint((left + e.clientX - r.left) / scale, (top + e.clientY - r.top) / scale)); } }} onPointerCancel={() => { drag.current = null; }}>
        {tiles.map(([x, y]) => <img key={`${view.z}/${x}/${y}`} src={`https://tile.openstreetmap.org/${view.z}/${((x % n) + n) % n}/${y}.png`} alt="" draggable={false} className="pointer-events-none absolute max-w-none select-none" style={{ width: TILE, height: TILE, left: Math.round(x * TILE - left), top: Math.round(y * TILE - top) }} />)}
        {pins.map(p => <button key={p.id} type="button" title={p.label} aria-label={p.label} aria-pressed={selected === p.id} onClick={() => onSelect?.(p.id)} style={at(p)} className={`absolute grid -translate-x-1/2 -translate-y-full place-items-center rounded-full border-2 border-white text-white shadow-md ${selected === p.id ? "z-10 size-11 bg-[var(--nd-promo)]" : "size-9 bg-[var(--nd-brand)]"}`}><MapPin size={18} aria-hidden /></button>)}
      </div>
      <div className="absolute right-3 top-3 flex flex-col divide-y divide-[var(--nd-line)] overflow-hidden rounded-lg border border-[var(--nd-line)] shadow"><button type="button" className={round} disabled={view.z >= MAX} onClick={() => zoom(1)} aria-label={tr(["Zoomer", "تكبير", "Zoom in"], locale)}><Plus size={18} /></button><button type="button" className={round} disabled={view.z <= MIN} onClick={() => zoom(-1)} aria-label={tr(["Dézoomer", "تصغير", "Zoom out"], locale)}><Minus size={18} /></button></div>
      {popup && <div dir={locale === "ar" ? "rtl" : "ltr"} className="absolute bottom-8 left-3 right-3 mx-auto max-w-sm">{popup}</div>}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute bottom-0 right-0 bg-white/85 px-2 py-0.5 text-[11px] text-[var(--nd-ink-2)]">© OpenStreetMap</a>
    </div>
  );
}
