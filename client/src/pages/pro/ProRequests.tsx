import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Empty, Hero, LoginPrompt, Shell, btnGhost, card, formatDate, whatsappUrl } from "../directory/shared";

const STATUS: Record<string, [string, string, string]> = { pending: ["Nouvelle", "جديد", "New"], contacted: ["Contacté", "تم الاتصال", "Contacted"], confirmed: ["Confirmée", "مؤكد", "Confirmed"], closed: ["Clôturée", "مغلق", "Closed"] };

export default function ProRequests() {
  const auth = useAuth();
  const utils = trpc.useUtils();
  const list = trpc.pro.requests.useQuery(undefined, { enabled: auth.isAuthenticated, refetchInterval: 30_000 });
  const setStatus = trpc.pro.setRequestStatus.useMutation({ onSuccess: () => utils.pro.requests.invalidate(), onError: e => toast.error(e.message) });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Demandes reçues", "الطلبات الواردة", "Requests received"], locale)} intro={tr(["Candidatures, devis, rendez-vous et réservations adressés à vos fiches. Vous êtes aussi prévenu par notification.", "الترشحات وعروض الأسعار والمواعيد والحجوزات الموجهة لبطاقاتك.", "Applications, quotes, appointments and bookings sent to your listings."], locale)} back={{ href: "/pro", label: tr(["Espace pro", "فضاء المحترفين", "Pro space"], locale) }} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : (
            <>
              <section className="mt-8 grid gap-4">
                {list.data?.items.map((r: any) => (
                  <article key={r.id} className={card}>
                    <div className="flex flex-wrap items-start justify-between gap-2"><div><span className="text-xs font-bold uppercase text-[#ff6b35]">{r.kind} · {r.target}</span><h2 className="text-lg font-extrabold">{r.name}</h2></div><span className="rounded-full bg-[#f1f7f2] px-3 py-1 text-xs font-bold">{tr(STATUS[r.status] ?? [r.status, r.status, r.status], locale)}</span></div>
                    <p className="mt-1 text-sm"><a href={`tel:${r.phone}`} className="font-bold text-[#004e89]">{r.phone}</a>{r.email ? ` · ${r.email}` : ""}{r.preferredDate ? ` · ${r.preferredDate}` : ""}</p>
                    {r.message && <p className="mt-2 text-sm text-slate-700">{r.message}</p>}
                    {Object.keys(r.data).length > 0 && <p className="mt-1 text-xs text-slate-500">{Object.entries(r.data).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>}
                    <p className="mt-1 text-xs text-slate-400">{r.reference} · {formatDate(r.createdAt, locale)}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {whatsappUrl(r.phone, `Bonjour ${r.name}, suite à votre demande ${r.reference}…`) && <a href={whatsappUrl(r.phone, `Bonjour ${r.name}, suite à votre demande ${r.reference}…`)!} target="_blank" rel="noreferrer" className={btnGhost}>WhatsApp</a>}
                      {(["contacted", "confirmed", "closed"] as const).filter(s => s !== r.status).map(s => <button key={s} className={btnGhost} onClick={() => setStatus.mutate({ id: r.id, status: s })}>{tr(STATUS[s], locale)}</button>)}
                    </div>
                  </article>
                ))}
              </section>
              {list.data?.available && !list.data.items.length && <Empty text={tr(["Aucune demande reçue pour le moment.", "لا توجد طلبات واردة.", "No requests received yet."], locale)} />}
            </>
          )}
        </>
      )}
    </Shell>
  );
}
