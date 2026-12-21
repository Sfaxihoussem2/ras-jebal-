import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, btnGhost, btnPrimary, card, formatDate, inputCls } from "../directory/shared";

type Tab = "entries" | "reports" | "requests" | "drivers" | "reviews";

export function AdminHome() {
  const auth = useAuth();
  const allowed = auth.user && ["moderator", "admin"].includes(auth.user.role);
  const [tab, setTab] = useState<Tab>("entries");
  const utils = trpc.useUtils();
  const channels = trpc.account.channels.useQuery(undefined, { enabled: Boolean(allowed) });
  const entries = trpc.directory.adminList.useQuery({ status: "pending" }, { enabled: Boolean(allowed) && tab === "entries" });
  const reports = trpc.directory.reports.useQuery(undefined, { enabled: Boolean(allowed) && tab === "reports" });
  const requests = trpc.requests.adminList.useQuery(undefined, { enabled: Boolean(allowed) && tab === "requests" });
  const drivers = trpc.transport.adminDrivers.useQuery(undefined, { enabled: Boolean(allowed) && tab === "drivers" });
  const reviews = trpc.reviews.pending.useQuery(undefined, { enabled: Boolean(allowed) && tab === "reviews" });
  const moderateReview = trpc.reviews.moderate.useMutation({ onSuccess: () => utils.reviews.pending.invalidate(), onError: e => toast.error(e.message) });
  const moderate = trpc.directory.moderate.useMutation({ onSuccess: () => utils.directory.adminList.invalidate(), onError: e => toast.error(e.message) });
  const resolve = trpc.directory.resolveReport.useMutation({ onSuccess: () => utils.directory.reports.invalidate() });
  const setStatus = trpc.requests.setStatus.useMutation({ onSuccess: () => utils.requests.adminList.invalidate() });
  const setDriver = trpc.transport.setDriverStatus.useMutation({ onSuccess: () => utils.transport.adminDrivers.invalidate() });
  const setPremium = trpc.directory.setPremium.useMutation({ onSuccess: () => { toast.success("Mise en avant activée pour 30 jours."); utils.requests.adminList.invalidate(); }, onError: e => toast.error(e.message) });
  const tabs: [Tab, string][] = [["entries", "Fiches à valider"], ["reports", "Signalements"], ["requests", "Demandes"], ["drivers", "Chauffeurs"], ["reviews", "Avis"]];
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Validation et modération", "المراجعة والإشراف", "Validation and moderation"], locale)} intro={tr(["Fiches en attente, annonces et actualités signalées, demandes et chauffeurs.", "البطاقات المنتظرة والإعلانات المبلّغ عنها والطلبات والسائقون.", "Pending listings, reported ads and news, requests and drivers."], locale)} />
          {!auth.user ? <LoginPrompt locale={locale} /> : !allowed ? <div className="mt-8"><Empty text={tr(["Accès réservé aux modérateurs et administrateurs.", "الدخول للمشرفين فقط.", "Moderators and admins only."], locale)} /></div> : (
            <>
              <div className="mt-6 flex flex-wrap gap-3">
                {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`${btnGhost} ${tab === k ? "!bg-[#004e89] !text-white" : ""}`}>{l}</button>)}
                {auth.user?.role === "admin" && <><Link href="/admin/commercants" className={btnGhost}>Commerçants</Link><Link href="/admin/utilisateurs" className={btnGhost}>Utilisateurs et rôles</Link><Link href="/admin/noms-commerces" className={btnGhost}>Noms des commerces</Link></>}<Link href="/admin/donnees" className={btnGhost}>Données pratiques</Link><Link href="/admin/actualites" className={btnGhost}>Actualités</Link><Link href="/admin/projets" className={btnGhost}>Projets</Link><Link href="/admin/reservations" className={btnGhost}>Réservations</Link>
              </div>
              {channels.data && <p role="note" className="mt-4 rounded-xl border bg-white p-3 text-sm"><strong>Canaux de notification :</strong> application ✓ · push {channels.data.push ? "✓" : "✗ (VAPID_*)"} · e-mail {channels.data.email ? "✓" : "✗ (RESEND_API_KEY, MAIL_FROM, PUBLIC_BASE_URL)"} · SMS {channels.data.sms ? "✓" : "✗ (TWILIO_*, PUBLIC_BASE_URL)"}</p>}
              <div className="mt-6 grid gap-4">
                {tab === "entries" && entries.data?.items.map((e: any) => <div key={e.id} className={card}><div className="flex flex-wrap justify-between gap-2"><div><span className="text-xs font-bold uppercase text-[#ff6b35]">{e.vertical}</span><h2 className="text-lg font-extrabold">{e.title}</h2><p className="text-sm text-slate-600">{e.summary}</p><p className="text-xs text-slate-500">{e.contactPhone} · {formatDate(e.createdAt, locale)}</p></div><div className="flex items-start gap-2"><button className={btnPrimary} onClick={() => moderate.mutate({ id: e.id, action: "approved" })}>Approuver</button><button className={btnGhost} onClick={() => { const reason = prompt("Motif du refus ?"); if (reason) moderate.mutate({ id: e.id, action: "rejected", reason }); }}>Refuser</button>{auth.user?.role === "admin" && <button className={btnGhost} onClick={() => setPremium.mutate({ id: e.id, days: 30 })}>Premium 30 j</button>}</div></div></div>)}
                {tab === "entries" && entries.data && !entries.data.items.length && <Empty text="Aucune fiche en attente." />}
                {tab === "reports" && reports.data?.items.map((r: any) => <div key={r.report.id} className={card}><p className="font-bold">{r.title ?? `#${r.report.entryId}`}</p><p className="text-sm">{r.report.reason}</p><div className="mt-3 flex gap-2">{r.slug && <button className={btnGhost} onClick={() => moderate.mutate({ id: r.report.entryId, action: "unavailable" })}>Retirer la fiche</button>}<button className={btnPrimary} onClick={() => resolve.mutate({ id: r.report.id })}>Classer</button></div></div>)}
                {tab === "reports" && reports.data && !reports.data.items.length && <Empty text="Aucun signalement ouvert." />}
                {tab === "requests" && requests.data?.items.map((r: any) => <div key={r.id} className={`${card} text-sm`}><div className="flex flex-wrap justify-between gap-2"><strong>{r.reference} · {r.kind}</strong><span>{r.status}</span></div><p>{r.name} · {r.phone} {r.email ? `· ${r.email}` : ""}</p>{r.message && <p className="mt-1 text-slate-600">{r.message}</p>}{Object.keys(r.data).length > 0 && <p className="mt-1 text-xs text-slate-500">{Object.entries(r.data).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>}<div className="mt-2 flex flex-wrap gap-2">{(["contacted", "confirmed", "closed"] as const).map(s => <button key={s} className={btnGhost} onClick={() => setStatus.mutate({ id: r.id, status: s })}>{s}</button>)}{r.kind === "premium" && r.entryId && auth.user?.role === "admin" && r.status !== "confirmed" && <button className={btnPrimary} onClick={() => setPremium.mutate({ id: r.entryId, days: 30 }, { onSuccess: () => setStatus.mutate({ id: r.id, status: "confirmed" }) })}>Activer premium 30 j</button>}</div></div>)}
                {tab === "reviews" && reviews.data?.items.map((x: any) => <div key={x.review.id} className={card}><p className="font-bold">{x.entryTitle ?? `#${x.review.entryId}`} — {x.review.rating}/5</p><p className="text-sm text-slate-500">{x.review.authorName}</p>{x.review.comment && <p className="mt-1 text-sm">{x.review.comment}</p>}<div className="mt-3 flex gap-2"><button className={btnPrimary} onClick={() => moderateReview.mutate({ id: x.review.id, action: "approved" })}>Publier</button><button className={btnGhost} onClick={() => moderateReview.mutate({ id: x.review.id, action: "rejected" })}>Refuser</button></div></div>)}
                {tab === "reviews" && reviews.data && !reviews.data.items.length && <Empty text="Aucun avis en attente." />}
                {tab === "drivers" && drivers.data?.items.map((d: any) => <div key={d.id} className={`${card} flex flex-wrap items-center justify-between gap-3 text-sm`}><span><strong>{d.name}</strong> · {d.kind} · {d.phone} · {d.plate ?? "—"} {d.line ? `· ${d.line}` : ""}</span><span className="flex items-center gap-2"><em>{d.status}</em><button className={btnPrimary} onClick={() => setDriver.mutate({ id: d.id, status: "approved" })}>Valider</button><button className={btnGhost} onClick={() => setDriver.mutate({ id: d.id, status: "suspended" })}>Suspendre</button></span></div>)}
              </div>
            </>
          )}
        </>
      )}
    </Shell>
  );
}

export function AdminData() {
  const auth = useAuth();
  const allowed = auth.user && ["moderator", "admin"].includes(auth.user.role);
  const notices = trpc.practical.notices.useQuery();
  const utils = trpc.useUtils();
  const save = trpc.practical.set.useMutation({ onSuccess: () => { utils.practical.notices.invalidate(); toast.success("✓"); }, onError: e => toast.error(e.message) });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Données pratiques", "المعطيات العملية", "Practical data"], locale)} intro="Gardes de pharmacies, avis sur les horaires de bus et tarif taxi. Ces textes s'affichent sur les pages publiques correspondantes." back={{ href: "/admin", label: "Administration" }} />
          {!auth.user ? <LoginPrompt locale={locale} /> : !allowed ? <div className="mt-8"><Empty text="Accès réservé." /></div> : (
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              {([["pharmacy_guards", "Gardes pharmacies", notices.data?.pharmacyGuards?.text], ["bus_notices", "Horaires de bus (avis)", notices.data?.busNotices?.text]] as const).map(([key, label, value]) => (
                <form key={key + (value ?? "")} className={`${card} grid gap-3`} onSubmit={ev => { ev.preventDefault(); save.mutate({ key, payload: { text: String(new FormData(ev.currentTarget).get("text") ?? "") } }); }}>
                  <h2 className="text-lg font-extrabold">{label}</h2>
                  <textarea name="text" defaultValue={value ?? ""} className={`${inputCls} min-h-36 py-2`} placeholder="Ex. Garde du 18 au 24 décembre : Pharmacie … (adresse, téléphone)" />
                  <button className={btnPrimary}>Publier</button>
                </form>
              ))}
              {auth.user?.role === "admin" && (
                <form key={`${notices.data?.taxiTariff?.base}`} className={`${card} grid gap-3`} onSubmit={ev => { ev.preventDefault(); const f = new FormData(ev.currentTarget); save.mutate({ key: "taxi_tariff", payload: { base: Number(f.get("base")), perKm: Number(f.get("perKm")) } }); }}>
                  <h2 className="text-lg font-extrabold">Tarif taxi indicatif</h2>
                  <Label text="Prise en charge (TND)"><input name="base" type="number" step="0.1" min={0} required defaultValue={notices.data?.taxiTariff?.base ?? ""} className={inputCls} /></Label>
                  <Label text="Prix par km (TND)"><input name="perKm" type="number" step="0.1" min={0} required defaultValue={notices.data?.taxiTariff?.perKm ?? ""} className={inputCls} /></Label>
                  <button className={btnPrimary}>Enregistrer</button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </Shell>
  );
}
