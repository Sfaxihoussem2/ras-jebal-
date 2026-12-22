import { Link } from "wouter";
import { BarChart3, MessageCircle, Store, Tag } from "lucide-react";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { NdShell } from "../Layout";

/** Page B2B (07.01) : pour les comptes qui n'ont encore aucun commerce rattaché. */
export function ProLanding({ locale }: { locale: Locale }) {
  const registrations = trpc.pro.registrations.useQuery();
  const pending = (registrations.data?.items ?? []).filter((r: { status: string }) => r.status !== "approved") as { id: number; businessName: string; status: string; rejectionReason: string | null }[];
  const perks: [typeof Store, T3, T3][] = [
    [Store, ["Une page pour votre activité", "صفحة لنشاطك", "A page for your business"], ["Horaires, photos, carte et contacts au même endroit.", "الأوقات والصور والقائمة ووسائل الاتصال في مكان واحد.", "Hours, photos, menu and contacts in one place."]],
    [MessageCircle, ["Des clients qui vous contactent", "حرفاء يتصلون بك", "Customers who contact you"], ["Appel et WhatsApp en un clic, sans intermédiaire ni commission.", "اتصال وواتساب بنقرة، دون وسيط ولا عمولة.", "One-tap call and WhatsApp, with no middleman or commission."]],
    [Tag, ["Vos offres mises en avant", "عروضك في الواجهة", "Your offers featured"], ["Publiez vos promotions datées dans la rubrique Offres.", "انشر تخفيضاتك المؤرّخة في ركن العروض.", "Publish your dated deals in the Offers section."]],
    [BarChart3, ["Des statistiques simples", "إحصائيات بسيطة", "Simple statistics"], ["Visites et clics chaque jour, sans données personnelles.", "الزيارات والنقرات يوميًا، دون معطيات شخصية.", "Daily visits and clicks, with no personal data."]],
  ];
  return (
    <NdShell>
      {() => (
        <>
          <section className="nd-container py-8"><div className="flex flex-col gap-4 rounded-[20px] bg-[var(--nd-brand)] p-8 text-white sm:p-12">
            <p className="font-bold text-white/80">{tr(["Espace professionnels", "فضاء المهنيين", "Business space"], locale)}</p>
            <h1 className="max-w-3xl text-[32px] font-extrabold leading-tight sm:text-[44px]">{tr(["Faites connaître votre activité à tout Ras Jebel", "عرّف بنشاطك لكل رأس الجبل", "Get your business known across Ras Jebel"], locale)}</h1>
            <p className="max-w-2xl text-[17px] text-white/85">{tr(["Inscription gratuite. Votre page est publiée après une vérification rapide par l'équipe.", "التسجيل مجاني. تُنشر صفحتك بعد مراجعة سريعة من الفريق.", "Free sign-up. Your page goes live after a quick check by the team."], locale)}</p>
            <div className="flex flex-wrap gap-3"><Link href="/pro/inscription" className="nd-btn !border-white !bg-white !text-[var(--nd-brand)]">{tr(["Inscrire mon activité", "سجّل نشاطك", "Register my business"], locale)}</Link><Link href="/commerces" className="nd-btn nd-btn--outline !border-white !bg-transparent !text-white">{tr(["Voir des pages exemples", "شاهد صفحات أمثلة", "See example pages"], locale)}</Link></div>
          </div></section>
          {pending.length > 0 && <section className="nd-container pb-6">{pending.map(r => <p key={r.id} role="status" className="nd-card mb-2 p-4 text-[14px]"><strong><bdi>{r.businessName}</bdi></strong> — {r.status === "pending" ? tr(["inscription en cours de vérification.", "التسجيل قيد المراجعة.", "registration under review."], locale) : `${tr(["inscription refusée", "التسجيل مرفوض", "registration rejected"], locale)}${r.rejectionReason ? ` : ${r.rejectionReason}` : ""}`}</p>)}</section>}
          <section className="nd-container pb-12"><h2 className="mb-5 text-[26px] font-bold">{tr(["Ce que vous obtenez", "ماذا تربح؟", "What you get"], locale)}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{perks.map(([Icon, title, text]) => <li key={title[0]} className="nd-card flex flex-col gap-3 p-5"><span className="grid size-11 place-items-center rounded-xl bg-[var(--nd-brand-soft)] text-[var(--nd-brand)]"><Icon size={22} aria-hidden /></span><h3 className="text-[17px] font-bold">{tr(title, locale)}</h3><p className="text-[14px] text-[var(--nd-muted)]">{tr(text, locale)}</p></li>)}</ul>
          </section>
        </>
      )}
    </NdShell>
  );
}
