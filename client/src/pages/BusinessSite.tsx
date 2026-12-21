import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import { CalendarCheck, Clock, ExternalLink, Facebook, Instagram, MapPin, MessageCircle, Phone, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { GoogleMapsButton } from "@/components/GoogleMapsButton";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { BusinessName } from "@/lib/businessName";
import AcaciaSite from "./AcaciaSite";
import { Empty, LoginPrompt, Shell, whatsappUrl } from "./directory/shared";
import { tr } from "@/lib/verticals";

const field = "h-11 w-full rounded-lg border border-[#dee2d6] bg-white px-3 outline-none focus:border-[#004e89]";
const parseGps = (value?: string | null) => { const m = /(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)/.exec(value ?? ""); return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null; };
const isUrl = (value?: string | null) => Boolean(value && /^https?:\/\//.test(value));

function TableReservation({ business, locale }: { business: { id: number; name: string; phone: string | null; whatsapp: string | null }; locale: "ar" | "fr" | "en" }) {
  const auth = useAuth();
  const [done, setDone] = useState<{ date: string; time: string; people: number; name: string; phone: string } | null>(null);
  const create = trpc.reservations.create.useMutation({ onError: e => toast.error(e.message) });
  const today = new Date().toISOString().slice(0, 10);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const data = { date: String(f.get("date")), time: String(f.get("time")), people: Number(f.get("people")), name: String(f.get("name")), phone: String(f.get("phone")) };
    await create.mutateAsync({ businessId: business.id, customerName: data.name, customerPhone: data.phone, reservationDate: data.date, reservationTime: data.time, numberOfPeople: data.people, customerNotes: String(f.get("notes") ?? "") || undefined });
    setDone(data);
  };
  if (!auth.isAuthenticated && !auth.loading) return <LoginPrompt locale={locale} why={tr(["Connectez-vous pour réserver une table.", "سجّل الدخول لحجز طاولة.", "Sign in to book a table."], locale)} />;
  if (done) {
    const wa = whatsappUrl(business.whatsapp || business.phone, `Bonjour, réservation au nom de ${done.name} : ${done.people} personne(s) le ${done.date} à ${done.time}. Tél. ${done.phone}`);
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="flex items-center gap-2 font-extrabold text-emerald-900"><CalendarCheck size={20} />{tr(["Demande de réservation envoyée", "تم إرسال طلب الحجز", "Reservation request sent"], locale)}</p>
        <p className="mt-1 text-sm text-emerald-900">{done.date} · {done.time} · {done.people} {tr(["pers.", "أشخاص", "guests"], locale)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1f9d55] px-4 text-sm font-bold text-white"><MessageCircle size={15} />{tr(["Envoyer par WhatsApp", "إرسال عبر واتساب", "Send on WhatsApp"], locale)}</a>}
          <Link href="/compte/reservations" className="inline-flex h-10 items-center rounded-full border bg-white px-4 text-sm font-bold">{tr(["Mes réservations", "حجوزاتي", "My reservations"], locale)}</Link>
        </div>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-[#dee2d6] bg-white p-5 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1.5 text-sm font-bold">{tr(["Date", "التاريخ", "Date"], locale)}<input name="date" type="date" min={today} required className={field} /></label>
        <label className="grid gap-1.5 text-sm font-bold">{tr(["Heure", "الساعة", "Time"], locale)}<input name="time" type="time" required className={field} /></label>
        <label className="grid gap-1.5 text-sm font-bold">{tr(["Personnes", "عدد الأشخاص", "Guests"], locale)}<input name="people" type="number" min={1} max={100} defaultValue={2} required className={field} /></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-bold">{tr(["Nom", "الاسم", "Name"], locale)}<input name="name" required minLength={2} defaultValue={auth.user?.name ?? ""} className={field} /></label>
        <label className="grid gap-1.5 text-sm font-bold">{tr(["Téléphone", "الهاتف", "Phone"], locale)}<input name="phone" required inputMode="tel" pattern="\+?[0-9 ()\-]{8,20}" className={field} /></label>
      </div>
      <label className="grid gap-1.5 text-sm font-bold">{tr(["Remarques (facultatif)", "ملاحظات (اختياري)", "Notes (optional)"], locale)}<textarea name="notes" maxLength={2000} className={`${field} min-h-16 py-2`} /></label>
      <button disabled={create.isPending} className="inline-flex h-11 items-center justify-center rounded-full bg-[#004e89] px-5 text-sm font-bold text-white disabled:opacity-60">{create.isPending ? "…" : tr(["Réserver une table", "احجز طاولة", "Book a table"], locale)}</button>
    </form>
  );
}

function GenericBusinessSite({ slug }: { slug: string }) {
  const query = trpc.catalog.businessBySlug.useQuery({ slug }, { enabled: Boolean(slug) });
  const business = query.data?.business;
  const menu = trpc.pro.menu.useQuery({ businessId: business?.id ?? 0 }, { enabled: Boolean(business?.id) });
  const track = trpc.pro.track.useMutation();
  useEffect(() => { if (business?.id) track.mutate({ businessId: business.id, type: "view" }); }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [category, setCategory] = useState("");
  const items = menu.data?.items ?? [];
  const categories = useMemo(() => Array.from(new Set(items.map(i => i.category))), [items]);
  const shown = category ? items.filter(i => i.category === category) : items;
  const gps = parseGps(business?.gps);
  return (
    <Shell tone="green">
      {({ locale }) => {
        if (query.isLoading) return <p>…</p>;
        if (!business) return <Empty text={tr(["Commerce introuvable.", "المحل غير موجود.", "Business not found."], locale)} />;
        const wa = whatsappUrl(business.whatsapp || business.phone, `Bonjour ${business.name}`);
        const photos = menu.data?.photos ?? [];
        return (
          <div className="grid gap-10">
            <section className="overflow-hidden rounded-[28px] bg-[#0c1514] text-white">
              {photos[0] && <img src={photos[0].url} alt={photos[0].caption ?? business.name} className="h-56 w-full object-cover opacity-80 sm:h-72" />}
              <div className="px-6 py-8 sm:px-10">
                <Link href={`/commerces/${business.slug}`} className="text-sm font-bold text-[#fcb07e]">← {tr(["Fiche du commerce", "بطاقة المحل", "Business page"], locale)}</Link>
                <p className="mt-3 text-sm font-bold uppercase tracking-[.16em] text-[#fcb07e]">{business.category}</p>
                <h1 dir="auto" className="mt-2 text-3xl font-extrabold sm:text-5xl"><BusinessName original={business.name} locale={locale} /></h1>
                {business.description && <p dir="auto" className="mt-4 max-w-3xl text-white/75">{business.description}</p>}
                <div className="mt-6 flex flex-wrap gap-3">
                  {business.phone && <a href={`tel:${business.phone}`} onClick={() => track.mutate({ businessId: business.id, type: "call" })} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#fcb07e] px-5 text-sm font-bold text-[#0c1514]"><Phone size={16} />{tr(["Appeler pour réserver", "اتصل للحجز", "Call to book"], locale)}</a>}
                  {wa && <a href={wa} target="_blank" rel="noreferrer" onClick={() => track.mutate({ businessId: business.id, type: "whatsapp" })} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1f9d55] px-5 text-sm font-bold text-white"><MessageCircle size={16} />WhatsApp</a>}
                  <a href="#reservation" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/30 px-5 text-sm font-bold"><UtensilsCrossed size={16} />{tr(["Réserver une table", "احجز طاولة", "Book a table"], locale)}</a>
                </div>
              </div>
            </section>

            <section aria-labelledby="menu-title">
              <h2 id="menu-title" className="text-2xl font-extrabold">{tr(["Carte et catalogue", "القائمة والكتالوج", "Menu and catalogue"], locale)}</h2>
              {categories.length > 1 && <div className="mt-4 flex flex-wrap gap-2">{["", ...categories].map(c => <button key={c || "all"} onClick={() => setCategory(c)} className={`rounded-full border px-4 py-1.5 text-sm font-bold ${category === c ? "border-[#004e89] bg-[#004e89] text-white" : "bg-white"}`}>{c || tr(["Tout", "الكل", "All"], locale)}</button>)}</div>}
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map(item => (
                  <article key={item.id} className="overflow-hidden rounded-2xl border border-[#dee2d6] bg-white shadow-sm">
                    {item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" className="h-36 w-full object-cover" />}
                    <div className="p-4"><span className="text-xs font-bold uppercase text-[#ff6b35]">{item.category}</span><div className="mt-1 flex items-start justify-between gap-3"><h3 dir="auto" className="font-extrabold">{item.name}</h3>{item.priceLabel && <strong className="whitespace-nowrap"><bdi>{item.priceLabel}</bdi></strong>}</div>{item.description && <p dir="auto" className="mt-1 text-sm text-slate-600">{item.description}</p>}</div>
                  </article>
                ))}
              </div>
              {menu.data?.available && !items.length && <Empty text={tr(["Le professionnel n'a pas encore publié sa carte. Appelez pour connaître les tarifs.", "لم ينشر المحل قائمته بعد. اتصل لمعرفة الأسعار.", "The professional has not published a menu yet. Call for prices."], locale)} />}
            </section>

            {photos.length > 1 && (
              <section aria-labelledby="gallery-title"><h2 id="gallery-title" className="text-2xl font-extrabold">{tr(["Photos", "صور", "Photos"], locale)}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{photos.map(p => <img key={p.id} src={p.url} alt={p.caption ?? ""} loading="lazy" className="h-40 w-full rounded-xl object-cover" />)}</div></section>
            )}

            <section aria-labelledby="access-title" className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#dee2d6] bg-white p-6">
                <h2 id="access-title" className="text-2xl font-extrabold">{tr(["Espace et accès", "المكان والوصول", "Location and access"], locale)}</h2>
                {business.address && <p dir="auto" className="mt-4 flex items-start gap-2"><MapPin size={18} className="mt-0.5 shrink-0" />{business.address}</p>}
                {business.hours && <p dir="auto" className="mt-3 flex items-start gap-2 whitespace-pre-line"><Clock size={18} className="mt-0.5 shrink-0" />{business.hours}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <GoogleMapsButton lat={gps?.lat} lng={gps?.lng} query={[business.name, business.address].filter(Boolean).join(" ")} label={tr(["Itinéraire", "الاتجاهات", "Directions"], locale)} variant="outline" />
                  {isUrl(business.instagram) && <a href={business.instagram!} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold"><Instagram size={15} />Instagram</a>}
                  {isUrl(business.facebook) && <a href={business.facebook!} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold"><Facebook size={15} />Facebook</a>}
                  {isUrl(business.website) && <a href={business.website!} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold"><ExternalLink size={15} />Web</a>}
                </div>
              </div>
              <div id="reservation"><TableReservation business={business} locale={locale} /></div>
            </section>
          </div>
        );
      }}
    </Shell>
  );
}

/** Le café Acacia garde son mini-site dédié ; tous les autres commerces utilisent le mini-site générique. */
export default function BusinessSiteRouter() {
  const [, params] = useRoute<{ slug: string }>("/commerces/:slug/site");
  const slug = params?.slug ?? "";
  return slug.startsWith("acacia-cafe-restaurant") ? <AcaciaSite /> : <GenericBusinessSite slug={slug} />;
}
