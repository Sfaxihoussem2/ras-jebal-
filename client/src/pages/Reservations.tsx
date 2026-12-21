import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";

const labels: Record<string, string> = { pending: "En attente", confirmed: "Confirmée", rejected: "Refusée", cancelled: "Annulée" };

export default function Reservations() {
  const { locale, setLocale, t } = useLocale();
  const query = trpc.reservations.mine.useQuery();
  const cancel = trpc.reservations.cancel.useMutation({ onSuccess: () => query.refetch() });
  return <div className="min-h-screen bg-[#f8fafc] text-[#0c1514]"><Header locale={locale} setLocale={setLocale} t={t} /><main className="container py-12"><Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#5e6670]"><ArrowLeft size={15}/> Retour</Link><h1 className="text-4xl font-extrabold">Mes réservations</h1><p className="mt-3 text-[#5e6670]">Suivez les demandes envoyées et les réponses des modérateurs.</p><div className="mt-8 grid gap-4">{query.isLoading ? <p>Chargement…</p> : query.error ? <p className="rounded-xl bg-rose-50 p-4 text-rose-800">Connectez-vous pour consulter vos réservations.</p> : query.data?.items.length ? query.data.items.map(item => <article key={item.id} className="rounded-2xl border border-[#dee2d6] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold">{item.businessName}</p><p className="text-sm text-[#5e6670]">{item.reservationReference} · {item.reservationDate} à {item.reservationTime} · {item.numberOfPeople} personne(s)</p></div><span className="rounded-full bg-[#f3f8f2] px-3 py-1 text-sm font-bold">{labels[item.status] ?? item.status}</span></div>{item.rejectionReason && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Motif : {item.rejectionReason}</p>}{item.moderatorNotes && <p className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">Note : {item.moderatorNotes}</p>}{item.status === "pending" && <button onClick={() => { if (window.confirm("Annuler cette demande ?")) cancel.mutate({ id: item.id }); }} disabled={cancel.isPending} className="mt-4 rounded-lg border border-rose-200 px-3 py-2 text-sm font-bold text-rose-700">Annuler la demande</button>}</article>) : <div className="rounded-2xl border border-dashed p-8 text-center text-[#5e6670]"><CalendarDays className="mx-auto mb-3"/>Aucune réservation.</div>}</div></main><Footer t={t} locale={locale}/></div>;
}
