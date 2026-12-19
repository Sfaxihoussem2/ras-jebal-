import { FormEvent, useEffect, useRef, useState } from "react";
import { MapPin, Phone, Navigation } from "lucide-react";
import { toast } from "sonner";
import { MapView } from "@/components/Map";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { HUBS, tr } from "@/lib/verticals";
import { Hero, Label, LoginPrompt, Shell, btnGhost, btnPrimary, card, formatDate, inputCls } from "../directory/shared";

const RAS_JEBEL = { lat: 37.2186, lng: 10.1267 };
const back = (locale: "ar" | "fr" | "en") => ({ href: "/transport", label: tr(HUBS["/transport"].title, locale) });

function usePosition() {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const locate = () => {
    if (!navigator.geolocation) { setError("Géolocalisation non disponible"); return; }
    navigator.geolocation.getCurrentPosition(p => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); setError(null); }, () => setError("Position refusée : saisissez le point de départ à la main."), { enableHighAccuracy: true, timeout: 10_000 });
  };
  return { pos, setPos, error, locate };
}

export function TaxiPage() {
  const { pos, setPos, error, locate } = usePosition();
  const [ref, setRef] = useState<string | null>(() => localStorage.getItem("rj-taxi-ref"));
  const nearest = trpc.transport.nearestTaxi.useQuery(pos ?? RAS_JEBEL, { enabled: Boolean(pos), refetchInterval: 15_000 });
  const ride = trpc.transport.ride.useQuery({ reference: ref ?? "" }, { enabled: Boolean(ref), refetchInterval: 5_000 });
  const tariff = nearest.data?.tariff;
  const request = trpc.transport.requestTaxi.useMutation({ onSuccess: r => { localStorage.setItem("rj-taxi-ref", r.reference); setRef(r.reference); }, onError: e => toast.error(e.message) });
  const cancel = trpc.transport.cancelRide.useMutation({ onSuccess: () => { localStorage.removeItem("rj-taxi-ref"); setRef(null); } });
  const [manual, setManual] = useState({ lat: "", lng: "" });
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!pos) { toast.error("Indiquez votre position."); return; }
    const f = new FormData(ev.currentTarget);
    request.mutate({ name: String(f.get("name")), phone: String(f.get("phone")), lat: pos.lat, lng: pos.lng, pickupLabel: String(f.get("pickup") ?? "") || undefined, destination: String(f.get("destination") ?? "") || undefined });
  };
  const status = ride.data?.ride.status;
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Commander un taxi", "اطلب تاكسي", "Order a taxi"], locale)} intro={tr(["Partagez votre position, voyez le taxi libre le plus proche et suivez-le en direct.", "شارك موقعك وشاهد أقرب تاكسي حر وتابعه مباشرة.", "Share your position, see the nearest free taxi and follow it live."], locale)} back={back(locale)} />
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className={`${card} grid content-start gap-3`}>
              <h2 className="text-xl font-extrabold">{tr(["Ma position sur la carte", "موقعي على الخريطة", "My position on the map"], locale)}</h2>
              <button type="button" className={btnPrimary} onClick={locate}><Navigation size={16} />{tr(["Me localiser", "حدّد موقعي", "Locate me"], locale)}</button>
              {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
              <div className="grid grid-cols-2 gap-2"><input placeholder="Latitude" value={manual.lat} onChange={e => setManual(m => ({ ...m, lat: e.target.value }))} className={inputCls} /><input placeholder="Longitude" value={manual.lng} onChange={e => setManual(m => ({ ...m, lng: e.target.value }))} className={inputCls} /></div>
              <button type="button" className={btnGhost} onClick={() => { const lat = Number(manual.lat), lng = Number(manual.lng); if (Number.isFinite(lat) && Number.isFinite(lng) && manual.lat && manual.lng) setPos({ lat, lng }); else toast.error("Coordonnées invalides"); }}>{tr(["Utiliser ces coordonnées", "استعمال الإحداثيات", "Use these coordinates"], locale)}</button>
              <div className="h-64 overflow-hidden rounded-xl"><MapView initialCenter={pos ?? RAS_JEBEL} initialZoom={14} onMapReady={map => { map.setCenter(pos ?? RAS_JEBEL); if (pos) new google.maps.marker.AdvancedMarkerElement({ map, position: pos, title: "Vous" }); const d = nearest.data?.driver; if (d) new google.maps.marker.AdvancedMarkerElement({ map, position: { lat: d.lat, lng: d.lng }, title: d.name }); }} key={`${pos?.lat}-${pos?.lng}-${nearest.data?.driver?.id ?? 0}`} /></div>
              {pos && (nearest.data?.driver ? <p className="text-sm"><strong>{tr(["Taxi libre le plus proche", "أقرب تاكسي حر", "Nearest free taxi"], locale)}:</strong> {nearest.data.driver.name} · {nearest.data.driver.distanceKm} km {nearest.data.driver.plate ? `· ${nearest.data.driver.plate}` : ""}</p> : <p className="text-sm text-slate-500">{tr(["Aucun taxi libre signalé récemment.", "لا يوجد تاكسي حر حالياً.", "No free taxi reported recently."], locale)}</p>)}
              <p className="text-sm text-slate-600">{tariff ? `${tr(["Tarif indicatif", "تعريفة تقريبية", "Indicative tariff"], locale)} : ${tariff.base} TND + ${tariff.perKm} TND/km` : tr(["Prix estimé : le tarif est communiqué par le chauffeur.", "السعر يحدده السائق.", "Estimated price: the driver quotes the fare."], locale)}</p>
            </section>
            <section>
              {ref && ride.data ? (
                <div className={`${card} grid gap-3`} role="status">
                  <h2 className="text-xl font-extrabold">{tr(["Suivi du taxi en direct", "تتبع التاكسي", "Live taxi tracking"], locale)}</h2>
                  <p className="font-mono text-sm">{ref}</p>
                  <p className="font-bold">{{ requested: tr(["En attente d'un chauffeur…", "في انتظار سائق…", "Waiting for a driver…"], locale), accepted: tr(["Chauffeur en route", "السائق في الطريق", "Driver on the way"], locale), arrived: tr(["Le chauffeur est arrivé", "وصل السائق", "Driver has arrived"], locale), completed: tr(["Course terminée", "انتهت الرحلة", "Ride completed"], locale), cancelled: tr(["Course annulée", "أُلغيت الرحلة", "Ride cancelled"], locale) }[status ?? "requested"]}</p>
                  {ride.data.ride.estimatedPrice && <p className="text-sm">{ride.data.ride.estimatedPrice}</p>}
                  {ride.data.driver && <><p className="text-sm">{ride.data.driver.name} {ride.data.driver.plate ? `· ${ride.data.driver.plate}` : ""}</p><a href={`tel:${ride.data.driver.phone}`} className={btnPrimary}><Phone size={16} />{tr(["Appeler le chauffeur", "اتصل بالسائق", "Call the driver"], locale)}</a>{ride.data.driver.lat !== null && <p className="text-xs text-slate-500"><MapPin className="inline" size={12} /> {ride.data.driver.lat?.toFixed(4)}, {ride.data.driver.lng?.toFixed(4)} · {formatDate(ride.data.driver.updatedAt, locale)}</p>}</>}
                  {(status === "requested" || status === "accepted") && <button className={btnGhost} onClick={() => cancel.mutate({ reference: ref })}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button>}
                  {(status === "completed" || status === "cancelled") && <button className={btnPrimary} onClick={() => { localStorage.removeItem("rj-taxi-ref"); setRef(null); }}>{tr(["Nouvelle course", "رحلة جديدة", "New ride"], locale)}</button>}
                </div>
              ) : (
                <form onSubmit={submit} className={`${card} grid gap-3`}>
                  <h2 className="text-xl font-extrabold">{tr(["Demander une course", "طلب رحلة", "Request a ride"], locale)}</h2>
                  <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} className={inputCls} /></Label>
                  <Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" required minLength={6} className={inputCls} /></Label>
                  <Label text={tr(["Point de départ (repère)", "نقطة الانطلاق", "Pick-up landmark"], locale)}><input name="pickup" className={inputCls} /></Label>
                  <Label text={tr(["Destination", "الوجهة", "Destination"], locale)}><input name="destination" className={inputCls} /></Label>
                  <button disabled={request.isPending || !pos} className={btnPrimary}>{tr(["Commander", "اطلب", "Order"], locale)}</button>
                  {!pos && <p className="text-xs text-slate-500">{tr(["Indiquez d'abord votre position.", "حدّد موقعك أولاً.", "Set your position first."], locale)}</p>}
                </form>
              )}
            </section>
          </div>
        </>
      )}
    </Shell>
  );
}

export function LouagesPage() {
  const board = trpc.transport.louages.useQuery(undefined, { refetchInterval: 20_000 });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Louages en direct", "اللواج مباشر", "Live louages"], locale)} intro={tr(["Lignes depuis Ras Jebel : louages arrivés à la station et louages partis, signalés par les chauffeurs (6 dernières heures).", "اللواج الواصل والمغادر كما يصرّح به السائقون خلال 6 ساعات.", "Louages arrived and departed as reported by drivers (last 6 hours)."], locale)} back={back(locale)} />
          {board.data && !board.data.available && <p className="mt-6 text-sm font-semibold">{tr(["Base de données indisponible.", "قاعدة البيانات غير متاحة.", "Database unavailable."], locale)}</p>}
          <section className="mt-8 grid gap-5 md:grid-cols-2">
            {board.data?.lines.map((l: any) => (
              <div key={l.line} className={card}>
                <h2 className="text-xl font-extrabold">{l.line}</h2>
                <h3 className="mt-3 text-sm font-bold uppercase text-emerald-700">{tr(["Arrivés à la station", "وصلوا إلى المحطة", "Arrived at station"], locale)} ({l.waiting.length})</h3>
                <ul className="text-sm">{l.waiting.map((w: any, i: number) => <li key={i}>{w.plate ?? "—"} · {new Date(w.since).toLocaleTimeString()} {w.seatsFree !== null ? `· ${w.seatsFree} ${tr(["places libres", "أماكن شاغرة", "free seats"], locale)}` : ""}</li>)}</ul>
                <h3 className="mt-3 text-sm font-bold uppercase text-slate-500">{tr(["Partis de la station", "غادروا المحطة", "Departed"], locale)} ({l.departed.length})</h3>
                <ul className="text-sm">{l.departed.map((d: any, i: number) => <li key={i}>{d.plate ?? "—"} · {new Date(d.at).toLocaleTimeString()}</li>)}</ul>
              </div>
            ))}
          </section>
          {board.data?.available && !board.data.lines.length && <div className="mt-8 rounded-2xl border border-dashed bg-white p-10 text-center text-slate-500">{tr(["Aucun signalement récent. Les chauffeurs inscrits peuvent signaler arrivée et départ depuis l'espace chauffeur.", "لا توجد إشارات حديثة.", "No recent reports. Registered drivers can report from the driver space."], locale)}</div>}
        </>
      )}
    </Shell>
  );
}

export function AlertsPage() {
  const lines = trpc.transport.louages.useQuery();
  const subscribe = trpc.account.subscribeAlert.useMutation({ onSuccess: () => toast.success("✓"), onError: e => toast.error(e.message) });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Alertes louage", "تنبيهات اللواج", "Louage alerts"], locale)} intro={tr(["Abonnez-vous à une ligne : vous serez prévenu quand un louage arrive à la station.", "اشترك في خط لتُعلَم عند وصول لواج.", "Subscribe to a line and get notified when a louage arrives."], locale)} back={back(locale)} />
          <form className={`${card} mx-auto mt-8 grid max-w-xl gap-3`} onSubmit={ev => { ev.preventDefault(); const f = new FormData(ev.currentTarget); subscribe.mutate({ contact: String(f.get("contact")), topic: `louage:${String(f.get("line")).trim()}` }); }}>
            <Label text={tr(["Ligne", "الخط", "Line"], locale)}><input name="line" list="lines" required className={inputCls} /><datalist id="lines">{lines.data?.lines.map((l: any) => <option key={l.line} value={l.line} />)}</datalist></Label>
            <Label text={tr(["E-mail ou téléphone", "البريد أو الهاتف", "Email or phone"], locale)}><input name="contact" required minLength={5} className={inputCls} /></Label>
            <button className={btnPrimary}>{tr(["S'abonner", "اشتراك", "Subscribe"], locale)}</button>
            <p className="text-xs text-slate-500">{tr(["Vos abonnements sont gérables dans Mon compte → Alertes.", "يمكنك إدارة اشتراكاتك من حسابك.", "Manage subscriptions in My account → Alerts."], locale)}</p>
          </form>
        </>
      )}
    </Shell>
  );
}

export function LiveMapPage() {
  const map = trpc.transport.map.useQuery(undefined, { refetchInterval: 15_000 });
  const mapRef = useRef<google.maps.Map | null>(null);
  const markers = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  useEffect(() => {
    if (!mapRef.current || !map.data) return;
    markers.current.forEach(m => { m.map = null; });
    markers.current = map.data.taxis.map((t: any) => new google.maps.marker.AdvancedMarkerElement({ map: mapRef.current!, position: { lat: t.lat, lng: t.lng }, title: t.name }));
  }, [map.data]);
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Carte en direct", "الخريطة المباشرة", "Live map"], locale)} intro={tr(["Taxis libres ayant partagé leur position ces 10 dernières minutes.", "سيارات الأجرة الحرة التي شاركت موقعها آخر 10 دقائق.", "Free taxis that shared their position in the last 10 minutes."], locale)} back={back(locale)} />
          <div className="mt-8 h-[460px] overflow-hidden rounded-2xl border"><MapView initialCenter={RAS_JEBEL} initialZoom={13} onMapReady={m => { mapRef.current = m; }} /></div>
          <p className="mt-3 text-sm text-slate-600">{map.data?.taxis.length ?? 0} {tr(["taxi(s) libre(s)", "تاكسي حر", "free taxi(s)"], locale)}</p>
        </>
      )}
    </Shell>
  );
}

export function DriverPage() {
  const auth = useAuth();
  const me = trpc.transport.myDriver.useQuery(undefined, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const register = trpc.transport.registerDriver.useMutation({ onSuccess: () => utils.transport.myDriver.invalidate(), onError: e => toast.error(e.message) });
  const rides = trpc.transport.driverRides.useQuery(undefined, { enabled: me.data?.kind === "taxi" && me.data.status === "approved", refetchInterval: 8_000, retry: false });
  const taxiState = trpc.transport.taxiState.useMutation({ onSuccess: () => toast.success("✓"), onError: e => toast.error(e.message) });
  const rideAction = trpc.transport.rideAction.useMutation({ onSuccess: () => rides.refetch(), onError: e => toast.error(e.message) });
  const report = trpc.transport.louageReport.useMutation({ onSuccess: () => toast.success("✓"), onError: e => toast.error(e.message) });
  const [seats, setSeats] = useState("");
  const [available, setAvailable] = useState(false);
  const share = (on: boolean) => {
    setAvailable(on);
    if (!navigator.geolocation) { taxiState.mutate({ available: on }); return; }
    navigator.geolocation.getCurrentPosition(p => taxiState.mutate({ available: on, lat: p.coords.latitude, lng: p.coords.longitude }), () => toast.error("Position refusée"), { enableHighAccuracy: true });
  };
  // Mise à jour périodique de la position tant que le chauffeur est disponible
  useEffect(() => {
    if (!available) return;
    const id = setInterval(() => navigator.geolocation?.getCurrentPosition(p => taxiState.mutate({ available: true, lat: p.coords.latitude, lng: p.coords.longitude })), 30_000);
    return () => clearInterval(id);
  }, [available]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = me.data;
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Espace chauffeur", "فضاء السائق", "Driver space"], locale)} intro={tr(["Taxis : partagez votre position et acceptez les courses. Louages : signalez arrivée et départ.", "تاكسي: شارك موقعك وتقبّل الرحلات. لواج: صرّح بالوصول والمغادرة.", "Taxis: share your position and accept rides. Louages: report arrivals and departures."], locale)} back={back(locale)} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : !d ? (
            <form className={`${card} mx-auto mt-8 grid max-w-xl gap-3`} onSubmit={ev => { ev.preventDefault(); const f = new FormData(ev.currentTarget); register.mutate({ kind: String(f.get("kind")) as "taxi", name: String(f.get("name")), phone: String(f.get("phone")), plate: String(f.get("plate") ?? "") || undefined, line: String(f.get("line") ?? "") || undefined }); }}>
              <h2 className="text-xl font-extrabold">{tr(["Inscription chauffeur", "تسجيل سائق", "Driver registration"], locale)}</h2>
              <Label text={tr(["Type", "النوع", "Type"], locale)}><select name="kind" className={inputCls}><option value="taxi">Taxi</option><option value="louage">Louage</option></select></Label>
              <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required className={inputCls} /></Label>
              <Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" required className={inputCls} /></Label>
              <Label text={tr(["Immatriculation", "رقم اللوحة", "Plate"], locale)}><input name="plate" className={inputCls} /></Label>
              <Label text={tr(["Ligne (louage)", "الخط (لواج)", "Line (louage)"], locale)}><input name="line" placeholder="Ras Jebel → Bizerte" className={inputCls} /></Label>
              <button className={btnPrimary}>{tr(["Envoyer pour validation", "إرسال للمراجعة", "Submit for review"], locale)}</button>
            </form>
          ) : d.status !== "approved" ? (
            <div className={`${card} mt-8`} role="status"><p className="font-bold">{d.status === "pending" ? tr(["Profil en attente de validation par l'administration.", "الملف في انتظار موافقة الإدارة.", "Profile awaiting admin approval."], locale) : tr(["Profil suspendu.", "الملف موقوف.", "Profile suspended."], locale)}</p></div>
          ) : d.kind === "louage" ? (
            <div className={`${card} mx-auto mt-8 grid max-w-xl gap-3`}>
              <h2 className="text-xl font-extrabold">{d.line ?? "—"}</h2>
              <Label text={tr(["Places libres (facultatif)", "أماكن شاغرة", "Free seats (optional)"], locale)}><input type="number" min={0} max={20} value={seats} onChange={e => setSeats(e.target.value)} className={inputCls} /></Label>
              <button className={btnPrimary} onClick={() => report.mutate({ event: "arrived", seatsFree: seats ? Number(seats) : undefined })}>{tr(["Arrivé à la station", "وصلت إلى المحطة", "Arrived at the station"], locale)}</button>
              <button className={btnGhost} onClick={() => report.mutate({ event: "departed" })}>{tr(["Parti (plein)", "غادرت (ممتلئ)", "Departed (full)"], locale)}</button>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className={`${card} grid content-start gap-3`}>
                <h2 className="text-xl font-extrabold">{tr(["Disponibilité et position", "التوفر والموقع", "Availability and position"], locale)}</h2>
                <button className={available ? btnGhost : btnPrimary} onClick={() => share(!available)}>{available ? tr(["Se mettre hors ligne", "إيقاف التوفر", "Go offline"], locale) : tr(["Je suis libre (partager ma position)", "أنا متاح (مشاركة الموقع)", "I'm free (share position)"], locale)}</button>
              </div>
              <div className={`${card} grid content-start gap-3`}>
                <h2 className="text-xl font-extrabold">{tr(["Courses", "الرحلات", "Rides"], locale)}</h2>
                {rides.data?.mine.map(r => <div key={r.reference} className="rounded-xl bg-[#f3f8f2] p-3 text-sm"><strong>{r.passengerName}</strong> · <a href={`tel:${r.passengerPhone}`} className="text-[#004e89]">{r.passengerPhone}</a><br />{r.pickupLabel} → {r.destination ?? "—"}<div className="mt-2 flex gap-2">{r.status === "accepted" && <button className={btnGhost} onClick={() => rideAction.mutate({ reference: r.reference, action: "arrived" })}>{tr(["Arrivé", "وصلت", "Arrived"], locale)}</button>}<button className={btnPrimary} onClick={() => rideAction.mutate({ reference: r.reference, action: "complete" })}>{tr(["Terminer", "إنهاء", "Complete"], locale)}</button></div></div>)}
                {rides.data?.open.map(r => <div key={r.reference} className="rounded-xl border p-3 text-sm"><strong>{r.passengerName}</strong> · {r.pickupLabel ?? `${Number(r.pickupLat).toFixed(3)}, ${Number(r.pickupLng).toFixed(3)}`} → {r.destination ?? "—"}<div className="mt-2"><button className={btnPrimary} onClick={() => rideAction.mutate({ reference: r.reference, action: "accept" })}>{tr(["Accepter", "قبول", "Accept"], locale)}</button></div></div>)}
                {rides.data && !rides.data.open.length && !rides.data.mine.length && <p className="text-sm text-slate-500">{tr(["Aucune course en attente.", "لا توجد رحلات.", "No rides waiting."], locale)}</p>}
              </div>
            </div>
          )}
        </>
      )}
    </Shell>
  );
}
