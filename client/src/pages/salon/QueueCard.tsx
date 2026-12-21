import { Scissors, Ticket } from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/verticals";
import { btnGhost, btnPrimary, card } from "../directory/shared";
import { STATE_LABEL, minutes } from "./common";

/** Sur la fiche publique : attente actuelle et accès au ticket, si le salon utilise la file. */
export function QueueCard({ slug, locale }: { slug: string; locale: Locale }) {
  const page = trpc.salon.page.useQuery({ slug }, { refetchInterval: 30_000, retry: false });
  const d = page.data;
  if (!d || d.state === "disabled") return null;
  const open = d.state === "open";
  return (
    <section className={`${card} mb-5`}>
      <h2 className="text-lg font-extrabold">{tr(["File d'attente", "الطابور", "Queue"], locale)}</h2>
      <p className="mt-1 text-sm text-slate-600">{open ? `${d.barbers.reduce((n, b) => n + b.waiting, 0)} ${tr(["en attente", "في الانتظار", "waiting"], locale)} · ≈ ${minutes(Math.min(...d.barbers.map(b => b.waitMin)), locale)}` : tr(STATE_LABEL[d.state], locale)}</p>
      {open && <Link href={`/beaute/${slug}/file`} className={`${btnPrimary} mt-3 w-full`}><Ticket size={16} />{tr(["Prendre un ticket", "خذ تذكرة", "Get a ticket"], locale)}</Link>}
    </section>
  );
}

/** Sur une fiche commerce (coiffeurs et barbiers) : la file pour les clients, son espace pour le gérant. */
export function BusinessQueue({ slug, locale }: { slug: string; locale: Locale }) {
  const auth = useAuth();
  const [, navigate] = useLocation();
  const info = trpc.salon.forBusiness.useQuery({ slug });
  const open = trpc.salon.openForBusiness.useMutation({ onSuccess: r => { localStorage.setItem("rj-salon-entry", String(r.entryId)); navigate("/pro/salon"); }, onError: e => toast.error(e.message) });
  if (!info.data) return null;
  const { linked, canManage } = info.data;
  return (
    <>
      {linked && <QueueCard slug={slug} locale={locale} />}
      {(canManage || !linked) && (
        <section className={`${card} mb-5`}>
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Scissors size={18} />{canManage ? tr(["Espace salon", "فضاء الصالون", "Salon space"], locale) : tr(["Vous gérez ce salon ?", "هل تدير هذا الصالون؟", "Do you run this salon?"], locale)}</h2>
          <p className="mt-1 text-sm text-slate-600">{tr(["File d'attente avec tickets, écran TV et statistiques.", "طابور بالتذاكر وشاشة تلفاز وإحصائيات.", "Ticket queue, TV screen and statistics."], locale)}</p>
          {canManage ? <button type="button" className={`${btnPrimary} mt-3 w-full`} disabled={open.isPending} onClick={() => open.mutate({ slug })}>{linked ? tr(["Ouvrir l'espace salon", "فتح فضاء الصالون", "Open salon space"], locale) : tr(["Configurer la file d'attente", "إعداد الطابور", "Set up the queue"], locale)}</button>
            : <Link href={auth.isAuthenticated ? "/pro/inscription" : "/connexion"} className={`${btnGhost} mt-3 w-full`}>{auth.isAuthenticated ? tr(["Demander le rattachement", "طلب ربط الصالون", "Request access"], locale) : tr(["Se connecter", "تسجيل الدخول", "Sign in"], locale)}</Link>}
        </section>
      )}
    </>
  );
}
