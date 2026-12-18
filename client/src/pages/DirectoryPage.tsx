import { FormEvent, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowUpRight, CheckCircle2, Send } from "lucide-react";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";

type PageCopy = { title: string; intro: string; empty: string };

const pages: Record<string, Record<"ar" | "fr" | "en", PageCopy>> = {
  "/a-proximite": { ar: { title: "الخدمات القريبة", intro: "اكتشف الخدمات والمرافق القريبة في رأس الجبل.", empty: "لا توجد بيانات قريبة منشورة بعد." }, fr: { title: "À proximité", intro: "Découvrez les services et lieux proches de Ras Jebel.", empty: "Aucune donnée de proximité publiée pour le moment." }, en: { title: "Nearby", intro: "Discover nearby services and places in Ras Jebel.", empty: "No nearby data has been published yet." } },
  "/influenceurs": { ar: { title: "المؤثرون المحليون", intro: "مصادر ومبدعون محليون في رأس الجبل.", empty: "لا توجد قائمة منشورة بعد." }, fr: { title: "Influenceurs locaux", intro: "Sources et créateurs locaux de Ras Jebel.", empty: "Aucune liste publiée pour le moment." }, en: { title: "Local influencers", intro: "Local sources and creators from Ras Jebel.", empty: "No list has been published yet." } },
  "/actualites": { ar: { title: "أخبار رأس الجبل", intro: "تابع الأخبار والمعلومات المحلية الموثقة.", empty: "لا توجد أخبار منشورة حالياً." }, fr: { title: "Actualités de Ras Jebel", intro: "Suivez les informations locales vérifiées.", empty: "Aucune actualité publiée pour le moment." }, en: { title: "Ras Jebel news", intro: "Follow verified local information.", empty: "No news is published yet." } },
  "/bons-plans": { ar: { title: "العروض المحلية", intro: "عروض محلية منشورة من مصادر معلومة.", empty: "لا توجد عروض منشورة حالياً." }, fr: { title: "Bons plans locaux", intro: "Des offres locales publiées avec leur source.", empty: "Aucune offre publiée pour le moment." }, en: { title: "Local offers", intro: "Local offers published with their source.", empty: "No offers are published yet." } },
  "/pro/inscription": { ar: { title: "تسجيل نشاط مهني", intro: "أرسل معلومات نشاطك للمراجعة من الإدارة.", empty: "سيتم تفعيل التسجيل بعد التحقق." }, fr: { title: "Inscription professionnelle", intro: "Soumettez votre activité pour validation par l’administration.", empty: "L’inscription sera activée après vérification." }, en: { title: "Business registration", intro: "Submit your business for administrative review.", empty: "Registration will be enabled after verification." } },
  "/contact": { ar: { title: "اتصل بنا", intro: "تواصل مع فريق رأس الجبل الرقمي.", empty: "قنوات التواصل ستُنشر قريباً." }, fr: { title: "Contact", intro: "Contactez l’équipe Ras Jebel Digital.", empty: "Les canaux de contact seront publiés prochainement." }, en: { title: "Contact", intro: "Contact the Ras Jebel Digital team.", empty: "Contact channels will be published soon." } },
  "/mentions-legales": { ar: { title: "المعلومات القانونية", intro: "الشروط وحماية البيانات — نص مسودة.", empty: "النص القانوني قيد المراجعة." }, fr: { title: "Mentions légales", intro: "Conditions et données personnelles — texte en brouillon.", empty: "Le texte juridique est en cours de révision." }, en: { title: "Legal notice", intro: "Terms and personal data — draft text.", empty: "The legal text is under review." } },
  "/a-propos": { ar: { title: "من نحن", intro: "مهمة رأس الجبل الرقمي هي تسهيل الوصول إلى المعلومات المحلية.", empty: "المحتوى التعريفي الكامل قيد الإعداد." }, fr: { title: "À propos", intro: "Ras Jebel Digital facilite l’accès aux informations locales.", empty: "Le contenu de présentation complet est en préparation." }, en: { title: "About us", intro: "Ras Jebel Digital makes local information easier to access.", empty: "The full presentation is being prepared." } },
  "/offres": { ar: { title: "العروض والكتالوجات", intro: "عروض مؤرخة وكتالوجات المحلات.", empty: "لا توجد عروض نشطة حالياً." }, fr: { title: "Offres et catalogues", intro: "Promotions datées et catalogues des commerces.", empty: "Aucune offre active pour le moment." }, en: { title: "Offers and catalogues", intro: "Dated promotions and store catalogues.", empty: "No active offers at the moment." } },
};

function NewsForm({ locale }: { locale: "ar" | "fr" | "en" }) {
  const [submitted, setSubmitted] = useState(false);
  const mutation = trpc.catalog.submitNews.useMutation({ onSuccess: () => setSubmitted(true) });
  const labels = { ar: ["اقترح خبراً", "عنوان الخبر", "ملخص الخبر", "رابط المصدر", "إرسال للمراجعة"], fr: ["Proposer une actu", "Titre", "Résumé", "Lien de la source", "Envoyer pour validation"], en: ["Suggest news", "Title", "Summary", "Source URL", "Submit for review"] }[locale];
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    mutation.mutate({ sourceName: "Community", sourceUrl: String(form.get("sourceUrl")), network: "Web", title: String(form.get("title")), summary: String(form.get("summary")), mediaType: "none", mediaUrl: "", originalPostUrl: String(form.get("sourceUrl")) });
  };
  if (submitted) return <p className="rounded-xl bg-emerald-50 p-4 text-emerald-800">{locale === "ar" ? "تم إرسال الخبر للمراجعة." : locale === "fr" ? "Actualité envoyée pour validation." : "News submitted for review."}</p>;
  return <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-[#dee2d6] bg-white p-5">
    <h2 className="text-xl font-bold">{labels[0]}</h2><input required name="title" placeholder={labels[1]} className="h-11 rounded-lg border px-3" /><textarea required name="summary" placeholder={labels[2]} className="min-h-24 rounded-lg border p-3" /><input required type="url" name="sourceUrl" placeholder={labels[3]} className="h-11 rounded-lg border px-3" /><button disabled={mutation.isPending} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0c1514] px-4 font-bold text-white"><Send size={16} />{labels[4]}</button>
  </form>;
}

export default function DirectoryPage() {
  const [location] = useLocation();
  const { locale, setLocale, t } = useLocale();
  const copy = pages[location] ?? pages["/a-propos"];
  const page = copy[locale];
  const isNews = location === "/actualites";
  return <div className="min-h-screen bg-[#f8fafc] text-[#0c1514]"><Header locale={locale} setLocale={setLocale} t={t} /><main className="container py-12"><div className="max-w-3xl"><p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-[#ff6b35]">RAS JEBEL DIGITAL</p><h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{page.title}</h1><p className="mt-4 text-lg leading-8 text-[#5e6670]">{page.intro}</p></div><div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]"><section className="rounded-2xl border border-[#dee2d6] bg-white p-8"><div className="flex items-start gap-3"><CheckCircle2 className="mt-1 text-[#004e89]" /><div><h2 className="text-xl font-bold">{page.empty}</h2><p className="mt-2 text-[#5e6670]">{locale === "ar" ? "لن نعرض بيانات غير مؤكدة." : locale === "fr" ? "Nous n’affichons pas de données non vérifiées." : "We do not display unverified data."}</p></div></div><Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#004e89]">{locale === "ar" ? "العودة للرئيسية" : locale === "fr" ? "Retour à l’accueil" : "Back home"}<ArrowUpRight size={15} /></Link></section>{isNews && <NewsForm locale={locale} />}</div></main><Footer t={t} locale={locale} /></div>;
}
