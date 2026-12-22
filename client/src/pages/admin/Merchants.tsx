import { registrationDetails } from "@shared/registration";
import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Empty, Hero, LoginPrompt, Shell, btnGhost, btnPrimary, card, formatDate, inputCls } from "../directory/shared";

type Picked = { id: number; label: string };

/** Recherche + sélection d'un compte ou d'une fiche commerce. */
function Picker({ kind, value, onChange, placeholder }: { kind: "users" | "businesses"; value: Picked | null; onChange: (v: Picked | null) => void; placeholder: string }) {
  const [q, setQ] = useState("");
  const term = q.trim();
  const users = trpc.merchants.searchUsers.useQuery({ q: term }, { enabled: kind === "users" && term.length >= 2 });
  const businesses = trpc.merchants.searchBusinesses.useQuery({ q: term }, { enabled: kind === "businesses" && term.length >= 2 });
  const results: Picked[] = kind === "users"
    ? (users.data?.items ?? []).map((u: any) => ({ id: u.id, label: `${u.name || "(sans nom)"} · ${u.email ?? "—"} · ${u.role}` }))
    : (businesses.data?.items ?? []).map((b: any) => ({ id: b.id, label: `${b.name} · ${b.category}` }));
  if (value) return <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm"><span>✓ {value.label}</span><button type="button" className="font-bold text-rose-700" onClick={() => onChange(null)}>✕</button></div>;
  return (
    <div className="relative">
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={placeholder} className={inputCls} aria-label={placeholder} />
      {term.length >= 2 && (
        <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-lg border bg-white text-sm shadow-lg">
          {results.map(r => <li key={r.id}><button type="button" className="block w-full px-3 py-2 text-start hover:bg-[#f0f2f4]" onClick={() => { onChange(r); setQ(""); }}>{r.label}</button></li>)}
          {!results.length && <li className="px-3 py-2 text-slate-500">Aucun résultat</li>}
        </ul>
      )}
    </div>
  );
}

/** Ce que le professionnel a rempli en plus à l'inscription ; repris dans la page si une nouvelle fiche est créée. */
function RegistrationExtras({ json }: { json: string | null }) {
  let raw: unknown = null; try { raw = JSON.parse(json ?? "null"); } catch { /* ancienne inscription */ }
  const d = raw ? registrationDetails.safeParse(raw).data : undefined;
  if (!d) return null;
  const rows: [string, string][] = [["Activité", d.subcategory], ["WhatsApp", d.whatsapp], ["Facebook", d.facebook], ["Instagram", d.instagram], ["Site", d.website], ["Horaires", d.hours], ["Prix", d.prices]];
  return (
    <div className="mt-3 grid gap-2 rounded-xl bg-[#f5f6f7] p-3 text-sm">
      {rows.filter(([, v]) => v).map(([l, v]) => <p key={l} className="whitespace-pre-line"><strong>{l} :</strong> <bdi>{v}</bdi></p>)}
      {d.gps && <a href={`https://www.openstreetmap.org/?mlat=${d.gps.split(",")[0]}&mlon=${d.gps.split(",")[1]}#map=17/${d.gps.replace(",", "/")}`} target="_blank" rel="noreferrer" className="font-bold text-[#0e5e6f]">Voir la position sur la carte</a>}
      {d.photos.length > 0 && <div className="flex gap-2 overflow-x-auto">{d.photos.map(src => <img key={src} src={src} alt="" loading="lazy" className="h-20 w-28 shrink-0 rounded-lg object-cover" />)}</div>}
    </div>
  );
}

export default function AdminMerchants() {
  const auth = useAuth();
  const isAdmin = auth.user?.role === "admin";
  const [tab, setTab] = useState<"pending" | "owners" | "done">("pending");
  const utils = trpc.useUtils();
  const refresh = () => { utils.merchants.list.invalidate(); utils.merchants.owners.invalidate(); };
  const pending = trpc.merchants.list.useQuery({ status: "pending" }, { enabled: isAdmin && tab === "pending" });
  const done = trpc.merchants.list.useQuery(undefined, { enabled: isAdmin && tab === "done" });
  const owners = trpc.merchants.owners.useQuery(undefined, { enabled: isAdmin && tab === "owners" });
  const approve = trpc.merchants.approve.useMutation({ onSuccess: () => { toast.success("Inscription approuvée : fiche créée/rattachée et compte passé en « pro »."); refresh(); }, onError: e => toast.error(e.message) });
  const reject = trpc.merchants.reject.useMutation({ onSuccess: () => { toast.success("Inscription rejetée."); refresh(); }, onError: e => toast.error(e.message) });
  const link = trpc.merchants.link.useMutation({ onSuccess: r => { toast.success(r.alreadyLinked ? "Déjà rattaché." : r.promoted ? "Rattaché — le compte est passé en « pro »." : "Rattaché."); refresh(); }, onError: e => toast.error(e.message) });
  const unlink = trpc.merchants.unlink.useMutation({ onSuccess: () => { toast.success("Rattachement supprimé."); refresh(); }, onError: e => toast.error(e.message) });

  // état des sélecteurs par inscription (compte / fiche existante)
  const [accounts, setAccounts] = useState<Record<number, Picked | null>>({});
  const [existing, setExisting] = useState<Record<number, Picked | null>>({});
  const [manualUser, setManualUser] = useState<Picked | null>(null);
  const [manualBusiness, setManualBusiness] = useState<Picked | null>(null);

  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title="Commerçants : inscriptions et rattachements" intro="Approuvez une inscription pour créer la fiche, la rattacher au compte du commerçant et lui donner l'accès à l'espace pro. Vous pouvez aussi rattacher un compte à une fiche existante." back={{ href: "/admin", label: "Administration" }} />
          {!auth.user ? <LoginPrompt locale={locale} /> : !isAdmin ? <div className="mt-8"><Empty text="Accès réservé aux administrateurs." /></div> : (
            <>
              <div className="mt-6 flex flex-wrap gap-3">
                {([["pending", "Inscriptions à traiter"], ["owners", "Rattachements"], ["done", "Historique"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`${btnGhost} ${tab === k ? "!bg-[#0e5e6f] !text-white" : ""}`}>{l}</button>)}
              </div>

              {tab === "pending" && (
                <section className="mt-6 grid gap-5">
                  {pending.data?.items.map(({ reg, userName, userEmail, userRole }: any) => {
                    const account = accounts[reg.id] ?? (reg.userId ? { id: reg.userId, label: `${userName || "(sans nom)"} · ${userEmail ?? "—"} · ${userRole}` } : null);
                    const target = existing[reg.id] ?? null;
                    return (
                      <article key={reg.id} className={card}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="text-xs font-bold uppercase text-[#c2410c]">{reg.category}</span>
                            <h2 className="text-xl font-extrabold">{reg.businessName}</h2>
                            <p className="text-sm text-slate-600">{reg.contactName} · <a href={`tel:${reg.phone}`} className="text-[#0e5e6f]">{reg.phone}</a>{reg.email ? ` · ${reg.email}` : ""}</p>
                            <p className="text-sm text-slate-600">{reg.address}</p>
                            {reg.description && <p className="mt-2 text-sm">{reg.description}</p>}
                            <RegistrationExtras json={reg.details} />
                            <p className="mt-1 text-xs text-slate-500">Reçue le {formatDate(reg.createdAt, locale)}</p>
                          </div>
                        </div>
                        <div className="mt-4 grid gap-3 md:grid-cols-2">
                          <div><p className="mb-1 text-xs font-bold uppercase text-slate-500">Compte du commerçant {reg.userId ? "(envoyé depuis ce compte)" : "(inscription anonyme : à choisir)"}</p><Picker kind="users" value={account} onChange={v => setAccounts(c => ({ ...c, [reg.id]: v }))} placeholder="Chercher un compte (nom ou e-mail)" /></div>
                          <div><p className="mb-1 text-xs font-bold uppercase text-slate-500">Fiche existante (facultatif)</p><Picker kind="businesses" value={target} onChange={v => setExisting(c => ({ ...c, [reg.id]: v }))} placeholder="Laisser vide pour créer une nouvelle fiche" /></div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button className={btnPrimary} disabled={approve.isPending || !account} onClick={() => approve.mutate({ id: reg.id, userId: account?.id, businessId: target?.id })}>{target ? "Approuver et rattacher à la fiche" : "Approuver et créer la fiche"}</button>
                          <button className={btnGhost} disabled={reject.isPending} onClick={() => { const reason = prompt("Motif du rejet (visible dans l'historique) ?"); if (reason && reason.trim().length >= 3) reject.mutate({ id: reg.id, reason: reason.trim() }); }}>Rejeter</button>
                        </div>
                        {!account && <p className="mt-2 text-xs text-slate-500">Sélectionnez le compte à rattacher pour activer l'approbation.</p>}
                      </article>
                    );
                  })}
                  {pending.data && !pending.data.items.length && <Empty text="Aucune inscription en attente." />}
                  {pending.data && !pending.data.available && <Empty text="Base de données indisponible." />}
                </section>
              )}

              {tab === "owners" && (
                <section className="mt-6 grid gap-5">
                  <form className={`${card} grid gap-3`} onSubmit={ev => { ev.preventDefault(); if (manualUser && manualBusiness) { link.mutate({ userId: manualUser.id, businessId: manualBusiness.id }); setManualUser(null); setManualBusiness(null); } }}>
                    <h2 className="text-lg font-extrabold">Rattacher un compte à une fiche existante</h2>
                    <div className="grid gap-3 md:grid-cols-2"><Picker kind="users" value={manualUser} onChange={setManualUser} placeholder="Chercher un compte" /><Picker kind="businesses" value={manualBusiness} onChange={setManualBusiness} placeholder="Chercher une fiche commerce" /></div>
                    <button className={btnPrimary} disabled={!manualUser || !manualBusiness || link.isPending}>Rattacher (le compte passe en « pro »)</button>
                  </form>
                  <div className={card}>
                    <h2 className="text-lg font-extrabold">Rattachements actuels</h2>
                    <ul className="mt-3 divide-y text-sm">
                      {owners.data?.items.map((o: any) => (
                        <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span><Link href={`/commerces/${o.businessSlug}`} className="font-bold text-[#0e5e6f]">{o.businessName ?? `#${o.businessId}`}</Link> ← {o.userName || "(sans nom)"} · {o.userEmail ?? "—"} <em className="text-xs text-slate-500">({o.userRole})</em></span>
                          <button className={btnGhost} onClick={() => { if (confirm("Supprimer ce rattachement ? Le rôle du compte n'est pas modifié.")) unlink.mutate({ userId: o.userId, businessId: o.businessId }); }}>Détacher</button>
                        </li>
                      ))}
                    </ul>
                    {owners.data && !owners.data.items.length && <p className="mt-3 text-slate-500">Aucun rattachement.</p>}
                  </div>
                </section>
              )}

              {tab === "done" && (
                <section className="mt-6 grid gap-3">
                  {done.data?.items.filter(({ reg }: any) => reg.status !== "pending").map(({ reg, userName }: any) => (
                    <div key={reg.id} className={`${card} text-sm`}>
                      <div className="flex flex-wrap justify-between gap-2"><strong>{reg.businessName}</strong><span className={`font-bold ${reg.status === "approved" ? "text-emerald-700" : "text-rose-700"}`}>{reg.status === "approved" ? "Approuvée" : "Rejetée"}</span></div>
                      <p className="text-slate-600">{reg.contactName} · {reg.phone}{userName ? ` · compte : ${userName}` : ""}</p>
                      {reg.rejectionReason && <p className="text-rose-700">Motif : {reg.rejectionReason}</p>}
                      {reg.businessId && <p className="text-xs text-slate-500">Fiche n° {reg.businessId}</p>}
                    </div>
                  ))}
                  {done.data && !done.data.items.some(({ reg }: any) => reg.status !== "pending") && <Empty text="Aucune inscription traitée." />}
                </section>
              )}
            </>
          )}
        </>
      )}
    </Shell>
  );
}
