import { FormEvent, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/verticals";

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="inline-flex" role="img" aria-label={`${value}/5`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} className={n <= Math.round(value) ? "fill-[#f5a524] text-[#f5a524]" : "text-slate-300"} />)}</span>;
}

/** Avis clients : lecture publique, un avis par compte, publication après modération. */
export function Reviews({ entryId, ownerId, locale }: { entryId: number; ownerId?: number | null; locale: Locale }) {
  const auth = useAuth();
  const list = trpc.reviews.list.useQuery({ entryId });
  const mine = trpc.reviews.mine.useQuery({ entryId }, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const [rating, setRating] = useState(5);
  const submit = trpc.reviews.submit.useMutation({ onSuccess: () => { utils.reviews.mine.invalidate(); toast.success(tr(["Merci ! Votre avis sera publié après validation.", "شكراً! سيُنشر رأيك بعد المراجعة.", "Thanks! Your review will be published after approval."], locale)); }, onError: e => toast.error(e.message) });
  const onSubmit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); submit.mutate({ entryId, rating, comment: String(new FormData(event.currentTarget).get("comment") ?? "") || undefined }); };
  const isOwner = Boolean(auth.user && ownerId && auth.user.id === ownerId);
  const field = "min-h-20 w-full rounded-lg border border-[#dee2d6] bg-white p-3 outline-none focus:border-[#004e89]";
  return (
    <section aria-labelledby="reviews-title" className="rounded-2xl border border-[#dee2d6] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews-title" className="text-xl font-extrabold">{tr(["Avis des clients", "آراء الزبائن", "Customer reviews"], locale)}</h2>
        {!!list.data?.count && <span className="flex items-center gap-2 text-sm font-bold"><Stars value={list.data.average} /><bdi dir="ltr">{list.data.average} · {list.data.count}</bdi></span>}
      </div>
      <div className="mt-4 grid gap-3">
        {list.data?.items.map(r => (
          <blockquote key={r.id} className="rounded-xl bg-[#f8fafc] p-4">
            <div className="flex items-center justify-between gap-2"><strong dir="auto" className="text-sm">{r.authorName}</strong><Stars value={r.rating} size={14} /></div>
            {r.comment && <p dir="auto" className="mt-2 text-sm italic text-slate-700">{r.comment}</p>}
          </blockquote>
        ))}
        {list.data?.available && !list.data.items.length && <p className="text-sm text-slate-500">{tr(["Aucun avis pour le moment.", "لا توجد آراء بعد.", "No reviews yet."], locale)}</p>}
      </div>
      {!isOwner && (auth.isAuthenticated ? (
        <form onSubmit={onSubmit} className="mt-5 grid gap-3 border-t pt-4">
          <p className="text-sm font-bold">{mine.data ? tr(["Modifier mon avis", "تعديل رأيي", "Edit my review"], locale) : tr(["Laisser un avis", "اترك رأياً", "Leave a review"], locale)}{mine.data?.status === "pending" && <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{tr(["en attente de validation", "في انتظار المراجعة", "pending approval"], locale)}</span>}</p>
          <div role="radiogroup" aria-label={tr(["Note", "التقييم", "Rating"], locale)} className="flex gap-1">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}/5`} onClick={() => setRating(n)}><Star size={26} className={n <= rating ? "fill-[#f5a524] text-[#f5a524]" : "text-slate-300"} /></button>)}</div>
          <textarea key={mine.data?.id ?? "new"} name="comment" maxLength={1000} defaultValue={mine.data?.comment ?? ""} placeholder={tr(["Votre expérience (facultatif)", "تجربتك (اختياري)", "Your experience (optional)"], locale)} className={field} />
          <button disabled={submit.isPending} className="inline-flex h-11 w-fit items-center rounded-full bg-[#004e89] px-5 text-sm font-bold text-white disabled:opacity-60">{tr(["Envoyer l'avis", "إرسال الرأي", "Submit review"], locale)}</button>
        </form>
      ) : <p className="mt-5 border-t pt-4 text-sm text-slate-600">{tr(["Connectez-vous pour laisser un avis.", "سجّل الدخول لترك رأي.", "Sign in to leave a review."], locale)}</p>)}
    </section>
  );
}
