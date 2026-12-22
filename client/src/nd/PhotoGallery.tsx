import { ReactNode, useEffect, useRef, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/verticals";

/** Mosaïque de photos (5 au plus) ; chaque photo ouvre la visionneuse plein écran. */
export function PhotoGallery({ photos, title, locale, empty = null }: { photos: string[]; title: string; locale: Locale; empty?: ReactNode }) {
  const [broken, setBroken] = useState<string[]>([]); const [open, setOpen] = useState<number | null>(null);
  const list = Array.from(new Set(photos)).filter(src => src && !broken.includes(src)); const n = list.length;
  const drop = (src: string) => setBroken(b => (b.includes(src) ? b : [...b, src]));
  if (!n) return empty;
  // Les vignettes remplissent toujours le bloc de droite, quel que soit leur nombre.
  const cell = (i: number) => (i === 0 ? `col-span-2 h-64 sm:row-span-2 sm:h-auto ${n > 1 ? "" : "sm:col-span-4"}` : `h-32 sm:h-auto ${n === 2 ? "col-span-2 sm:row-span-2" : n === 3 ? "sm:col-span-2" : n === 4 && i === 1 ? "col-span-2" : ""}`);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:h-[372px] sm:grid-cols-4 sm:grid-rows-2">
        {list.slice(0, 5).map((src, i) => <button key={src} type="button" onClick={() => setOpen(i)} aria-label={tr([`Agrandir la photo ${i + 1} sur ${n}`, `تكبير الصورة ${i + 1} من ${n}`, `Enlarge photo ${i + 1} of ${n}`], locale)} className={`group relative min-h-0 cursor-zoom-in overflow-hidden rounded-xl bg-[var(--nd-line)] ${cell(i)}`}><img src={src} alt={i === 0 ? title : ""} loading={i ? "lazy" : undefined} onError={() => drop(src)} className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" /></button>)}
      </div>
      {n > 1 && <div className="mt-3 flex justify-end"><button type="button" onClick={() => setOpen(0)} className="nd-btn nd-btn--m !border-[var(--nd-line)] !bg-white !text-[var(--nd-ink)]"><Camera size={16} aria-hidden />{tr([`Voir toutes les photos (${n})`, `عرض كل الصور (${n})`, `See all photos (${n})`], locale)}</button></div>}
      {open !== null && <Viewer photos={list} start={Math.min(open, n - 1)} title={title} locale={locale} onError={drop} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Viewer({ photos, start, title, locale, onError, onClose }: { photos: string[]; start: number; title: string; locale: Locale; onError: (src: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null); const thumbs = useRef<HTMLDivElement>(null); const from = useRef<{ x: number; y: number } | null>(null);
  // La photo affichée est suivie par son adresse : si une autre disparaît de la liste, on ne change pas de photo.
  const [src, setSrc] = useState(photos[start]); const n = photos.length; const i = Math.max(0, photos.indexOf(src)); const rtl = locale === "ar";
  const go = (by: number) => setSrc(photos[(i + by + n) % n]);
  const failed = (bad: string) => { if (bad === photos[i] && n > 1) go(1); onError(bad); };
  useEffect(() => { dialog.current?.showModal(); const before = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = before; }; }, []);
  useEffect(() => { thumbs.current?.children[i]?.scrollIntoView({ block: "nearest", inline: "center" }); for (const d of [1, -1]) new Image().src = photos[(i + d + n) % n]; }, [i, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const round = "grid size-11 shrink-0 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30";
  const arrow = "absolute top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white text-[var(--nd-ink)] shadow-lg hover:bg-[var(--nd-brand-soft)]";
  return (
    <dialog ref={dialog} onClose={onClose} dir={rtl ? "rtl" : "ltr"} aria-label={`${tr(["Photos", "الصور", "Photos"], locale)} : ${title}`} className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0 text-white backdrop:bg-black"
      onKeyDown={e => { const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (step && n > 1) { e.preventDefault(); go(rtl ? -step : step); } }}>
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 p-3"><p className="min-w-0 truncate ps-1 text-[14.5px]"><strong className="me-3" aria-live="polite"><bdi dir="ltr">{i + 1} / {n}</bdi></strong><bdi>{title}</bdi></p><button type="button" onClick={() => dialog.current?.close()} aria-label={tr(["Fermer", "إغلاق", "Close"], locale)} className={round}><X size={22} /></button></div>
        <div className="relative min-h-0 flex-1 touch-pan-y select-none"
          onPointerDown={e => { from.current = { x: e.clientX, y: e.clientY }; }} onPointerCancel={() => { from.current = null; }}
          onPointerUp={e => { const s = from.current; from.current = null; if (!s || n < 2) return; const dx = e.clientX - s.x; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1)); }}>
          <img key={photos[i]} src={photos[i]} alt={`${title} — ${i + 1}`} draggable={false} onError={() => failed(photos[i])} className="pointer-events-none absolute inset-0 size-full object-contain px-2 sm:px-16" />
          {n > 1 && <><button type="button" onClick={() => go(-1)} aria-label={tr(["Photo précédente", "الصورة السابقة", "Previous photo"], locale)} className={`${arrow} start-3`}>{rtl ? <ChevronRight size={26} /> : <ChevronLeft size={26} />}</button><button type="button" onClick={() => go(1)} aria-label={tr(["Photo suivante", "الصورة التالية", "Next photo"], locale)} className={`${arrow} end-3`}>{rtl ? <ChevronLeft size={26} /> : <ChevronRight size={26} />}</button></>}
        </div>
        {n > 1 && <div className="overflow-x-auto p-3"><div ref={thumbs} className="mx-auto flex w-max gap-2">{photos.map((thumb, x) => <button key={thumb} type="button" onClick={() => setSrc(thumb)} aria-label={`${tr(["Photo", "صورة", "Photo"], locale)} ${x + 1}`} aria-current={x === i} className={`h-14 w-20 shrink-0 overflow-hidden rounded-md outline-2 outline-offset-2 ${x === i ? "outline outline-white" : "opacity-50 hover:opacity-100"}`}><img src={thumb} alt="" loading="lazy" onError={() => failed(thumb)} className="size-full object-cover" /></button>)}</div></div>}
      </div>
    </dialog>
  );
}
