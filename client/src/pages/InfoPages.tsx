import { FormEvent, ReactNode, useState } from "react";
import { Link } from "wouter";
import { Check, Flag, LucideIcon, Mail, MapPin, Phone, Users } from "lucide-react";
import { toast } from "sonner";
import { AlertSubscribe } from "@/components/AlertSubscribe";
import { useSiteSettings } from "@/lib/siteSettings";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { Hero, Label, Shell, btnPrimary, card, formatDate, inputCls, Empty } from "./directory/shared";
import { NdShell } from "@/nd/Layout";

type Loc = Parameters<typeof tr>[1];
const PAGES: [string, T3][] = [
  ["/a-propos", ["À propos", "من نحن", "About us"]],
  ["/contact", ["Contact", "اتصل بنا", "Contact"]],
  ["/faq", ["Questions fréquentes", "الأسئلة الشائعة", "FAQ"]],
  ["/conditions", ["Conditions d’utilisation", "شروط الاستخدام", "Terms of use"]],
  ["/confidentialite", ["Confidentialité", "سياسة الخصوصية", "Privacy"]],
];
const INFO: T3 = ["Informations", "معلومات", "Information"];

/** Gabarit des pages d’information (Figma 12.01–12.05) : bandeau, article et sommaire. */
function InfoLayout({ path, intro, plain, children }: { path: string; intro: T3; plain?: boolean; children: (locale: Loc) => ReactNode }) {
  const title = PAGES.find(p => p[0] === path)![1];
  return (
    <NdShell>
      {({ locale }) => (
        <>
          <header className="bg-[#f5f6f7] pb-10 pt-6">
            <div className="nd-container">
              <nav className="flex flex-wrap gap-2 text-[14px] text-[#64748b]"><Link href="/">{tr(["Accueil", "الرئيسية", "Home"], locale)}</Link><span aria-hidden>/</span><span>{tr(INFO, locale)}</span><span aria-hidden>/</span><span className="font-semibold text-[#07131f]" aria-current="page">{tr(title, locale)}</span></nav>
              <h1 className="mt-3 text-[32px] font-extrabold leading-tight text-[#1c2228] sm:text-[40px]">{tr(title, locale)}</h1>
              <p className="mt-2 text-[17px] text-[#5b636b]">{tr(intro, locale)}</p>
            </div>
          </header>
          <div className="nd-container flex flex-col gap-12 pb-[72px] pt-10 lg:flex-row lg:items-start">
            {!plain && <aside className="order-last lg:order-first shrink-0 rounded-2xl border border-[#e1e4e8] p-6 lg:w-[300px]">
              <p className="mb-1 text-[16px] font-bold">{tr(INFO, locale)}</p>
              {PAGES.map(([href, label]) => <Link key={href} href={href} className={`block rounded-[10px] px-3 py-2 text-[14.5px] ${href === path ? "bg-[#e8f0ff] font-bold text-[#1e6bff]" : "text-[#1c2228]"}`}>{tr(label, locale)}</Link>)}
            </aside>}
            <article className="flex min-w-0 flex-1 flex-col gap-7">{children(locale)}</article>
          </div>
        </>
      )}
    </NdShell>
  );
}

const Blocks = ({ items, locale }: { items: [T3, T3][]; locale: Loc }) => <>{items.map(([h, p]) => <section key={h[0]}><h2 className="text-[21px] font-bold text-[#1c2228]">{tr(h, locale)}</h2><p className="mt-2 leading-[1.7] text-[#3a4249]">{tr(p, locale)}</p></section>)}</>;

export function AboutPage() {
  return (
    <InfoLayout path="/a-propos" intro={["Ras Jebel Digital : le guide de la ville au même endroit", "رأس الجبل الرقمية: دليل المدينة في مكان واحد", "Ras Jebel Digital: the city guide in one place"]}>
      {locale => <>
        <Blocks locale={locale} items={[
          [["Pourquoi Ras Jebel Digital ?", "لماذا رأس الجبل الرقمية؟", "Why Ras Jebel Digital?"], ["Une plateforme locale qui réunit les commerces de la ville, leurs offres, les services et les informations pratiques, d’abord en arabe, pour que habitants et visiteurs trouvent vite et contactent directement les professionnels.", "منصّة محلية تجمع محلات المدينة وعروضها وخدماتها ومعلوماتها العملية، بالعربية أوّلًا، حتى يجد السكّان والزوّار ما يبحثون عنه بسرعة ويتواصلون مباشرة مع المهنيين.", "A local platform gathering the city’s shops, offers, services and practical information, Arabic first, so residents and visitors quickly find what they need and contact professionals directly."]],
          [["Que trouve-t-on sur la plateforme ?", "ماذا تجد على المنصّة؟", "What is on the platform?"], ["Commerces et produits, offres en cours, artisans et services, restaurants et cafés, événements, santé (à titre indicatif), hébergement, tourisme et guide de la ville. Avec les nouveaux modules : réservation de table, tickets coiffure, rendez-vous et livraison.", "المحلات والمنتجات، العروض السارية، الحرفيين والخدمات، المطاعم والمقاهي، المناسبات، الصحة (معلومات إرشادية)، الإقامة، السياحة ودليل المدينة. ومع الوحدات الجديدة: حجز الطاولات، تذاكر الحلاقة، المواعيد، والتوصيل.", "Shops and products, current offers, craftsmen and services, restaurants and cafés, events, health (for guidance), accommodation, tourism and the city guide. New modules: table booking, barber tickets, appointments and delivery."]],
          [["Comment travaillons-nous avec les professionnels ?", "كيف نعمل مع المهنيين؟", "How do we work with professionals?"], ["L’inscription est gratuite dans cette version. Chaque page est relue par l’équipe avant publication, et le professionnel met à jour lui-même ses informations et ses offres.", "التسجيل مجاني في هذه النسخة. كل صفحة تُراجَع من فريق الإدارة قبل نشرها، والمهني يحدّث معلوماته وعروضه بنفسه.", "Registration is free in this version. Every page is reviewed before publication, and professionals update their own details and offers."]],
          [["Nos engagements", "التزاماتنا", "Our commitments"], ["Pas de faux avis ni de classement payant caché. Les informations pratiques indiquent leur source et leur date de mise à jour. La santé reste indicative, sans offres promotionnelles.", "لا تقييمات مزيّفة ولا ترتيب مدفوع خفيّ. المعلومات العملية تُذكر مع مصدرها وتاريخ تحديثها. المجال الصحي إرشادي فقط ولا عروض ترويجية فيه.", "No fake reviews or hidden paid ranking. Practical information shows its source and update date. Health content is for guidance only, with no promotions."]],
        ]} />
        <div className="grid gap-4 sm:grid-cols-3">{([[Flag, ["Local", "محلّي", "Local"], ["Une équipe de la région qui connaît la ville", "فريق من الجهة ويعرف المدينة", "A local team that knows the city"]], [Check, ["Fiable", "موثوق", "Reliable"], ["Chaque page est relue avant publication", "كل صفحة تُراجَع قبل النشر", "Every page is reviewed first"]], [Users, ["Ouvert à tous", "مفتوح للجميع", "Open to all"], ["Habitants, visiteurs et professionnels", "للسكّان والزوّار والمهنيين", "Residents, visitors and professionals"]]] as [typeof Flag, T3, T3][]).map(([Icon, h, p]) => <div key={h[0]} className="rounded-2xl bg-[#f5f6f7] p-6"><span className="inline-block rounded-xl bg-[#e8f0ff] p-2.5 text-[#1e6bff]"><Icon size={22} aria-hidden /></span><h3 className="mt-3 text-[18px] font-bold">{tr(h, locale)}</h3><p className="mt-2 text-[14px] text-[#5b636b]">{tr(p, locale)}</p></div>)}</div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#123f4a] p-6">
          <div><p className="text-[20px] font-bold text-white">{tr(["Vous avez une activité à Ras Jebel ?", "لديك نشاط في رأس الجبل؟", "Do you run a business in Ras Jebel?"], locale)}</p><p className="text-[14.5px] text-[#9fd3dc]">{tr(["Créez votre page gratuitement et recevez des appels.", "أنشئ صفحتك مجانًا وابدأ في استقبال الاتصالات.", "Create your page for free and start getting calls."], locale)}</p></div>
          <Link href="/pro/inscription" className="rounded-lg border border-[#1e6bff] bg-white px-4 py-2 text-[15px] font-semibold text-[#1e6bff]">{tr(["Ajouter mon activité", "أضف نشاطك التجاري", "Add my business"], locale)}</Link>
        </div>
      </>}
    </InfoLayout>
  );
}

const SUBJECTS: T3[] = [["Question générale", "سؤال عام", "General question"], ["Professionnel : ma page", "مهني: صفحتي", "Professional: my page"], ["Information incorrecte", "معلومة غير صحيحة", "Incorrect information"], ["Réservation ou commande", "حجز أو طلب", "Booking or order"], ["Autre", "أخرى", "Other"]];

export function ContactPage() {
  const [done, setDone] = useState<string | null>(null); const { settings } = useSiteSettings();
  const create = trpc.requests.create.useMutation({ onSuccess: r => setDone(r.reference), onError: e => toast.error(e.message) });
  const submit = (ev: FormEvent<HTMLFormElement>) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); create.mutate({ kind: "contact", name: String(f.get("name")), phone: String(f.get("phone")), email: String(f.get("email") ?? ""), message: String(f.get("message")), payload: { subject: String(f.get("subject")) } }); };
  const ways: [LucideIcon, T3, string | undefined | null, string?][] = [[Mail, ["E-mail", "البريد الإلكتروني", "Email"], settings?.contactEmail, `mailto:${settings?.contactEmail}`], [Phone, ["Téléphone", "الهاتف", "Phone"], settings?.contactPhone, `tel:${settings?.contactPhone?.replace(/\s+/g, "")}`]];
  return (
    <InfoLayout path="/contact" plain intro={["Une question, une suggestion ou un problème sur une page ? Nous répondons généralement sous deux jours ouvrés.", "سؤال، اقتراح أو مشكلة في صفحة؟ نردّ عادةً خلال يومي عمل.", "A question, suggestion or problem with a page? We usually reply within two working days."]}>
      {locale => <>
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_330px]">
          {done ? <div className={`${card} bg-emerald-50`} role="status"><p className="font-bold text-emerald-900">{tr(["Message envoyé", "تم إرسال الرسالة", "Message sent"], locale)} · <span className="font-mono">{done}</span></p></div> : (
            <form onSubmit={submit} className={`${card} grid gap-4`}>
              <h2 className="text-[18px] font-bold">{tr(["Envoyer un message", "أرسل رسالة", "Send a message"], locale)}</h2>
              <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} placeholder={tr(["Nom et prénom", "الاسم واللقب", "Full name"], locale)} className={inputCls} /></Label>
              <div className="grid gap-3 sm:grid-cols-2"><Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" type="tel" required minLength={6} className={inputCls} /></Label><Label text={tr(["E-mail (facultatif)", "البريد الإلكتروني (اختياري)", "Email (optional)"], locale)}><input name="email" type="email" className={inputCls} /></Label></div>
              <fieldset><legend className="mb-2 text-[14px] font-semibold">{tr(["Sujet", "الموضوع", "Subject"], locale)}</legend><div className="flex flex-wrap gap-2">{SUBJECTS.map((s, i) => <label key={s[0]} className="cursor-pointer rounded-full border border-[var(--nd-line)] px-4 py-1.5 text-[13.5px] font-semibold has-[:checked]:border-[#12a862] has-[:checked]:bg-[#2ef59a] has-[:focus-visible]:outline has-[:focus-visible]:outline-2"><input type="radio" name="subject" value={s[0]} defaultChecked={i === 0} className="sr-only" />{tr(s, locale)}</label>)}</div></fieldset>
              <Label text={tr(["Message", "الرسالة", "Message"], locale)}><textarea name="message" required minLength={10} placeholder={tr(["Écrivez votre message…", "اكتب رسالتك هنا…", "Write your message…"], locale)} className={`${inputCls} min-h-32 py-2`} /></Label>
              <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" required className="mt-1" />{tr(["J’accepte que mes données servent uniquement à répondre à mon message", "أوافق على استعمال بياناتي للردّ على رسالتي فقط", "I agree that my data is used only to answer my message"], locale)}</label>
              <button disabled={create.isPending} className="nd-btn nd-btn--neon justify-self-start">{tr(["Envoyer", "إرسال", "Send"], locale)}</button>
            </form>
          )}
          <aside className="rounded-2xl bg-[#f5f6f7] p-5">
            <h2 className="mb-4 text-[17px] font-bold">{tr(["Contact direct", "للتواصل المباشر", "Direct contact"], locale)}</h2>
            <dl className="grid gap-4">{[...ways.filter(w => w[2]), [MapPin, ["Adresse", "العنوان", "Address"] as T3, tr(["Ras Jebel, gouvernorat de Bizerte", "رأس الجبل، ولاية بنزرت", "Ras Jebel, Bizerte Governorate"], locale), undefined] as (typeof ways)[number]].map(([Icon, l, v, href]) => <div key={l[0]} className="flex items-center gap-3"><span className="rounded-lg bg-[#e8f0ff] p-2 text-[#0e5e6f]"><Icon size={18} aria-hidden /></span><div><dt className="text-[12px] text-[#64748b]">{tr(l, locale)}</dt><dd className="text-[14px] font-bold">{href ? <a href={href}><bdi dir="ltr">{v}</bdi></a> : v}</dd></div></div>)}</dl>
            <p className="mt-4 rounded-lg bg-[#fff4d6] p-3 text-[13px] text-[#8a5a00]">{tr(["En cas d’urgence, appelez le 190 ou le 198.", "للطوارئ اتصل بـ 190 أو 198.", "In an emergency, call 190 or 198."], locale)}</p>
          </aside>
        </div>
        <p className="rounded-xl bg-[#e8f0ff] p-4 text-[14px] text-[#1e4fbf]"><Link href="/pro">{tr(["Professionnel ? Modifiez votre page dans l’espace pro : les changements sont publiés après relecture.", "أنت مهني وتريد تعديل صفحتك؟ ادخل إلى فضاء المهنيين: التعديلات تُنشر بعد مراجعة الإدارة.", "Are you a professional? Edit your page in the pro space: changes are published after review."], locale)}</Link></p>
      </>}
    </InfoLayout>
  );
}

const TOPICS: T3[] = [["Tout", "الكل", "All"], ["Plateforme", "المنصّة", "Platform"], ["Réservations et rendez-vous", "الحجز والمواعيد", "Bookings"], ["Livraison", "التوصيل", "Delivery"], ["Professionnels", "المهنيون", "Professionals"]];
const FAQ: [number[], T3, T3][] = [
  [[1], ["La plateforme est-elle gratuite ?", "هل استعمال المنصّة مجاني؟", "Is the platform free?"], ["Oui, pour les habitants et les visiteurs. L’inscription des professionnels est aussi gratuite dans cette version.", "نعم، للسكّان والزوّار. التسجيل للمهنيين مجاني أيضًا في هذه النسخة.", "Yes, for residents and visitors. Professional registration is also free in this version."]],
  [[2, 3], ["Comment payer une réservation ou une commande ?", "كيف أدفع عند الحجز أو الطلب؟", "How do I pay?"], ["Dans cette version, le paiement se fait en espèces : sur place pour une réservation, ou au livreur à la réception. Pas de paiement en ligne.", "في هذه النسخة يتمّ الدفع نقدًا: في المكان عند الحجز، أو للموزّع عند استلام الطلب. لا دفع إلكتروني.", "In this version payment is in cash: on site for bookings, or to the courier on delivery. No online payment."]],
  [[2], ["Puis-je annuler une réservation ou un rendez-vous ?", "هل يمكنني إلغاء حجز أو موعد؟", "Can I cancel a booking or appointment?"], ["Contactez le professionnel ou passez par votre compte, le plus tôt possible.", "اتصل بالمهني أو ادخل إلى حسابك، في أقرب وقت ممكن.", "Contact the professional or use your account, as early as possible."]],
  [[1], ["La plateforme donne-t-elle des consultations médicales ?", "هل المنصّة تقدّم استشارات طبية؟", "Does the platform give medical advice?"], ["Non. Les informations de santé sont indicatives. En cas d’urgence, appelez le 190.", "لا. المعلومات الصحية إرشادية فقط. في الحالات الاستعجالية اتصل بـ 190.", "No. Health information is for guidance only. In an emergency, call 190."]],
  [[4], ["Comment ajouter mon activité ?", "كيف أضيف نشاطي التجاري؟", "How do I add my business?"], ["Utilisez « Ajouter mon activité ». Chaque page est relue avant publication.", "استعمل «أضف نشاطك التجاري». كل صفحة تُراجَع قبل نشرها.", "Use “Add my business”. Every page is reviewed before publication."]],
  [[1], ["J’ai trouvé une information incorrecte, que faire ?", "وجدت معلومة غير صحيحة، ماذا أفعل؟", "I found wrong information. What do I do?"], ["Écrivez-nous depuis la page Contact avec le sujet « Information incorrecte ».", "راسلنا من صفحة «اتصل بنا» واختر «معلومة غير صحيحة».", "Write to us from the Contact page with the subject “Incorrect information”."]],
];

export function FaqPage() {
  const [topic, setTopic] = useState(0);
  return (
    <InfoLayout path="/faq" intro={["Réponses rapides sur la plateforme, la réservation, la livraison et l’espace professionnel", "إجابات سريعة عن المنصّة والحجز والتوصيل وفضاء المهنيين", "Quick answers about the platform, booking, delivery and the professional space"]}>
      {locale => <div className="flex flex-col gap-3">
        <div className="mb-1 flex flex-wrap gap-2">{TOPICS.map((t, i) => <button key={t[0]} type="button" aria-pressed={topic === i} onClick={() => setTopic(i)} className="rounded-full border border-[var(--nd-line)] px-4 py-1.5 text-[13.5px] font-semibold aria-pressed:border-[#12a862] aria-pressed:bg-[#2ef59a]">{tr(t, locale)}</button>)}</div>
        {FAQ.filter(f => !topic || f[0].includes(topic)).map(([, q, a], i) => <details key={q[0]} open={!topic && i < 2} className="group rounded-xl border border-[var(--nd-line)] px-5 py-4 open:bg-[#f5f6f7]"><summary className="flex cursor-pointer list-none justify-between gap-4 font-bold">{tr(q, locale)}<span aria-hidden className="text-[#0e5e6f] group-open:hidden">+</span><span aria-hidden className="hidden text-[#0e5e6f] group-open:inline">−</span></summary><p className="mt-2 text-[14.5px] leading-[1.7] text-[#3a4249]">{tr(a, locale)}</p></details>)}
        <p className="rounded-xl bg-[#e8f0ff] p-4 text-[14px] text-[#1e4fbf]"><Link href="/contact">{tr(["Pas de réponse ? Écrivez-nous depuis la page Contact.", "لم تجد إجابتك؟ راسلنا من صفحة «اتصل بنا».", "No answer? Write to us from the Contact page."], locale)}</Link></p>
      </div>}
    </InfoLayout>
  );
}

const DRAFT: T3 = ["Dernière mise à jour : à fixer à la publication. Le texte final doit être rédigé et relu par un conseiller juridique ; ce qui suit est un plan proposé.", "آخر تحديث: — (يُحدَّد عند النشر). النص النهائي يُصاغ ويُراجَع من طرف مستشار قانوني قبل النشر. ما يلي هيكل مقترح وعناوين الفقرات.", "Last updated: set at publication. The final text must be drafted and reviewed by a legal adviser; what follows is a proposed outline."];
const Draft = ({ locale }: { locale: Loc }) => <p className="rounded-xl bg-[#f5f6f7] p-4 text-[14px] text-[#5b636b]">{tr(DRAFT, locale)}</p>;

export function TermsPage() {
  return (
    <InfoLayout path="/conditions" intro={["Les règles d’usage de la plateforme", "قواعد استعمال المنصّة", "Rules for using the platform"]}>
      {locale => <><Draft locale={locale} /><Blocks locale={locale} items={[
        [["1. Objet de la plateforme", "1. موضوع المنصّة", "1. Purpose"], ["Définition des services : guide des commerces, offres et services, et modules (réservation, tickets, rendez-vous, livraison).", "تعريف خدمات رأس الجبل الرقمية: دليل المحلات والعروض والخدمات، والوحدات (الحجز، التذاكر، المواعيد، التوصيل).", "Definition of the services: directory of shops, offers and services, and modules (booking, tickets, appointments, delivery)."]],
        [["2. Compte", "2. الحساب", "2. Account"], ["Conditions de création du compte, exactitude des informations, confidentialité du mot de passe, suspension du compte.", "شروط إنشاء الحساب، صحّة المعلومات، سرّية كلمة المرور، إيقاف الحساب.", "Account creation, accuracy of information, password confidentiality, suspension."]],
        [["3. Professionnels", "3. المهنيون", "3. Professionals"], ["Exactitude des informations, prix et offres, relecture avant publication, retrait des contenus non conformes.", "التزامات المهني: صحّة المعلومات والأسعار والعروض، المراجعة قبل النشر، سحب المحتوى غير المطابق.", "Accurate information, prices and offers, review before publication, removal of non-compliant content."]],
        [["4. Réservations et commandes", "4. الحجوزات والطلبات", "4. Bookings and orders"], ["La plateforme est un intermédiaire ; paiement en espèces à la réception ou sur place ; annulation ; le professionnel est responsable du service.", "دور المنصّة كوسيط، الدفع نقدًا عند الاستلام أو في المكان، الإلغاء، مسؤولية المهني عن الخدمة.", "The platform is an intermediary; cash on delivery or on site; cancellation; the professional is responsible for the service."]],
        [["5. Contenus interdits", "5. المحتوى الممنوع", "5. Forbidden content"], ["Contenu trompeur, promotions de santé, produits sur ordonnance, objets interdits à la livraison.", "محتوى مضلّل، عروض صحية ترويجية، منتجات تتطلّب وصفة طبية، أغراض ممنوعة في التوصيل.", "Misleading content, health promotions, prescription products, items banned from delivery."]],
        [["6. Responsabilité", "6. المسؤولية", "6. Liability"], ["Limites de responsabilité de la plateforme ; informations pratiques avec leur source et leur date.", "حدود مسؤولية المنصّة، المعلومات العملية مع مصدرها وتاريخها.", "Limits of the platform’s liability; practical information with source and date."]],
        [["7. Droit applicable", "7. القانون المطبّق", "7. Applicable law"], ["Droit tunisien et tribunaux compétents.", "القانون التونسي والمحاكم المختصّة.", "Tunisian law and competent courts."]],
      ]} /></>}
    </InfoLayout>
  );
}

export function PrivacyPage() {
  return (
    <InfoLayout path="/confidentialite" intro={["Cadre : loi organique n° 63 de 2004 et Instance nationale de protection des données personnelles", "الإطار: القانون الأساسي عدد 63 لسنة 2004 والهيئة الوطنية لحماية المعطيات الشخصية", "Framework: Organic Law 63 of 2004 and the national personal data protection authority"]}>
      {locale => <><Draft locale={locale} /><Blocks locale={locale} items={[
        [["Données collectées", "البيانات التي نجمعها", "Data we collect"], ["Nom, téléphone ou e-mail, langue, favoris et, pour une réservation ou commande, adresse et contenu. Aucune information médicale.", "الاسم، الهاتف أو البريد، اللغة، المفضّلة، وعند الحجز أو الطلب: العنوان ومحتوى الطلب. لا نجمع أي معلومات طبية.", "Name, phone or email, language, favourites and, for a booking or order, address and contents. No medical information."]],
        [["Pourquoi", "لماذا نستعملها", "Why"], ["Gérer le compte, transmettre la réservation ou la commande au seul professionnel concerné, répondre à vos messages, statistiques agrégées sans noms.", "إدارة الحساب، إرسال الحجز أو الطلب إلى المهني المعني فقط، الردّ على رسائلك، إحصائيات مجمّعة دون أسماء.", "Account management, sending bookings or orders only to the professional concerned, replying to you, anonymous statistics."]],
        [["Qui y accède", "من يطّلع عليها", "Who sees it"], ["Le professionnel concerné, le livreur (adresse et téléphone), et l’équipe si nécessaire, chaque accès étant enregistré.", "المهني المعني بطلبك، الموزّع للعنوان والهاتف عند التوصيل، فريق الإدارة عند الحاجة مع تسجيل كل اطّلاع.", "The professional concerned, the courier (address and phone), and staff when needed, with every access logged."]],
        [["Durée de conservation", "مدّة الحفظ", "Retention"], ["Fixée pour chaque type de données (exemple : journal d’accès 12 mois).", "تُحدَّد لكل نوع من البيانات (مثال: سجلّ الوصول 12 شهرًا).", "Set per type of data (e.g. access log: 12 months)."]],
        [["Vos droits", "حقوقك", "Your rights"], ["Accès, rectification, suppression et opposition via la page Contact.", "الاطّلاع، التصحيح، الحذف، والاعتراض، عبر صفحة «اتصل بنا».", "Access, correction, deletion and objection via the Contact page."]],
        [["Cookies", "ملفات تعريف الارتباط", "Cookies"], ["Nécessaires uniquement par défaut ; mesure d’audience après consentement.", "الضرورية فقط افتراضيًا، والقياس بعد موافقتك.", "Necessary only by default; analytics after consent."]],
      ]} /></>}
    </InfoLayout>
  );
}

export function OffersPage() {
  const offers = trpc.catalog.bonsPlans.useQuery();
  const catalogues = trpc.catalog.catalogues.useQuery({ page: 1, pageSize: 12 });
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Toutes les offres", "كل العروض", "All offers"], locale)} intro={tr(["Promotions datées avec expiration automatique, et catalogues des magasins.", "عروض مؤرخة تنتهي تلقائياً وكتالوجات المحلات.", "Dated promotions that expire automatically, and shop catalogues."], locale)} />
          <div className="mt-8 max-w-xl"><AlertSubscribe topic="offres" locale={locale} title={tr(["Être alerté des nouvelles offres", "تنبيه بالعروض الجديدة", "Get new offer alerts"], locale)} /></div>
          <h2 className="mt-8 text-2xl font-extrabold">{tr(["Promos de la semaine", "عروض الأسبوع", "This week's promotions"], locale)}</h2>
          <section className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{offers.data?.items.map((o: any) => <Link key={o.id} href={`/offres/${o.slug}`} className={`${card} block hover:border-[#0e5e6f]`}>{o.image && <img src={o.image} alt="" loading="lazy" className="mb-3 h-40 w-full rounded-xl object-cover" />}<span className="text-xs font-bold uppercase text-[#c2410c]">{o.category}</span><h3 className="mt-1 text-lg font-extrabold">{o.title}</h3><p className="text-sm text-slate-500">{o.merchantName}</p><p className="mt-2 text-sm">{o.discountedPrice && <strong>{o.discountedPrice} </strong>}{o.originalPrice && <s className="text-slate-400">{o.originalPrice}</s>}{o.discountPercentage ? <span className="ms-2 rounded-full bg-[#fff1e6] px-2 py-0.5 text-xs font-bold">-{o.discountPercentage}%</span> : null}</p><p className="mt-2 text-xs text-slate-500">{tr(["Jusqu'au", "حتى", "Until"], locale)} {formatDate(o.expiresAt, locale)}</p></Link>)}</section>
          {offers.data && !offers.data.items.length && <Empty text={tr(["Aucune offre active pour le moment.", "لا توجد عروض نشطة.", "No active offers."], locale)} />}
          <h2 className="mt-12 text-2xl font-extrabold">{tr(["Catalogue du magasin", "كتالوجات المحلات", "Store catalogues"], locale)}</h2>
          <section className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{catalogues.data?.items.map((c: any) => <div key={c.id} className={card}><span className="text-xs font-bold uppercase text-[#c2410c]">{c.category}</span><h3 className="mt-1 font-extrabold">{c.businessName}</h3><p className="mt-2 text-sm text-slate-600">{c.description}</p>{c.source && /^https?:/.test(c.source) && <a href={c.source} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-bold text-[#0e5e6f]">{tr(["Voir le catalogue", "عرض الكتالوج", "View catalogue"], locale)} ↗</a>}</div>)}</section>
          {catalogues.data && !catalogues.data.items.length && <Empty text={tr(["Aucun catalogue publié.", "لا توجد كتالوجات.", "No catalogues."], locale)} />}
        </>
      )}
    </Shell>
  );
}
