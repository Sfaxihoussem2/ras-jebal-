import { useState } from "react";
import { Link } from "wouter";
import { CalendarDays, Edit, MapPin, Plus, Trash2 } from "lucide-react";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";

const statusLabels: Record<string, string> = {
  planned: "Planifié",
  active: "En cours",
  completed: "Terminé",
  archived: "Archivé"
};

const moderationLabels: Record<string, string> = {
  pending: "En attente de modération",
  approved: "Approuvé",
  rejected: "Refusé"
};

export default function MyProjects() {
  const { locale, setLocale, t } = useLocale();
  const auth = useAuth();
  const query = trpc.projects.mine.useQuery(undefined, {
    enabled: auth.isAuthenticated
  });

  const deleteMutation = trpc.projects.delete.useMutation({
    onSuccess: () => {
      toast.success("Projet supprimé.");
      query.refetch();
    },
    onError: () => {
      toast.error("Impossible de supprimer le projet.");
    }
  });

  const handleDelete = (id: number) => {
    if (window.confirm("Voulez-vous vraiment supprimer ce projet ?")) {
      deleteMutation.mutate({ id });
    }
  };

  if (!auth.isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#f7faf7] text-[#0c1514]">
        <Header locale={locale} setLocale={setLocale} t={t}/>
        <main className="container py-20 text-center">
          <h1 className="text-3xl font-black">Accès restreint</h1>
          <p className="mt-4 text-slate-500">Veuillez vous connecter pour voir vos projets.</p>
        </main>
        <Footer t={t} locale={locale}/>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7faf7] text-[#0c1514]">
      <Header locale={locale} setLocale={setLocale} t={t}/>

      <main className="container py-10 lg:py-14">
        <section className="flex flex-col items-start justify-between gap-6 rounded-[28px] bg-[#0c1514] px-6 py-10 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <p className="text-sm font-bold uppercase tracking-[.16em] text-[#fcb07e]">Mon Espace</p>
            <h1 className="mt-4 text-4xl font-extrabold sm:text-6xl">Mes projets</h1>
            <p className="mt-4 max-w-2xl text-white/70">Gérez vos initiatives et suivez leur état de modération.</p>
          </div>
          <Link href="/projets/ajouter" className="inline-flex items-center gap-2 rounded-full bg-[#fcb07e] px-6 py-3 text-sm font-extrabold text-[#0c1514]">
            <Plus size={18}/>
            Publier un nouveau projet
          </Link>
        </section>

        {query.isLoading ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-200"/>
            ))}
          </div>
        ) : query.error ? (
          <p className="mt-8 rounded-2xl bg-rose-50 p-6 text-rose-800">
            Impossible de charger vos projets.
          </p>
        ) : (
          <>
            <section className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {query.data?.items.map(item => (
                <div key={item.id} className="group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md">
                  <Link href={`/projets/${item.slug}`} className="block h-48 bg-[#e7f0ed]">
                    {item.images[0] && (
                      <img src={item.images[0]} alt={item.title} className="h-full w-full object-cover"/>
                    )}
                    <div className="absolute top-4 left-4 flex flex-col gap-2">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                        item.moderationStatus === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                        item.moderationStatus === 'rejected' ? 'bg-rose-100 text-rose-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {moderationLabels[item.moderationStatus]}
                      </span>
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-xs font-bold uppercase text-[#ff6b35]">{item.category}</span>
                    <h2 className="mt-2 text-xl font-extrabold">{item.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{item.shortDescription}</p>

                    <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><MapPin size={14}/>{item.location}</span>
                      <span className="flex items-center gap-1"><CalendarDays size={14}/>{new Date(item.createdAt).toLocaleDateString("fr-FR")}</span>
                    </div>

                    <div className="mt-auto pt-6 flex items-center justify-between border-t">
                      <span className="inline-flex rounded-full bg-[#f1f7f2] px-3 py-1 text-xs font-bold">
                        {statusLabels[item.status]}
                      </span>

                      <div className="flex gap-2">
                        <Link href={`/projets/ajouter?edit=${item.id}`} className="flex h-9 w-9 items-center justify-center rounded-lg border text-slate-600 transition hover:bg-[#004e89] hover:text-white">
                          <Edit size={16}/>
                        </Link>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border text-rose-600 transition hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 size={16}/>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {(!query.data?.items || query.data.items.length === 0) && (
              <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed py-20 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f1f7f2] text-[#004e89]">
                  <Plus size={32}/>
                </div>
                <h2 className="mt-4 text-xl font-bold">Aucun projet publié</h2>
                <p className="mt-2 text-slate-500">Commencez par partager votre première initiative locale.</p>
                <Link href="/projets/ajouter" className="mt-6 rounded-full bg-[#004e89] px-6 py-2 text-sm font-bold text-white">
                  Ajouter un projet
                </Link>
              </div>
            )}
          </>
        )}
      </main>

      <Footer t={t} locale={locale}/>
    </div>
  );
}
