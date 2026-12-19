import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Empty, Hero, LoginPrompt, Shell, btnGhost, btnPrimary, card } from "./directory/shared";

export default function MyProjects() {
  const auth = useAuth();
  const mine = trpc.projects.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const del = trpc.projects.delete.useMutation({ onSuccess: () => { utils.projects.mine.invalidate(); toast.success("✓"); }, onError: e => toast.error(e.message) });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Mes projets", "مشاريعي", "My projects"], locale)} intro={tr(["Vos projets, leur statut de modération et leur modification.", "مشاريعك وحالة المراجعة والتعديل.", "Your projects, moderation status and editing."], locale)} back={{ href: "/compte", label: tr(["Mon compte", "حسابي", "My account"], locale) }} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : (
            <>
              <div className="mt-6"><Link href="/projets/ajouter" className={btnPrimary}>{tr(["Ajouter un projet", "إضافة مشروع", "Add a project"], locale)}</Link></div>
              {mine.data && !mine.data.available && <p className="mt-6 text-sm font-semibold">{tr(["Base de données indisponible.", "قاعدة البيانات غير متاحة.", "Database unavailable."], locale)}</p>}
              <section className="mt-6 grid gap-4 md:grid-cols-2">
                {mine.data?.items.map((p: any) => (
                  <div key={p.id} className={card}>
                    <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-extrabold">{p.title}</h2><span className="rounded-full bg-[#f1f7f2] px-3 py-1 text-xs font-bold">{p.moderationStatus}</span></div>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.shortDescription}</p>
                    {p.rejectionReason && <p className="mt-2 text-sm text-rose-700">{p.rejectionReason}</p>}
                    <div className="mt-4 flex gap-2"><Link href={`/projets/${p.slug}`} className={btnGhost}>{tr(["Voir", "عرض", "View"], locale)}</Link><Link href={`/projets/ajouter?edit=${p.id}`} className={btnGhost}>{tr(["Modifier", "تعديل", "Edit"], locale)}</Link><button className={btnGhost} onClick={() => { if (confirm(tr(["Supprimer ce projet ?", "حذف المشروع؟", "Delete this project?"], locale))) del.mutate({ id: p.id }); }}>{tr(["Supprimer", "حذف", "Delete"], locale)}</button></div>
                  </div>
                ))}
              </section>
              {mine.data?.available && !mine.data.items.length && <Empty text={tr(["Vous n'avez pas encore de projet.", "ليس لديك مشاريع.", "You have no projects yet."], locale)} />}
            </>
          )}
        </>
      )}
    </Shell>
  );
}
