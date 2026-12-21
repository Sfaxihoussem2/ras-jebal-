import { useState } from "react";
import { useRoute } from "wouter";
import { ExternalLink, Heart, MapPin, MessageCircle, Phone, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { GoogleMapsButton } from "@/components/GoogleMapsButton";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr, verticalByKey } from "@/lib/verticals";
import { BookingOrRequest } from "@/components/BookingWidget";
import { Reviews } from "@/components/Reviews";
import { QueueCard } from "@/pages/salon/QueueCard";
import { RequestForm } from "./RequestForm";
import { Empty, Hero, Shell, btnGhost, btnPrimary, card, formatDate, inputCls, whatsappUrl } from "./shared";

export function VerticalDetail({ vkey, pattern }: { vkey: string; pattern: string }) {
  const [, params] = useRoute<{ slug: string }>(pattern);
  const slug = params?.slug ?? "";
  const query = trpc.directory.detail.useQuery({ slug }, { enabled: Boolean(slug) });
  const v = verticalByKey(query.data?.vertical ?? vkey)!;
  const auth = useAuth();
  const fav = trpc.account.toggleFavorite.useMutation({ onSuccess: r => toast.success(r.favorite ? "✓" : "—"), onError: e => toast.error(e.message) });
  const report = trpc.directory.report.useMutation({ onSuccess: () => toast.success("OK"), onError: e => toast.error(e.message) });
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("");
  const e = query.data;
  return (
    <Shell tone="green">
      {({ locale }) => {
        if (query.isLoading) return <p>…</p>;
        if (!e) return <Empty text={tr(["Fiche introuvable ou expirée.", "الصفحة غير موجودة أو منتهية.", "Listing not found or expired."], locale)} />;
        const wa = whatsappUrl(e.contactWhatsapp || e.contactPhone, `${e.title}`);
        const isEvent = v.key === "events";
        return (
          <>
            <Hero eyebrow={tr(v.title, locale)} title={e.title} intro={e.summary ?? undefined} back={{ href: v.route, label: tr(v.title, locale) }} />
            <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <section className="grid gap-5">
                {e.images.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{e.images.map((src: string) => <img key={src} src={src} alt="" loading="lazy" className="h-56 w-full rounded-2xl object-cover" />)}</div>}
                <div className={card}>
                  {e.priceLabel && <p className="text-xl font-extrabold">{tr(v.priceLabel ?? ["Prix", "السعر", "Price"], locale)} : <bdi>{e.priceLabel}</bdi></p>}
                  {e.description && <p dir="auto" className="mt-3 whitespace-pre-line leading-7 text-slate-700">{e.description}</p>}
                  <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                    {v.fields.filter(f => e.attrs[f.key]).map(f => (
                      <div key={f.key} className="rounded-xl bg-[#f3f8f2] p-3"><dt className="text-xs font-bold uppercase text-slate-500">{tr(f.label, locale)}</dt><dd className="mt-1 font-semibold">{f.type === "date" ? formatDate(e.attrs[f.key], locale) : /^https?:\/\//.test(e.attrs[f.key]) ? <a href={e.attrs[f.key]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#004e89]"><ExternalLink size={14} />{e.attrs[f.key]}</a> : e.attrs[f.key]}</dd></div>
                    ))}
                  </dl>
                  {(e.address || e.city) && <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><MapPin size={16} />{[e.address, e.city].filter(Boolean).join(", ")}</p>}
                  {e.expiresAt && <p className="mt-3 text-xs text-slate-500">{tr(["Valable jusqu'au", "صالح حتى", "Valid until"], locale)} {formatDate(e.expiresAt, locale)}</p>}
                </div>
                <div className="flex flex-wrap gap-3">
                  {e.contactPhone && <a href={`tel:${e.contactPhone}`} className={btnPrimary}><Phone size={16} />{tr(["Appeler", "اتصل", "Call"], locale)}</a>}
                  {wa && <a href={wa} target="_blank" rel="noreferrer" className={`${btnPrimary} bg-[#1f9d55]`}><MessageCircle size={16} />WhatsApp</a>}
                  <GoogleMapsButton lat={e.latitude ? Number(e.latitude) : undefined} lng={e.longitude ? Number(e.longitude) : undefined} query={[e.title, e.address, e.city].filter(Boolean).join(" ")} label={tr(["Itinéraire", "الاتجاهات", "Directions"], locale)} variant="outline" />
                  <button className={btnGhost} onClick={() => auth.isAuthenticated ? fav.mutate({ targetType: v.key, targetRef: e.slug, label: e.title }) : toast.error(tr(["Connectez-vous pour utiliser les favoris.", "سجّل الدخول لاستعمال المفضلة.", "Sign in to use favourites."], locale))}><Heart size={16} />{tr(["Favori", "مفضلة", "Favourite"], locale)}</button>
                  <button className={btnGhost} onClick={() => { if (navigator.share) navigator.share({ title: e.title, url: location.href }); else navigator.clipboard?.writeText(location.href).then(() => toast.success("✓")); }}>{tr(["Partager", "مشاركة", "Share"], locale)}</button>
                </div>
                <Reviews entryId={e.id} locale={locale} />
                <div>
                  <button className="inline-flex items-center gap-2 text-sm font-bold text-rose-700" onClick={() => setReportOpen(o => !o)}><ShieldAlert size={16} />{tr(["Signaler", "إبلاغ", "Report"], locale)}</button>
                  {reportOpen && <form className="mt-3 grid gap-2" onSubmit={ev => { ev.preventDefault(); report.mutate({ entryId: e.id, reason }); setReportOpen(false); setReason(""); }}><textarea required minLength={10} value={reason} onChange={x => setReason(x.target.value)} className={`${inputCls} min-h-20 py-2`} placeholder={tr(["Motif du signalement (10 caractères min.)", "سبب الإبلاغ", "Reason (min. 10 characters)"], locale)} /><button className={`${btnPrimary} bg-rose-700`}>{tr(["Envoyer", "إرسال", "Send"], locale)}</button></form>}
                </div>
              </section>
              <aside>{["salons", "barbers"].includes(v.key) && <QueueCard slug={e.slug} locale={locale} />}{v.request && (["salons", "barbers", "doctors"].includes(v.key) ? <BookingOrRequest entry={e} locale={locale} fallback={v.request} /> : <RequestForm config={v.request} entryId={e.id} targetTitle={e.title} targetWhatsapp={e.contactWhatsapp || e.contactPhone} locale={locale} />)}{isEvent && null}</aside>
            </div>
          </>
        );
      }}
    </Shell>
  );
}
