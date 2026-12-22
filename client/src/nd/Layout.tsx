import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, ShoppingBag } from "lucide-react";
import { useLocale } from "@/components/marketplace";
import type { Locale } from "@/lib/i18n";
import { useCart } from "@/lib/cart";
import { useSiteSettings } from "@/lib/siteSettings";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";
import { whatsappLink } from "./listing";
import { SearchSuggest } from "./SearchSuggest";
import "./nd.css";

/** Icône de la maquette, à sa taille d'origine (les SVG portent leurs propres width/height). */
export const Icon = ({ name, className = "" }: { name: string; className?: string }) => <img src={`/nd/icons/${name}.svg`} alt="" aria-hidden className={`shrink-0 ${className}`} />;

const NAV: { href: string; label: T3 }[] = [
  { href: "/commerces", label: ["Shopping", "التسوّق", "Shopping"] },
  { href: "/offres", label: ["Offres", "العروض", "Offers"] },
  { href: "/prestataires", label: ["Services", "الخدمات", "Services"] },
  { href: "/evenementiel", label: ["Fêtes", "المناسبات", "Celebrations"] },
  { href: "/nature-tourisme", label: ["Découvrir", "اكتشف", "Discover"] },
  { href: "/guide", label: ["Guide de la ville", "دليل المدينة", "City guide"] },
];

function TopBar({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  const weather = trpc.catalog.weather.useQuery(undefined, { staleTime: 30 * 60_000 });
  const prayer = trpc.catalog.prayerTimes.useQuery(undefined, { staleTime: 60 * 60_000 });
  const dhuhr = prayer.data?.timings?.Dhuhr;
  const info = "flex items-center gap-1.5 whitespace-nowrap hover:underline";
  return (
    <div className="hidden h-9 bg-[var(--nd-brand-dark)] text-[13px] text-white md:block">
      <div className="nd-container flex h-full items-center justify-between">
        <div className="flex items-center gap-7">
          {weather.data && <Link href="/meteo" className={info}><Icon name="sun" />{weather.data.temperature}° · {tr(["Ras Jebel", "رأس الجبل", "Ras Jebel"], locale)}</Link>}
          {dhuhr && <Link href="/prieres" className={info}><Icon name="moon" />{tr(["Dhohr", "الظهر", "Dhuhr"], locale)} <bdi>{dhuhr}</bdi></Link>}
          <Link href="/buses" className={info}><Icon name="bus" />{tr(["Horaires des bus", "أوقات الحافلات", "Bus times"], locale)}</Link>
          <Link href="/pharmacies" className={info}><Icon name="pharmacy" />{tr(["Pharmacie de garde", "صيدلية الحراسة", "On-duty pharmacy"], locale)}</Link>
        </div>
        <label className="flex items-center gap-1.5 font-medium">
          <Icon name="globe-white" />
          <select aria-label="Langue · اللغة · Language" value={locale} onChange={e => setLocale(e.target.value as Locale)} className="cursor-pointer bg-transparent font-medium outline-none [&>option]:text-[var(--nd-ink)]">
            <option value="ar">العربية</option><option value="fr">Français</option><option value="en">English</option>
          </select>
        </label>
      </div>
    </div>
  );
}

function Logo({ locale }: { locale: Locale }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label={tr(["Accueil — Ras Jebel Digital", "الرئيسية — رأس الجبل الرقمية", "Home — Ras Jebel Digital"], locale)}>
      <span className="grid size-11 place-items-center rounded-[10px] bg-[var(--nd-brand)] text-[24px] font-extrabold leading-none text-white">ر</span>
      <span className="flex flex-col leading-[1.2]"><span className="text-[20px] font-extrabold text-[var(--nd-brand)]">{tr(["Ras Jebel", "رأس الجبل", "Ras Jebel"], locale)}</span><span className="text-[14px] font-semibold">{tr(["Digital", "الرقمية", "Digital"], locale)}</span></span>
    </Link>
  );
}

function Header({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  const cart = useCart(); const { isClosed } = useSiteSettings();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const action = "flex items-center gap-1.5 px-2 text-[14px] font-medium whitespace-nowrap hover:text-[var(--nd-brand)]";
  return (
    <header className="bg-white">
      <TopBar locale={locale} setLocale={setLocale} />
      <div className="nd-container flex h-14 items-center justify-between gap-4 lg:h-20">
        <Logo locale={locale} />
        <SearchSuggest locale={locale} className="hidden w-[520px] max-w-full lg:flex" />
        <div className="flex items-center gap-3">
          <Link href="/compte" className={action}><Icon name="user" /><span className="hidden sm:inline">{tr(["Mon compte", "حسابي", "My account"], locale)}</span></Link>
          <Link href="/compte/favoris" className={action}><Icon name="heart" /><span className="hidden sm:inline">{tr(["Favoris", "المفضلة", "Favourites"], locale)}</span></Link>
          {cart.count > 0 && <Link href="/panier" aria-label={tr([`Panier : ${cart.count} article(s)`, `السلّة: ${cart.count}`, `Cart: ${cart.count} item(s)`], locale)} className={action}><span className="relative"><ShoppingBag size={20} aria-hidden /><span className="absolute -end-2 -top-2 grid min-w-[18px] place-items-center rounded-full bg-[var(--nd-promo)] px-1 text-[11px] font-bold leading-[18px] text-white">{cart.count}</span></span></Link>}
          <Link href="/pro/inscription" className="nd-btn nd-btn--m hidden lg:inline-flex"><Icon name="plus" className="invert" />{tr(["Ajouter mon activité", "أضف نشاطك التجاري", "Add my business"], locale)}</Link>
          <button type="button" className="grid size-10 place-items-center rounded-lg lg:hidden" aria-expanded={open} aria-controls="nd-menu" aria-label={tr(["Menu", "القائمة", "Menu"], locale)} onClick={() => setOpen(o => !o)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
      </div>
      <nav id="nd-menu" aria-label={tr(["Menu principal", "القائمة الرئيسية", "Main menu"], locale)} className={`border-b border-[var(--nd-line)] ${open ? "block" : "hidden"} lg:block`}>
        <div className="nd-container flex flex-col gap-1 py-3 lg:h-14 lg:flex-row lg:items-center lg:justify-between lg:py-0">
          <SearchSuggest locale={locale} className="mb-2 lg:hidden" />
          <div className="flex flex-col gap-1 lg:flex-row">{NAV.filter(n => !isClosed(n.href)).map(n => <Link key={n.href} href={n.href} aria-current={location.startsWith(n.href) ? "page" : undefined} className="nd-nav-item" onClick={() => setOpen(false)}>{tr(n.label, locale)}</Link>)}</div>
          {!isClosed("/immobilier") && <Link href="/immobilier" className="nd-nav-item !text-[15px] !font-medium !text-[var(--nd-muted)]"><Icon name="building" />{tr(["Immobilier", "العقارات", "Real estate"], locale)}</Link>}
          <Link href="/pro/inscription" className="nd-btn nd-btn--m mt-2 lg:hidden">{tr(["Ajouter mon activité", "أضف نشاطك التجاري", "Add my business"], locale)}</Link>
        </div>
      </nav>
    </header>
  );
}

function Footer({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  const { settings, isClosed } = useSiteSettings(); const phone = settings?.contactPhone; const wa = settings?.contactWhatsapp && whatsappLink(settings.contactWhatsapp);
  const col = (title: T3, links: [string, T3][]) => (
    <div className="flex flex-col gap-2.5"><h2 className="text-[15px] font-bold text-white">{tr(title, locale)}</h2>{links.filter(([href]) => !isClosed(href)).map(([href, label]) => <Link key={href + label[0]} href={href} className="text-[14px] text-[var(--nd-footer-text)] hover:text-white">{tr(label, locale)}</Link>)}</div>
  );
  return (
    <footer className="bg-[var(--nd-ink)] pb-8 pt-14">
      <div className="nd-container flex flex-col gap-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[340px_repeat(4,1fr)]">
          <div className="flex flex-col gap-3"><p className="text-[20px] font-extrabold text-white">{tr(["Ras Jebel Digital", "رأس الجبل الرقمية", "Ras Jebel Digital"], locale)}</p><p className="text-[14px] text-[var(--nd-footer-text)]">{tr(["Votre guide quotidien à Ras Jebel : commerces, offres et services au même endroit.", "دليلك اليومي في رأس الجبل: المحلات والعروض والخدمات في مكان واحد.", "Your daily guide to Ras Jebel: shops, offers and services in one place."], locale)}</p></div>
          {col(["Parcourir", "تصفّح", "Browse"], [...NAV.map(n => [n.href, n.label] as [string, T3]), ["/immobilier", ["Immobilier", "العقارات", "Real estate"]]])}
          {col(["Informations", "معلومات", "Information"], [["/a-propos", ["À propos", "من نحن", "About us"]], ["/contact", ["Contact", "اتصل بنا", "Contact"]], ["/mentions-legales", ["Mentions légales", "شروط الاستخدام", "Legal notice"]]])}
          {col(["Professionnels", "للمهنيين", "For professionals"], [["/pro/inscription", ["Ajouter mon activité", "أضف نشاطك التجاري", "Add my business"]], ["/pro", ["Espace pro", "فضاء المهنيين", "Pro space"]], ["/connexion", ["Connexion", "تسجيل الدخول", "Sign in"]]])}
          <div className="flex flex-col gap-2.5">{col(["Nous contacter", "اتصل بنا", "Contact us"], [["/contact", ["Formulaire de contact", "نموذج الاتصال", "Contact form"]]])}{[phone && [`tel:${phone.replace(/\s+/g, "")}`, phone], wa && [wa, "WhatsApp"], settings?.contactEmail && [`mailto:${settings.contactEmail}`, settings.contactEmail]].filter((x): x is string[] => !!x).map(([href, text]) => <a key={href} href={href} className="break-all text-[14px] text-[var(--nd-footer-text)] hover:text-white"><bdi dir="ltr">{text}</bdi></a>)}</div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--nd-ink-2)] pt-5">
          <p className="text-[13px] text-[var(--nd-placeholder)]">© {new Date().getFullYear()} {tr(["Ras Jebel Digital · Tous droits réservés", "رأس الجبل الرقمية · جميع الحقوق محفوظة", "Ras Jebel Digital · All rights reserved"], locale)}</p>
          <label className="flex items-center gap-1.5 rounded-lg border border-[var(--nd-muted)] px-3 py-1.5 text-[13px] text-white"><Icon name="globe-white" /><select aria-label="Langue · اللغة · Language" value={locale} onChange={e => setLocale(e.target.value as Locale)} className="cursor-pointer bg-transparent outline-none [&>option]:text-[var(--nd-ink)]"><option value="ar">العربية</option><option value="fr">Français</option><option value="en">English</option></select></label>
        </div>
      </div>
    </footer>
  );
}

/** Gabarit des pages internes du nouveau design. */
export function NdShell({ children }: { children: (ctx: { locale: Locale }) => ReactNode }) {
  const { locale, setLocale } = useLocale();
  return (
    <div className="nd" dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <a href="#nd-main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">{tr(["Aller au contenu", "انتقل إلى المحتوى", "Skip to content"], locale)}</a>
      <Header locale={locale} setLocale={setLocale} />
      <main id="nd-main">{children({ locale })}</main>
      <Footer locale={locale} setLocale={setLocale} />
    </div>
  );
}
