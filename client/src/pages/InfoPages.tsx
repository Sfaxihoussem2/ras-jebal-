import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { AlertSubscribe } from "@/components/AlertSubscribe";
import { useSiteSettings } from "@/lib/siteSettings";
import { trpc } from "@/lib/trpc";
import { whatsappLink } from "@/nd/listing";
import { T3, tr } from "@/lib/verticals";
import { Hero, Label, Shell, btnPrimary, card, formatDate, inputCls, Empty } from "./directory/shared";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className={`${card} mt-5`}><h2 className="text-xl font-extrabold">{title}</h2><div className="mt-3 space-y-3 leading-7 text-slate-700">{children}</div></section>
);

export function AboutPage() {
  const stats = trpc.catalog.stats.useQuery();
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["À propos", "من نحن", "About us"], locale)} intro={tr(["Ras Jebel Digital facilite l'accès aux informations locales de Ras Jebel (Bizerte).", "رأس الجبل الرقمي يسهّل الوصول إلى المعلومات المحلية في رأس الجبل (بنزرت).", "Ras Jebel Digital makes local information in Ras Jebel (Bizerte) easier to reach."], locale)} />
          <Section title={tr(["Qui sommes-nous", "من نحن", "Who we are"], locale)}><p>{tr(["Une plateforme locale qui regroupe commerces, services publics, transport, emploi, événements et bons plans de Ras Jebel, pour éviter les déplacements inutiles.", "منصة محلية تجمع المحلات والخدمات العمومية والنقل والشغل والأحداث والعروض في رأس الجبل.", "A local platform gathering shops, public services, transport, jobs, events and deals in Ras Jebel."], locale)}</p></Section>
          <Section title={tr(["Mission et valeurs", "المهمة والقيم", "Mission and values"], locale)}>
            <ul className="list-disc ps-5">
              <li>{tr(["Utile : l'information pratique d'abord (pharmacies de garde, bus, prières).", "مفيد: المعلومة العملية أولاً.", "Useful: practical information first."], locale)}</li>
              <li>{tr(["Fiable : aucune donnée inventée, chaque fiche cite sa source ou attend sa validation.", "موثوق: لا بيانات مختلقة، كل بطاقة لها مصدر أو تنتظر المراجعة.", "Reliable: no invented data, every entry cites a source or awaits review."], locale)}</li>
              <li>{tr(["Local : l'économie de Ras Jebel passe avant tout.", "محلي: اقتصاد رأس الجبل أولاً.", "Local: Ras Jebel's economy comes first."], locale)}</li>
              <li>{tr(["Accessible : arabe, français et anglais, mobile d'abord.", "متاح: العربية والفرنسية والإنجليزية.", "Accessible: Arabic, French and English, mobile-first."], locale)}</li>
            </ul>
          </Section>
          <Section title={tr(["Porteur du projet", "صاحب المشروع", "Project owner"], locale)}><p>{tr(["Projet porté par l'équipe RAS JEBEL DIGITAL. Contactez-nous pour toute collaboration.", "مشروع يقوده فريق رأس الجبل الرقمي.", "Project led by the RAS JEBEL DIGITAL team."], locale)}</p></Section>
          <Section title={tr(["Sources des données", "مصادر البيانات", "Data sources"], locale)}><ul className="list-disc ps-5"><li>Med.tn — pharmacies</li><li>Bizerte Connect — immobilier, transport</li><li>SRTB / SNTRI — bus</li><li>JCI Ras Jebel — patrimoine</li><li>{tr(["Contributions des commerçants, validées par l'administration", "مساهمات التجار بعد مراجعة الإدارة", "Merchant contributions reviewed by the admin"], locale)}</li></ul></Section>
          <Section title={tr(["Chiffres clés", "أرقام", "Key figures"], locale)}>
            {stats.data?.available ? <div className="grid gap-3 sm:grid-cols-4">{([["businesses", ["Commerces", "محلات", "Businesses"]], ["products", ["Produits", "منتجات", "Products"]], ["services", ["Services", "خدمات", "Services"]], ["catalogues", ["Catalogues", "كتالوجات", "Catalogues"]]] as [keyof typeof stats.data, T3][]).map(([k, l]) => <div key={k} className="rounded-xl bg-[#f0f2f4] p-4 text-center"><div className="text-3xl font-black">{String(stats.data![k])}</div><div className="text-xs font-bold uppercase text-slate-500">{tr(l, locale)}</div></div>)}</div> : <p>{tr(["Chiffres indisponibles.", "الأرقام غير متاحة.", "Figures unavailable."], locale)}</p>}
          </Section>
          <Section title={tr(["Partenaires", "الشركاء", "Partners"], locale)}><p>{tr(["Les enseignes partenaires sont listées sur la page d'accueil.", "الشركاء مذكورون في الصفحة الرئيسية.", "Partner brands are listed on the home page."], locale)} <Link href="/#partners" className="font-bold text-[#0e5e6f]">→</Link></p></Section>
          <Section title={tr(["Nous contacter", "اتصل بنا", "Contact us"], locale)}><Link href="/contact" className={btnPrimary}>{tr(["Page contact", "صفحة الاتصال", "Contact page"], locale)}</Link></Section>
        </>
      )}
    </Shell>
  );
}

export function ContactPage() {
  const [done, setDone] = useState<string | null>(null); const { settings } = useSiteSettings();
  const ways = [settings?.contactPhone && [`tel:${settings.contactPhone.replace(/\s+/g, "")}`, settings.contactPhone], settings?.contactWhatsapp && [whatsappLink(settings.contactWhatsapp) ?? "", `WhatsApp ${settings.contactWhatsapp}`], settings?.contactEmail && [`mailto:${settings.contactEmail}`, settings.contactEmail]].filter((x): x is string[] => !!x && !!x[0]);
  const create = trpc.requests.create.useMutation({ onSuccess: r => setDone(r.reference), onError: e => toast.error(e.message) });
  const submit = (ev: FormEvent<HTMLFormElement>) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); create.mutate({ kind: "contact", name: String(f.get("name")), phone: String(f.get("phone")), email: String(f.get("email") ?? ""), message: String(f.get("message")), payload: { subject: String(f.get("subject")) } }); };
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Contact", "اتصل بنا", "Contact"], locale)} intro={tr(["Une question, une suggestion, une erreur à signaler ? Écrivez-nous.", "سؤال أو اقتراح أو خطأ؟ راسلنا.", "A question, suggestion or error to report? Write to us."], locale)} />
          {ways.length > 0 && <ul className="mx-auto mt-6 flex max-w-2xl flex-wrap gap-3">{ways.map(([href, text]) => <li key={href}><a href={href} className="nd-btn nd-btn--m nd-btn--outline"><bdi dir="ltr">{text}</bdi></a></li>)}</ul>}
          {done ? <div className={`${card} mt-8 bg-emerald-50`} role="status"><p className="font-bold text-emerald-900">{tr(["Message envoyé", "تم إرسال الرسالة", "Message sent"], locale)} · <span className="font-mono">{done}</span></p></div> : (
            <form onSubmit={submit} className={`${card} mx-auto mt-8 grid max-w-2xl gap-3`}>
              <Label text={tr(["Nom", "الاسم", "Name"], locale)}><input name="name" required minLength={2} className={inputCls} /></Label>
              <div className="grid gap-3 sm:grid-cols-2"><Label text={tr(["Téléphone", "الهاتف", "Phone"], locale)}><input name="phone" required minLength={6} className={inputCls} /></Label><Label text="E-mail"><input name="email" type="email" className={inputCls} /></Label></div>
              <Label text={tr(["Sujet", "الموضوع", "Subject"], locale)}><input name="subject" required className={inputCls} /></Label>
              <Label text="Message"><textarea name="message" required minLength={10} className={`${inputCls} min-h-32 py-2`} /></Label>
              <button disabled={create.isPending} className={btnPrimary}>{tr(["Envoyer", "إرسال", "Send"], locale)}</button>
            </form>
          )}
        </>
      )}
    </Shell>
  );
}

export function LegalPage() {
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Mentions légales", "المعلومات القانونية", "Legal notice"], locale)} intro={tr(["Conditions générales d'utilisation et données personnelles — version de travail à valider juridiquement avant publication.", "الشروط وحماية المعطيات — نسخة عمل تحتاج مراجعة قانونية.", "Terms of use and personal data — working draft to be legally reviewed before publication."], locale)} />
          <Section title={tr(["Éditeur", "الناشر", "Publisher"], locale)}><p>RAS JEBEL DIGITAL — Ras Jebel, Bizerte, Tunisie. <Link href="/contact" className="font-bold text-[#0e5e6f]">{tr(["Nous contacter", "اتصل بنا", "Contact us"], locale)}</Link></p></Section>
          <Section title="CGU">
            <ol className="list-decimal ps-5">
              <li>{tr(["Le site fournit des informations locales à titre indicatif ; vérifiez horaires et disponibilités auprès du professionnel.", "المعلومات للإرشاد فقط، تحقق من الأوقات لدى المهني.", "Information is indicative; check hours and availability with the professional."], locale)}</li>
              <li>{tr(["Les annonces, offres et événements publiés par les utilisateurs sont modérés avant publication ; l'éditeur peut les refuser ou les retirer.", "الإعلانات تخضع للمراجعة قبل النشر وللإدارة حق الرفض أو الحذف.", "User-submitted listings are moderated before publication and may be refused or removed."], locale)}</li>
              <li>{tr(["Il est interdit de publier un contenu illicite, trompeur ou portant atteinte aux droits d'autrui.", "يمنع نشر محتوى غير قانوني أو مضلل.", "Publishing unlawful, misleading or infringing content is forbidden."], locale)}</li>
              <li>{tr(["Les transactions et réservations se concluent directement entre l'utilisateur et le professionnel.", "المعاملات تتم مباشرة بين المستخدم والمهني.", "Transactions and bookings are concluded directly between the user and the professional."], locale)}</li>
            </ol>
          </Section>
          <Section title={tr(["Données personnelles", "المعطيات الشخصية", "Personal data"], locale)}>
            <p>{tr(["Nous collectons uniquement les données nécessaires : nom, téléphone, e-mail et position (taxi), pour traiter vos demandes, comptes, alertes et favoris.", "نجمع فقط المعطيات اللازمة: الاسم والهاتف والبريد والموقع (تاكسي).", "We only collect what is necessary: name, phone, email and position (taxi)."], locale)}</p>
            <p>{tr(["Ces données sont transmises au professionnel concerné pour traiter votre demande et ne sont pas vendues. Vous pouvez demander l'accès, la rectification ou la suppression via la page Contact.", "تُمرَّر للمهني المعني ولا تُباع، ويمكنك طلب الحذف عبر صفحة الاتصال.", "They are passed to the relevant professional and never sold. Request access, correction or deletion via the Contact page."], locale)}</p>
          </Section>
        </>
      )}
    </Shell>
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
