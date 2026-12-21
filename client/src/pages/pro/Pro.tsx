import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Empty, Hero, Label, LoginPrompt, Shell, btnGhost, btnPrimary, card, inputCls } from "../directory/shared";

const nav = (locale: "ar" | "fr" | "en") => (
  <div className="mt-6 flex flex-wrap gap-3">
    <Link href="/pro" className={btnGhost}>{tr(["Tableau de bord", "لوحة القيادة", "Dashboard"], locale)}</Link>
    <Link href="/pro/salon" className={btnGhost}>{tr(["Espace salon", "فضاء الصالون", "Salon space"], locale)}</Link>
    <Link href="/pro/rendez-vous" className={btnGhost}>{tr(["Rendez-vous", "المواعيد", "Appointments"], locale)}</Link>
    <Link href="/pro/demandes" className={btnGhost}>{tr(["Demandes reçues", "الطلبات الواردة", "Requests received"], locale)}</Link>
    <Link href="/pro/menu" className={btnGhost}>{tr(["Carte et photos", "القائمة والصور", "Menu and photos"], locale)}</Link>
    <Link href="/pro/fiche" className={btnGhost}>{tr(["Gérer la fiche", "إدارة البطاقة", "Manage listing"], locale)}</Link>
    <Link href="/pro/publier" className={btnGhost}>{tr(["Publier une fiche", "نشر إعلان", "Publish a listing"], locale)}</Link>
    <Link href="/pro/premium" className={btnGhost}>Premium</Link>
  </div>
);

export function ProDashboard() {
  const auth = useAuth();
  const mine = trpc.pro.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const registrations = trpc.pro.registrations.useQuery(undefined, { enabled: auth.isAuthenticated });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Espace pro", "فضاء المحترفين", "Pro space"], locale)} intro={tr(["Vues de la fiche et clics Appeler / WhatsApp sur les 30 derniers jours.", "مشاهدات البطاقة ونقرات الاتصال وواتساب خلال 30 يوماً.", "Listing views and Call / WhatsApp clicks over the last 30 days."], locale)} />
          {nav(locale)}
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : (
            <>
              <section className="mt-8 grid gap-5 md:grid-cols-2">
                {mine.data?.items.map((i: any) => (
                  <div key={i.business.id} className={card}>
                    <h2 className="text-xl font-extrabold">{i.business.name}</h2>
                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">{[[tr(["Vues", "مشاهدات", "Views"], locale), i.views], [tr(["Appels", "اتصالات", "Calls"], locale), i.calls], ["WhatsApp", i.whatsapp]].map(([l, n]) => <div key={String(l)} className="rounded-xl bg-[#f3f8f2] p-3"><div className="text-2xl font-black">{n}</div><div className="text-xs font-bold uppercase text-slate-500">{l}</div></div>)}</div>
                  </div>
                ))}
              </section>
              {registrations.data?.items.filter((r: any) => r.status !== "approved").map((r: any) => <p key={r.id} role="status" className="mt-6 rounded-xl border bg-white p-4 text-sm"><strong>{r.businessName}</strong> — {r.status === "pending" ? tr(["inscription en cours de validation.", "التسجيل قيد المراجعة.", "registration pending review."], locale) : `${tr(["inscription rejetée", "التسجيل مرفوض", "registration rejected"], locale)}${r.rejectionReason ? ` : ${r.rejectionReason}` : ""}`}</p>)}
              {mine.data?.available && !mine.data.items.length && (
                <div className="mt-8"><Empty text={tr(["Aucune fiche commerce n'est rattachée à votre compte. Inscrivez votre commerce : après validation, l'administration le rattache à votre compte.", "لا توجد بطاقة مرتبطة بحسابك. سجّل محلك وستربطه الإدارة بعد المراجعة.", "No business is linked to your account. Register your business; the admin links it after review."], locale)} /><div className="mt-4 text-center"><Link href="/pro/inscription" className={btnPrimary}>{tr(["Inscrire mon commerce", "تسجيل محلي", "Register my business"], locale)}</Link></div></div>
              )}
            </>
          )}
        </>
      )}
    </Shell>
  );
}

export function ProFiche() {
  const auth = useAuth();
  const mine = trpc.pro.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const utils = trpc.useUtils();
  const update = trpc.pro.updateProfile.useMutation({ onSuccess: () => { utils.pro.mine.invalidate(); toast.success("✓"); }, onError: e => toast.error(e.message) });
  const [id, setId] = useState<number | null>(null);
  const items = mine.data?.items ?? [];
  const current: any = items.find((i: any) => i.business.id === (id ?? items[0]?.business.id))?.business;
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault(); const f = new FormData(ev.currentTarget); const g = (n: string) => String(f.get(n) ?? "");
    update.mutate({ businessId: current.id, hours: g("hours"), description: g("description"), prices: g("prices"), products: g("products"), cataloguesPromotions: g("cataloguesPromotions"), phone: g("phone"), whatsapp: g("whatsapp") });
  };
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Gérer la fiche", "إدارة البطاقة", "Manage listing"], locale)} intro={tr(["Horaires, promos, menu et catalogue de votre commerce. Les photos se publient via « Publier une fiche ».", "الأوقات والعروض والقائمة والكتالوج.", "Hours, promos, menu and catalogue. Photos are published via “Publish a listing”."], locale)} />
          {nav(locale)}
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : !current ? <div className="mt-8"><Empty text={tr(["Aucune fiche rattachée à votre compte.", "لا توجد بطاقة مرتبطة بحسابك.", "No listing linked to your account."], locale)} /></div> : (
            <form key={current.id} onSubmit={submit} className={`${card} mx-auto mt-8 grid max-w-3xl gap-3`}>
              {items.length > 1 && <select value={current.id} onChange={e => setId(Number(e.target.value))} className={inputCls}>{items.map((i: any) => <option key={i.business.id} value={i.business.id}>{i.business.name}</option>)}</select>}
              <h2 className="text-xl font-extrabold">{current.name}</h2>
              <Label text={tr(["Horaires", "الأوقات", "Hours"], locale)}><textarea name="hours" defaultValue={current.hours ?? ""} className={`${inputCls} min-h-20 py-2`} /></Label>
              <Label text="Description"><textarea name="description" defaultValue={current.description ?? ""} className={`${inputCls} min-h-24 py-2`} /></Label>
              <Label text={tr(["Promos, catalogue", "العروض والكتالوج", "Promos, catalogue"], locale)}><textarea name="cataloguesPromotions" defaultValue={current.cataloguesPromotions ?? ""} className={`${inputCls} min-h-20 py-2`} /></Label>
              <Label text={tr(["Produits / menu", "المنتجات / القائمة", "Products / menu"], locale)}><textarea name="products" defaultValue={current.products ?? ""} className={`${inputCls} min-h-20 py-2`} /></Label>
              <Label text={tr(["Prix", "الأسعار", "Prices"], locale)}><textarea name="prices" defaultValue={current.prices ?? ""} className={`${inputCls} min-h-16 py-2`} /></Label>
              <div className="grid gap-3 sm:grid-cols-2"><Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" defaultValue={current.phone ?? ""} className={inputCls} /></Label><Label text="WhatsApp"><input name="whatsapp" defaultValue={current.whatsapp ?? ""} className={inputCls} /></Label></div>
              <button disabled={update.isPending} className={btnPrimary}>{tr(["Enregistrer", "حفظ", "Save"], locale)}</button>
            </form>
          )}
        </>
      )}
    </Shell>
  );
}

export function ProPremium() {
  const auth = useAuth();
  const mine = trpc.directory.mine.useQuery(undefined, { enabled: auth.isAuthenticated });
  const request = trpc.requests.create.useMutation({ onSuccess: r => toast.success(`✓ ${r.reference}`), onError: e => toast.error(e.message) });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Offres premium pros", "العروض المميزة للمحترفين", "Pro premium"], locale)} intro={tr(["Fiche gratuite, option premium : mise en avant dans les listes. La demande est étudiée par l'administration ; les tarifs vous sont communiqués directement.", "بطاقة مجانية وخيار مميز للظهور في أعلى القوائم.", "Free listing, premium option: featured at the top of lists. The admin reviews the request and quotes the price."], locale)} />
          {nav(locale)}
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : (
            <>
              <section className="mt-8 grid gap-4 md:grid-cols-2">{mine.data?.items.filter((e: any) => e.status === "approved").map((e: any) => <div key={e.id} className={card}><h2 className="font-extrabold">{e.title}</h2><p className="text-sm text-slate-500">{e.featured ? tr(["Déjà mise en avant", "مميّزة بالفعل", "Already featured"], locale) : tr(["Fiche gratuite", "بطاقة مجانية", "Free listing"], locale)}</p>{!e.featured && <button className={`${btnPrimary} mt-3`} disabled={request.isPending} onClick={() => request.mutate({ kind: "premium", entryId: e.id, name: auth.user?.name || "Pro", phone: "—", message: `Mise en avant : ${e.title}` })}>{tr(["Demander la mise en avant", "طلب التمييز", "Request featuring"], locale)}</button>}</div>)}</section>
              {mine.data && !mine.data.items.some((e: any) => e.status === "approved") && <Empty text={tr(["Publiez une fiche et faites-la valider pour demander le premium.", "انشر بطاقة وانتظر الموافقة.", "Publish a listing and get it approved first."], locale)} />}
            </>
          )}
        </>
      )}
    </Shell>
  );
}
