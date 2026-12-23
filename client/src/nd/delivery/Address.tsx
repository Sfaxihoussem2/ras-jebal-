import { FormEvent, useState } from "react";
import { Briefcase, Building2, ChevronDown, Home, LocateFixed, MapPin, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DELIVERY_CENTER, DELIVERY_RULES, PLACE_KINDS, inZone, type PlaceKind } from "@shared/delivery";
import { useAuth } from "@/_core/hooks/useAuth";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { TileMap } from "../TileMap";
import { Modal, PLACES, askLocation, placeState } from "./lib";

/* Localisation : chercher une rue ou utiliser sa position, poser le repère sur l'entrée, préciser le lieu. */

const ICONS = { home: Home, apartment: Building2, work: Briefcase, other: MapPin };
type Found = { name: string; lat: number; lng: number };
/** Recherche OpenStreetMap, seulement quand on valide (leur règle interdit la saisie automatique). */
async function searchPlaces(q: string): Promise<Found[]> {
  const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: "json", limit: "5", countrycodes: "tn", viewbox: "10.02,37.29,10.23,37.13", bounded: "1" })}`;
  const response = await fetch(url); if (!response.ok) throw new Error("search");
  return ((await response.json()) as { display_name: string; lat: string; lon: string }[]).map(r => ({ name: r.display_name.split(",").slice(0, 3).join(",").slice(0, 200), lat: Number(r.lat), lng: Number(r.lon) }));
}

export function AddressButton({ locale }: { locale: Locale }) {
  const place = placeState.use(); const [open, setOpen] = useState(false); const Icon = place ? ICONS[place.kind] : MapPin;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-12 w-full items-center gap-3 rounded-[10px] border-[1.5px] border-[var(--nd-field)] bg-white px-4 py-2 text-start hover:border-[var(--nd-brand)] sm:w-auto sm:min-w-[340px]">
        <Icon size={20} aria-hidden className="shrink-0 text-[var(--nd-promo)]" />
        <span className="min-w-0 flex-1"><span className="block text-[12.5px] text-[var(--nd-muted)]">{tr(["Livrer à", "التوصيل إلى", "Deliver to"], locale)}</span><bdi className="block truncate font-bold">{place?.address ?? tr(["Indiquez votre adresse", "حدّد عنوانك", "Set your address"], locale)}</bdi></span>
        <ChevronDown size={18} aria-hidden className="shrink-0" />
      </button>
      {open && <AddressDialog locale={locale} onClose={() => setOpen(false)} />}
    </>
  );
}

export function AddressDialog({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const auth = useAuth(); const utils = trpc.useUtils(); const current = placeState.use();
  const saved = trpc.delivery.addresses.useQuery(undefined, { enabled: auth.isAuthenticated });
  const save = trpc.delivery.saveAddress.useMutation({ onSuccess: () => void utils.delivery.addresses.invalidate() });
  const remove = trpc.delivery.deleteAddress.useMutation({ onSuccess: () => void utils.delivery.addresses.invalidate() });
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(current && { lat: current.lat, lng: current.lng });
  const [address, setAddress] = useState(current?.address ?? ""); const [details, setDetails] = useState(current?.details ?? ""); const [kind, setKind] = useState<PlaceKind>(current?.kind ?? "home");
  const [q, setQ] = useState(""); const [found, setFound] = useState<Found[] | null>(null); const [busy, setBusy] = useState(false);
  const out = point && !inZone(point);

  const locate = async () => { setBusy(true); try { setPoint(await askLocation()); } catch { toast.error(tr(["Position indisponible. Touchez la carte pour poser le repère.", "الموقع غير متاح. المس الخريطة لوضع العلامة.", "Location unavailable. Tap the map to place the pin."], locale)); } finally { setBusy(false); } };
  const search = async (e: FormEvent) => { e.preventDefault(); if (q.trim().length < 3) return; setBusy(true); try { setFound(await searchPlaces(q.trim())); } catch { toast.error(tr(["Recherche indisponible. Touchez la carte pour poser le repère.", "البحث غير متاح. المس الخريطة لوضع العلامة.", "Search unavailable. Tap the map to place the pin."], locale)); } finally { setBusy(false); } };
  const confirm = (e: FormEvent) => {
    e.preventDefault(); if (!point || out || address.trim().length < 3) return;
    const place = { kind, address: address.trim(), details: details.trim(), ...point }; placeState.set(place);
    if (auth.isAuthenticated && !saved.data?.some(a => a.address === place.address && Math.abs(a.lat - place.lat) < 1e-5 && Math.abs(a.lng - place.lng) < 1e-5 && a.details === place.details)) save.mutate(place);
    onClose();
  };
  return (
    <Modal wide title={tr(["Où livrer votre commande ?", "أين نوصل طلبك؟", "Where should we deliver?"], locale)} onClose={onClose} locale={locale}
      footer={<button form="rj-address" disabled={!point || Boolean(out) || address.trim().length < 3} className="nd-btn w-full">{tr(["Confirmer l'adresse", "تأكيد العنوان", "Confirm address"], locale)}</button>}>
      <div className="flex flex-col gap-4">
        {!!saved.data?.length && <ul className="flex flex-col gap-2">{saved.data.map(a => { const Icon = ICONS[a.kind]; return <li key={a.id} className="flex items-center gap-2 rounded-[10px] border border-[var(--nd-line)] pe-2"><button type="button" onClick={() => { placeState.set({ kind: a.kind, address: a.address, details: a.details, lat: a.lat, lng: a.lng }); onClose(); }} className="flex min-w-0 flex-1 items-center gap-3 rounded-[10px] p-3 text-start hover:bg-[var(--nd-brand-soft)]"><Icon size={18} aria-hidden className="shrink-0 text-[var(--nd-brand)]" /><span className="min-w-0"><bdi className="block truncate font-bold">{a.address}</bdi>{a.details && <bdi className="block truncate text-[13px] text-[var(--nd-muted)]">{a.details}</bdi>}</span></button><button type="button" onClick={() => remove.mutate({ id: a.id })} aria-label={tr([`Supprimer ${a.address}`, `حذف ${a.address}`, `Delete ${a.address}`], locale)} className="grid size-10 place-items-center text-[var(--nd-danger)]"><Trash2 size={17} /></button></li>; })}</ul>}
        <form onSubmit={e => void search(e)} className="flex gap-2"><label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-[10px] border-[1.5px] border-[var(--nd-field)] px-3 focus-within:border-[var(--nd-brand)]"><Search size={17} aria-hidden /><input type="search" value={q} onChange={e => setQ(e.target.value)} aria-label={tr(["Chercher une rue ou un lieu", "ابحث عن شارع أو مكان", "Search a street or place"], locale)} placeholder={tr(["Rue, quartier ou lieu", "شارع أو حي أو مكان", "Street, area or place"], locale)} className="min-w-0 flex-1 bg-transparent outline-none" /></label><button disabled={busy} className="nd-btn !px-4">{tr(["Chercher", "بحث", "Search"], locale)}</button></form>
        {found && (found.length ? <ul className="divide-y divide-[var(--nd-line)] rounded-[10px] border border-[var(--nd-line)]">{found.map(f => <li key={`${f.lat},${f.lng}`}><button type="button" className="w-full p-3 text-start hover:bg-[var(--nd-brand-soft)]" onClick={() => { setPoint(f); setAddress(f.name); setFound(null); }}><bdi>{f.name}</bdi></button></li>)}</ul> : <p className="text-[14px] text-[var(--nd-muted)]">{tr(["Rien trouvé à Ras Jebel. Posez le repère sur la carte.", "لا نتائج في رأس الجبل. ضع العلامة على الخريطة.", "Nothing found in Ras Jebel. Place the pin on the map."], locale)}</p>)}
        <button type="button" onClick={() => void locate()} disabled={busy} className="nd-btn nd-btn--soft"><LocateFixed size={18} aria-hidden />{tr(["Utiliser ma position", "استعمل موقعي", "Use my location"], locale)}</button>
        <div><p className="mb-2 text-[14px] font-semibold">{tr(["Touchez la carte pour placer le repère sur votre entrée.", "المس الخريطة لوضع العلامة على مدخلك.", "Tap the map to place the pin on your entrance."], locale)}</p>
          <TileMap locale={locale} className="h-56" pins={point ? [{ id: Math.round((point.lat + point.lng) * 1e5), ...point, label: tr(["Votre entrée", "مدخلك", "Your entrance"], locale) }] : []} onPick={setPoint} /></div>
        {out && <p role="alert" className="rounded-[10px] bg-[#fef3f2] p-3 text-[14px] font-semibold text-[var(--nd-danger)]">{tr([`Hors zone : nous livrons à ${DELIVERY_RULES.radiusKm} km autour de Ras Jebel.`, `خارج المنطقة: نوصل في حدود ${DELIVERY_RULES.radiusKm} كم حول رأس الجبل.`, `Out of area: we deliver within ${DELIVERY_RULES.radiusKm} km of Ras Jebel.`], locale)} <button type="button" className="underline" onClick={() => setPoint(DELIVERY_CENTER)}>{tr(["Revenir au centre", "العودة إلى المركز", "Back to centre"], locale)}</button></p>}
        <form id="rj-address" onSubmit={confirm} className="flex flex-col gap-4">
          <fieldset><legend className="nd-label mb-2">{tr(["Type de lieu", "نوع المكان", "Type of place"], locale)}</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{PLACE_KINDS.map(k => { const Icon = ICONS[k]; return <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`flex h-12 items-center justify-center gap-2 rounded-[10px] border-[1.5px] text-[14px] font-semibold ${kind === k ? "border-[var(--nd-brand)] bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]" : "border-[var(--nd-line)]"}`}><Icon size={17} aria-hidden />{tr(PLACES[k], locale)}</button>; })}</div></fieldset>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Rue et numéro", "الشارع والرقم", "Street and number"], locale)}</span><input required minLength={3} maxLength={300} value={address} onChange={e => setAddress(e.target.value)} className="nd-input" autoComplete="street-address" /></label>
          <label className="flex flex-col gap-1.5"><span className="nd-label">{tr(["Indications pour le livreur (facultatif)", "إرشادات للموصّل (اختياري)", "Directions for the courier (optional)"], locale)}</span><input maxLength={500} value={details} onChange={e => setDetails(e.target.value)} className="nd-input" placeholder={tr(["Étage, porte, repère…", "الطابق، الباب، علامة…", "Floor, door, landmark…"], locale)} /></label>
        </form>
      </div>
    </Modal>
  );
}
