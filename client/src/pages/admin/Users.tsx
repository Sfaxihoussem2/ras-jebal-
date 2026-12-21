import { useState } from "react";
import { toast } from "sonner";
import { ROLES, ROLE_LABELS, type Role } from "@shared/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Empty, Hero, LoginPrompt, Shell, btnGhost, card, formatDate, inputCls } from "../directory/shared";

const PERMISSIONS: Record<Role, string> = {
  user: "Compte standard : commander, réserver, publier des fiches soumises à validation.",
  pro: "Espace pro : gérer sa fiche, ses rendez-vous et ses demandes reçues.",
  moderator: "Valide ou refuse fiches, annonces, actualités, projets et réservations ; traite signalements, demandes, chauffeurs et données pratiques.",
  admin: "Tout ce que fait le modérateur, plus : commerçants et rattachements, rôles des comptes, mise en avant premium et tarif taxi.",
};

export default function AdminUsers() {
  const auth = useAuth();
  const isAdmin = auth.user?.role === "admin";
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [page, setPage] = useState(1);
  const utils = trpc.useUtils();
  const list = trpc.users.list.useQuery({ q: q.trim() || undefined, role: role || undefined, page, pageSize: 20 }, { enabled: isAdmin });
  const setRoleMutation = trpc.users.setRole.useMutation({
    onSuccess: r => { toast.success(r.changed ? `Rôle mis à jour : ${ROLE_LABELS[r.role]}` : "Aucun changement"); utils.users.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / 20));
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title="Utilisateurs et rôles" intro="Le super administrateur attribue les rôles. Un compte ne peut pas modifier son propre rôle et le dernier super administrateur ne peut pas être retiré." back={{ href: "/admin", label: "Administration" }} />
          {!auth.user ? <LoginPrompt locale={locale} /> : !isAdmin ? <div className="mt-8"><Empty text="Accès réservé au super administrateur." /></div> : (
            <>
              <section className={`${card} mt-8 grid gap-2 text-sm md:grid-cols-2`}>
                {ROLES.map(r => <p key={r}><strong>{ROLE_LABELS[r]}</strong> — {PERMISSIONS[r]}</p>)}
              </section>
              <div className="mt-6 grid gap-3 md:grid-cols-[1fr_auto]">
                <input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Rechercher par nom ou e-mail" aria-label="Rechercher" className={inputCls} />
                <select value={role} onChange={e => { setRole(e.target.value as Role | ""); setPage(1); }} aria-label="Filtrer par rôle" className={`${inputCls} !w-auto`}><option value="">Tous les rôles</option>{ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>
              </div>
              <section className="mt-6 grid gap-3">
                {list.data?.items.map((u: any) => (
                  <div key={u.id} className={`${card} flex flex-wrap items-center justify-between gap-3`}>
                    <div><strong>{u.name || "(sans nom)"}</strong><p className="text-sm text-slate-600">{u.email ?? "—"}</p><p className="text-xs text-slate-400">Dernière connexion : {formatDate(u.lastSignedIn, locale)}</p></div>
                    <label className="flex items-center gap-2 text-sm font-bold">
                      <span className="sr-only">Rôle de {u.name}</span>
                      <select value={u.role} disabled={u.id === auth.user?.id || setRoleMutation.isPending} className={`${inputCls} !h-10 !w-auto`}
                        onChange={e => { const next = e.target.value as Role; if (confirm(`Donner le rôle « ${ROLE_LABELS[next]} » à ${u.name || u.email} ?`)) setRoleMutation.mutate({ userId: u.id, role: next }); else e.target.value = u.role; }}>
                        {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </select>
                      {u.id === auth.user?.id && <span className="text-xs text-slate-500">(vous)</span>}
                    </label>
                  </div>
                ))}
              </section>
              {list.data && !list.data.items.length && <Empty text="Aucun compte trouvé." />}
              {pages > 1 && <div className="mt-6 flex items-center justify-center gap-3"><button className={btnGhost} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>←</button><span className="text-sm font-bold">{page} / {pages}</span><button className={btnGhost} disabled={page >= pages} onClick={() => setPage(p => p + 1)}>→</button></div>}
            </>
          )}
        </>
      )}
    </Shell>
  );
}
