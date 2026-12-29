import { CalendarDays, LucideIcon, ShoppingBag, Truck, Utensils } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";

/** Services activés par l'établissement : rien n'est affiché pour les autres. */
export function ServiceCards({ slug, locale }: { slug: string; locale: Parameters<typeof tr>[1] }) {
  const { data } = trpc.tables.page.useQuery({ slug }, { enabled: Boolean(slug), retry: false });
  if (!data) return null;
  const { config, storeSlug, business } = data;
  const menu = storeSlug ? `/livraison/${storeSlug}` : "#produits";
  const phone = business.phone ? `tel:${business.phone.split(/[\/;,]/)[0].replace(/[^\d+]/g, "")}` : null;
  const cards: [boolean, LucideIcon, T3, T3, T3, string | null][] = [
    [Boolean(config.reservation && data.tables.length), CalendarDays, ["Réservation", "الحجز", "Reservation"], ["Réservez votre table à l’avance.", "احجز طاولتك مسبقًا.", "Book your table ahead."], ["Réserver", "احجز", "Book"], `/commerces/${slug}/reserver`],
    [Boolean(config.delivery && storeSlug), Truck, ["Livraison", "التوصيل", "Delivery"], ["Commandez et recevez chez vous.", "اطلب ووصلك لدارك.", "Order to your door."], ["Commander", "اطلب", "Order"], storeSlug ? `/livraison/${storeSlug}` : null],
    [Boolean(config.dineIn), Utensils, ["Sur place", "الاستهلاك في المكان", "Dine-in"], ["Consultez la carte et les prix.", "شوف القائمة والأسعار.", "See the menu and prices."], ["Voir la carte", "شوف القائمة", "View menu"], menu],
    [Boolean(config.takeaway), ShoppingBag, ["À emporter", "للأخذ", "Takeaway"], ["Commandez par téléphone et passez retirer.", "اطلب بالتلفون وتعدّى خوذ طلبك.", "Order by phone and collect."], ["Appeler", "اتصل", "Call"], phone],
  ];
  const shown = cards.filter(c => c[0] && c[5]);
  if (!shown.length) return null;
  return (
    <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {shown.map(([, Icon, title, text, cta, href]) => {
        const body = <><span className="w-fit rounded-xl bg-[#e8f0ff] p-3 text-[#0e5e6f]"><Icon size={22} aria-hidden /></span><strong className="text-[16px]">{tr(title, locale)}</strong><span className="flex-1 text-[13.5px] text-[#64748b]">{tr(text, locale)}</span><span className="nd-btn nd-btn--neon nd-btn--m justify-center">{tr(cta, locale)}</span></>;
        const cls = "nd-card flex flex-col gap-2.5 p-5 hover:border-[#0e5e6f]";
        return href!.startsWith("/") ? <Link key={title[0]} href={href!} className={cls}>{body}</Link> : <a key={title[0]} href={href!} className={cls}>{body}</a>;
      })}
    </section>
  );
}
