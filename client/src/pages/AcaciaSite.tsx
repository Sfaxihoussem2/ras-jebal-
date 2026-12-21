import { FormEvent, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { 
  ArrowLeft, 
  Coffee, 
  Compass, 
  ExternalLink, 
  Heart, 
  Instagram, 
  MapPin, 
  Phone, 
  Pizza, 
  Sparkles, 
  UtensilsCrossed, 
  Clock, 
  Users, 
  PartyPopper, 
  Wine, 
  CakeSlice,
  ChevronRight,
  Facebook
} from "lucide-react";

type MenuItem = {
  id: string;
  name: string;
  category: "cafe" | "boissons" | "pizzas" | "burgers" | "desserts" | "brunch";
  categoryLabel: string;
  description: string;
  price?: string;
  badge?: string;
};

const MENU_ITEMS: MenuItem[] = [
  // Cafés & Boissons chaudes
  {
    id: "c1",
    name: "Espresso Italien Pur Arabica",
    category: "cafe",
    categoryLabel: "Café & Boissons Chaudes",
    description: "Café intense aux arômes riches, torréfaction sélectionnée pour Acacia.",
    badge: "Classique",
    price: "2.5 TND"
  },
  {
    id: "c2",
    name: "Cappuccino Onctueux & Mousse de Lait",
    category: "cafe",
    categoryLabel: "Café & Boissons Chaudes",
    description: "Espresso velouté surmonté d'une mousse de lait crémeuse et cacao en poudre.",
    badge: "Populaire",
    price: "4.0 TND"
  },
  {
    id: "c3",
    name: "Café Crème / Latte Macchiato",
    category: "cafe",
    categoryLabel: "Café & Boissons Chaudes",
    description: "Équilibre parfait entre lait chaud délicat et café espresso mousseux.",
    price: "3.8 TND"
  },
  {
    id: "c4",
    name: "Thé à la Menthe Fraîche aux Pignons",
    category: "cafe",
    categoryLabel: "Café & Boissons Chaudes",
    description: "Thé vert traditionnel infusé aux feuilles de menthe fraîche avec pignons grillés.",
    badge: "Tradition",
    price: "4.5 TND"
  },
  {
    id: "c5",
    name: "Chocolat Chaud Gourmand Maison",
    category: "cafe",
    categoryLabel: "Café & Boissons Chaudes",
    description: "Chocolat fondant au lait entier avec crème fouettée chantilly en option.",
    price: "4.5 TND"
  },

  // Boissons fraîches & Jus
  {
    id: "b1",
    name: "Citronnade Tunisienne aux Amandes",
    category: "boissons",
    categoryLabel: "Jus Frais & Boissons",
    description: "Citronnade artisanale fraîchement pressée relevée d'amandes douces concassées.",
    badge: "Spécialité",
    price: "5.0 TND"
  },
  {
    id: "b2",
    name: "Jus d'Orange Pressé Minute",
    category: "boissons",
    categoryLabel: "Jus Frais & Boissons",
    description: "100% pur jus d'oranges fraîches locales de la région de Bizerte.",
    price: "4.5 TND"
  },
  {
    id: "b3",
    name: "Mojito Vierge Fraise & Menthe",
    category: "boissons",
    categoryLabel: "Jus Frais & Boissons",
    description: "Fraises fraîches écrasées, menthe, citron vert et soda glacé.",
    badge: "Rafraîchissant",
    price: "6.0 TND"
  },
  {
    id: "b4",
    name: "Smoothie Exotique Mangue-Banane",
    category: "boissons",
    categoryLabel: "Jus Frais & Boissons",
    description: "Mélange onctueux de fruits tropicaux et de yaourt brassé nature.",
    price: "6.5 TND"
  },

  // Pizzas & Plats
  {
    id: "p1",
    name: "Pizza Spéciale Acacia",
    category: "pizzas",
    categoryLabel: "Pizzas & Plats",
    description: "Sauce tomate maison, mozzarella fior di latte, viande hachée marinée, champignons frais, poivrons grillés et origan.",
    badge: "Signature",
    price: "16.0 TND"
  },
  {
    id: "p2",
    name: "Pizza Fruits de Mer de Bizerte",
    category: "pizzas",
    categoryLabel: "Pizzas & Plats",
    description: "Crevettes fraîches, calamars, moules, mozzarella fondante et ail persillé.",
    badge: "Mer & Fraîcheur",
    price: "18.0 TND"
  },
  {
    id: "p3",
    name: "Pizza 4 Fromages Italienne",
    category: "pizzas",
    categoryLabel: "Pizzas & Plats",
    description: "Mozzarella, gorgonzola, emmental et parmesan affiné sur pâte fine croustillante.",
    price: "15.0 TND"
  },
  {
    id: "p4",
    name: "Pâtes Penne aux Fruits de Mer Frais",
    category: "pizzas",
    categoryLabel: "Pizzas & Plats",
    description: "Penne al dente dans une sauce tomate parfumée à l'ail, crevettes et calamars de la côte.",
    badge: "Plat du Chef",
    price: "17.5 TND"
  },
  {
    id: "p5",
    name: "Escalope Panée Gourmande & Frites Fraîches",
    category: "pizzas",
    categoryLabel: "Pizzas & Plats",
    description: "Fine escalope croustillante dorée servie avec frites de pommes de terre et salade fraîche.",
    price: "14.5 TND"
  },

  // Burgers & Sandwiches
  {
    id: "s1",
    name: "Burger Gourmand Maison Acacia",
    category: "burgers",
    categoryLabel: "Burgers & Sandwiches",
    description: "Steak de bœuf pur haché minute, cheddar affiné, oignons caramélisés, sauce secrète Acacia et frites.",
    badge: "Très Demandé",
    price: "12.5 TND"
  },
  {
    id: "s2",
    name: "Makloub Artisanal Tunisien",
    category: "burgers",
    categoryLabel: "Burgers & Sandwiches",
    description: "Pâte à pain fraîche garnie de poulet mariné, fromage fondant, salade, tomates et frites.",
    price: "8.5 TND"
  },
  {
    id: "s3",
    name: "Salade César Poulet Grillé & Croûtons",
    category: "burgers",
    categoryLabel: "Burgers & Sandwiches",
    description: "Cœur de laitue croquante, lamelles de poulet grillé aux herbes, copeaux de parmesan et sauce césar.",
    price: "11.0 TND"
  },

  // Desserts & Douceurs
  {
    id: "d1",
    name: "Crêpe Gourmande Nutella & Banane",
    category: "desserts",
    categoryLabel: "Desserts & Douceurs",
    description: "Crêpe dorée généreusement nappée de Nutella avec rondelles de bananes et éclats de noisettes.",
    badge: "Gourmandise",
    price: "7.0 TND"
  },
  {
    id: "d2",
    name: "Gaufre Liégeoise Chocolat & Chantilly",
    category: "desserts",
    categoryLabel: "Desserts & Douceurs",
    description: "Gaufre chaude croustillante au sucre perlé, chocolat fondu et nuage de chantilly.",
    price: "6.5 TND"
  },
  {
    id: "d3",
    name: "Cheesecake Maison Fruits Rouges",
    category: "desserts",
    categoryLabel: "Desserts & Douceurs",
    description: "Base biscuitée dorée, crème onctueuse et coulis de framboises acidulé.",
    price: "6.0 TND"
  },
  {
    id: "d4",
    name: "Coupe de Glace Artisanale 3 Boules",
    category: "desserts",
    categoryLabel: "Desserts & Douceurs",
    description: "Parfums au choix (Vanille de Madagascar, Chocolat noir, Fraise, Pistache, Noisette).",
    price: "5.5 TND"
  },

  // Formules Brunch & Petit-déjeuner
  {
    id: "br1",
    name: "Formule Matin Ras Jebel",
    category: "brunch",
    categoryLabel: "Petit-Déjeuner & Formules",
    description: "Café chaud ou thé au choix, jus d'orange pressé, croissant au beurre chaud, pain frais, beurre et confiture.",
    badge: "Matin",
    price: "7.5 TND"
  },
  {
    id: "br2",
    name: "Formule Brunch Royale Acacia",
    category: "brunch",
    categoryLabel: "Petit-Déjeuner & Formules",
    description: "Café ou cappuccino, jus de fruits frais, omelette au fromage, charcuterie, toasts grillés, yaourt et crêpe sucrée.",
    badge: "Complet",
    price: "14.0 TND"
  }
];

const CATEGORIES = [
  { id: "tous", label: "Tout le Menu", icon: UtensilsCrossed },
  { id: "cafe", label: "Café & Boissons Chaudes", icon: Coffee },
  { id: "boissons", label: "Jus Frais & Mocktails", icon: Wine },
  { id: "pizzas", label: "Pizzas & Plats Chauds", icon: Pizza },
  { id: "burgers", label: "Burgers & Salades", icon: UtensilsCrossed },
  { id: "desserts", label: "Desserts & Glaces", icon: CakeSlice },
  { id: "brunch", label: "Petit-Déjeuner & Brunch", icon: Sparkles },
];

function ReservationForm({ businessId }: { businessId?: number }) {
  const auth = useAuth();
  const mutation = trpc.reservations.create.useMutation();
  const [submitted, setSubmitted] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!businessId) return;
    const form = new FormData(event.currentTarget);
    mutation.mutate({ businessId, customerName: String(form.get("customerName")), customerPhone: String(form.get("customerPhone")), reservationDate: String(form.get("reservationDate")), reservationTime: String(form.get("reservationTime")), numberOfPeople: Number(form.get("numberOfPeople")), customerNotes: String(form.get("customerNotes") || "") }, { onSuccess: result => { setSubmitted(result.reservationReference); event.currentTarget.reset(); } });
  };
  if (submitted) return <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900"><strong>Demande envoyée.</strong><p className="mt-2 text-sm">Référence : {submitted}. Votre demande est en attente de validation par un modérateur.</p></div>;
  return <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
    <h3 className="text-xl font-bold text-[#E4C586]">Demander une réservation</h3>
    <p className="text-sm text-white/70">La demande sera confirmée uniquement après examen par un modérateur.</p>
    {!auth.isAuthenticated && <p className="rounded-lg bg-amber-100/15 p-3 text-sm text-amber-100">Connectez-vous pour suivre votre réservation dans votre compte.</p>}
    <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-sm">Nom complet<input required name="customerName" minLength={2} maxLength={160} className="h-11 rounded-lg px-3 text-slate-900" /></label><label className="grid gap-1 text-sm">Téléphone<input required name="customerPhone" pattern="\+?[0-9 ()-]{8,20}" className="h-11 rounded-lg px-3 text-slate-900" /></label><label className="grid gap-1 text-sm">Date<input required type="date" name="reservationDate" min={today} className="h-11 rounded-lg px-3 text-slate-900" /></label><label className="grid gap-1 text-sm">Heure<input required type="time" name="reservationTime" className="h-11 rounded-lg px-3 text-slate-900" /></label><label className="grid gap-1 text-sm">Nombre de personnes<input required type="number" name="numberOfPeople" min="1" max="100" step="1" className="h-11 rounded-lg px-3 text-slate-900" /></label></div>
    <label className="grid gap-1 text-sm">Notes ou demandes particulières<textarea name="customerNotes" maxLength={2000} className="min-h-24 rounded-lg p-3 text-slate-900" /></label>
    {mutation.error && <p className="text-sm text-rose-200">{mutation.error.message}</p>}
    <button disabled={mutation.isPending || !businessId || !auth.isAuthenticated} className="h-11 rounded-lg bg-[#E4C586] px-5 font-extrabold text-[#16332A] disabled:opacity-60">{mutation.isPending ? "Envoi…" : auth.isAuthenticated ? "Envoyer la demande" : "Connectez-vous pour réserver"}</button>
  </form>;
}

export default function AcaciaSite() {
  const [, params] = useRoute("/commerces/:slug/site");
  const businessQuery = trpc.catalog.businessBySlug.useQuery({ slug: params?.slug ?? "" }, { enabled: Boolean(params?.slug) });
  const [activeCategory, setActiveCategory] = useState<string>("tous");

  const filteredItems = activeCategory === "tous"
    ? MENU_ITEMS
    : MENU_ITEMS.filter((item) => item.category === activeCategory);

  return (
    <div className="min-h-screen bg-[#FDFCF7] text-[#1E293B] font-sans">
      {/* Top Banner Navigation */}
      <header className="sticky top-0 z-50 bg-[#16332A]/95 backdrop-blur-md border-b border-[#285747] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="/acacia-logo.jpg" 
              alt="Acacia Logo" 
              className="w-12 h-12 rounded-xl object-cover border border-white/20 shadow-md"
            />
            <div>
              <span className="block text-lg font-black tracking-wider uppercase font-serif text-[#E4C586]">
                ACACIA
              </span>
              <span className="block text-[11px] font-semibold text-white/70 tracking-wide">
                Café · Restaurant · Espace Familial
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            <a href="#menu" className="hover:text-[#E4C586] transition">Notre Carte</a>
            <a href="#espace" className="hover:text-[#E4C586] transition">L'Espace</a>
            <a href="#contact" className="hover:text-[#E4C586] transition">Infos & Accès</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link 
              href="/commerces/acacia-cafe-restaurant-67" 
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition"
            >
              <ArrowLeft size={14} /> Fiche Annuaire
            </Link>
            <a
              href="tel:+21698268632"
              className="inline-flex items-center gap-2 bg-[#E4C586] hover:bg-[#D4B370] text-[#16332A] px-4 py-2 rounded-lg text-xs font-extrabold shadow-sm transition"
            >
              <Phone size={14} /> Appeler
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section with Night Terrace Photo */}
      <section className="relative overflow-hidden min-h-[520px] flex items-center">
        <div className="absolute inset-0 z-0">
          <img 
            src="/acacia-cover.jpg" 
            alt="Terrasse Acacia Ras Jebel" 
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C1E18]/90 via-[#0C1E18]/75 to-[#0C1E18]/40" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <div className="max-w-2xl text-white">
            <div className="inline-flex items-center gap-2 bg-[#E4C586]/20 border border-[#E4C586]/40 text-[#E4C586] text-xs font-bold px-3 py-1.5 rounded-full mb-5 backdrop-blur-sm">
              <Sparkles size={14} /> Ras Jebel · Boulevard de l'Environnement
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black font-serif leading-tight tracking-tight">
              L'Élégance & la Convivialité à Ras Jebel
            </h1>
            <p className="mt-4 text-base sm:text-lg text-white/80 leading-relaxed font-light">
              Bienvenue chez <strong>Acacia Café & Restaurant</strong>. Profitez de notre magnifique terrasse avec fontaine lumineuse, notre salon de thé climatisé et notre carte gourmande pour des moments inoubliables en famille ou entre amis.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a 
                href="#menu" 
                className="bg-[#E4C586] hover:bg-[#D4B370] text-[#16332A] font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg hover:shadow-xl transition flex items-center gap-2"
              >
                <UtensilsCrossed size={17} /> Découvrir Notre Carte
              </a>
              <a 
                href="tel:+21698268632" 
                className="bg-white/10 hover:bg-white/20 border border-white/30 text-white font-bold text-sm px-6 py-3.5 rounded-xl backdrop-blur-md transition flex items-center gap-2"
              >
                <Phone size={17} /> Réserver une table (+216 98 268 632)
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Ce qui est dans Acacia (Les atouts de l'établissement) */}
      <section id="espace" className="py-20 bg-white border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-extrabold text-[#16332A] uppercase tracking-widest bg-[#E8F1EC] px-3 py-1 rounded-full">
              L'Espace & L'Ambiance
            </span>
            <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold font-serif text-[#16332A]">
              Ce qui rend Acacia unique
            </h2>
            <p className="mt-3 text-slate-500 text-sm sm:text-base leading-relaxed">
              Un lieu pensé dans les moindres détails pour vous offrir confort, détente et plaisirs de la table.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div className="bg-[#FAF8F5] border border-amber-100/80 rounded-2xl p-7 hover:shadow-lg transition">
              <div className="w-12 h-12 rounded-xl bg-[#16332A] text-[#E4C586] flex items-center justify-center mb-5 text-xl">
                🏛️
              </div>
              <h3 className="text-xl font-bold text-[#16332A]">Terrasse & Fontaine Lumineuse</h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Une splendide architecture aux arcades blanches, une fontaine centrale éclairée et des palmiers pour une ambiance méditerranéenne enchanteresse.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-amber-100/80 rounded-2xl p-7 hover:shadow-lg transition">
              <div className="w-12 h-12 rounded-xl bg-[#16332A] text-[#E4C586] flex items-center justify-center mb-5 text-xl">
                👨‍👩‍👧‍👦
              </div>
              <h3 className="text-xl font-bold text-[#16332A]">Espace Familial Respectueux</h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Des salons confortables et spacieux conçus pour les familles, garantissant intimité, calme et sérénité pour petits et grands.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-amber-100/80 rounded-2xl p-7 hover:shadow-lg transition">
              <div className="w-12 h-12 rounded-xl bg-[#16332A] text-[#E4C586] flex items-center justify-center mb-5 text-xl">
                ☕
              </div>
              <h3 className="text-xl font-bold text-[#16332A]">Salon de Thé & Détente</h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Cafés gourmands de torréfaction supérieure, thés parfumés à la menthe et infusions pour vos après-midis ou vos soirées décontractées.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-amber-100/80 rounded-2xl p-7 hover:shadow-lg transition">
              <div className="w-12 h-12 rounded-xl bg-[#16332A] text-[#E4C586] flex items-center justify-center mb-5 text-xl">
                🍕
              </div>
              <h3 className="text-xl font-bold text-[#16332A]">Pizzas & Plats Frais</h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Des pâtes levées avec soin, des ingrédients frais du terroir bizerte-rasjebel, et des recettes authentiques cuisinées minute.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-amber-100/80 rounded-2xl p-7 hover:shadow-lg transition">
              <div className="w-12 h-12 rounded-xl bg-[#16332A] text-[#E4C586] flex items-center justify-center mb-5 text-xl">
                🎉
              </div>
              <h3 className="text-xl font-bold text-[#16332A]">Anniversaires & Événements</h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Accueil et organisation de vos réceptions d'anniversaires, réussites et fêtes familiales dans un décor lumineux et festif.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-amber-100/80 rounded-2xl p-7 hover:shadow-lg transition">
              <div className="w-12 h-12 rounded-xl bg-[#16332A] text-[#E4C586] flex items-center justify-center mb-5 text-xl">
                🌟
              </div>
              <h3 className="text-xl font-bold text-[#16332A]">Service Attentionné & Chaleureux</h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Une équipe accueillante et professionnelle aux petits soins pour vous offrir une visite agréable à chaque passage.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Le Menu & La Carte Section */}
      <section id="menu" className="py-20 bg-[#FDFCF7]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-extrabold text-[#16332A] uppercase tracking-widest bg-[#E4C586]/30 px-3 py-1 rounded-full">
              Carte Gourmande
            </span>
            <h2 className="mt-4 text-3xl sm:text-5xl font-extrabold font-serif text-[#16332A]">
              Le Menu Acacia
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Découvrez notre sélection de cafés, boissons rafraîchissantes, spécialités salées et douceurs sucrées.
            </p>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-10 no-scrollbar justify-start sm:justify-center">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-[#16332A] text-[#E4C586] shadow-md scale-105"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-[#16332A] hover:text-[#16332A]"
                  }`}
                >
                  <Icon size={15} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Menu Items Grid */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between hover:border-[#16332A] hover:shadow-md transition group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#16332A]/70">
                      {item.categoryLabel}
                    </span>
                    {item.badge && (
                      <span className="bg-[#E4C586]/25 text-[#16332A] text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#16332A] transition">
                    {item.name}
                  </h3>
                  <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {item.price && (
                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Prix indicatif</span>
                    <span className="text-sm font-extrabold text-[#16332A] bg-[#E8F1EC] px-2.5 py-1 rounded-lg">
                      {item.price}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-12 text-center bg-white border border-slate-200 rounded-2xl p-6 max-w-xl mx-auto shadow-sm">
            <p className="text-xs text-slate-500 leading-relaxed">
              💡 Les recettes et spécialités du jour sont disponibles directement sur place. N'hésitez pas à demander les suggestions du chef à notre personnel !
            </p>
          </div>
        </div>
      </section>

      <section id="reservation" className="bg-[#16332A] py-16 text-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6"><ReservationForm businessId={businessQuery.data?.business.id} /></div>
      </section>

      {/* Informations & Contact */}
      <section id="contact" className="py-20 bg-[#16332A] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-2 items-center">
            <div>
              <span className="text-xs font-extrabold text-[#E4C586] uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full">
                Accès & Réservation
              </span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold font-serif">
                Rendez-nous visite à Ras Jebel
              </h2>
              <p className="mt-3 text-white/70 text-sm leading-relaxed">
                Facilement accessible sur le Boulevard de l'Environnement, Acacia vous accueille tous les jours dans un cadre convivial.
              </p>

              <div className="mt-8 space-y-4 text-sm">
                <div className="flex items-start gap-3 bg-white/5 p-4 rounded-xl border border-white/10">
                  <MapPin className="text-[#E4C586] shrink-0 mt-0.5" size={18} />
                  <div>
                    <strong className="block text-white">Adresse</strong>
                    <span className="text-white/70">Boulevard de l'Environnement, 7070 Ras Jebel, Tunisie</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-white/5 p-4 rounded-xl border border-white/10">
                  <Phone className="text-[#E4C586] shrink-0 mt-0.5" size={18} />
                  <div>
                    <strong className="block text-white">Téléphone & Réservations</strong>
                    <a href="tel:+21698268632" className="text-[#E4C586] hover:underline font-bold">
                      +216 98 268 632
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-white/5 p-4 rounded-xl border border-white/10">
                  <Clock className="text-[#E4C586] shrink-0 mt-0.5" size={18} />
                  <div>
                    <strong className="block text-white">Horaires d'ouverture</strong>
                    <span className="text-white/70">Ouvert 7 jours sur 7 de 07h00 à 00h00</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="https://www.instagram.com/acacia_cafe_restaurant_/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:opacity-95 transition"
                >
                  <Instagram size={16} /> Suivre sur Instagram
                </a>
                <a
                  href="https://www.facebook.com/100052590804463/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 bg-[#1877F2] text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:opacity-95 transition"
                >
                  <Facebook size={16} /> Page Facebook
                </a>
              </div>
            </div>

            {/* Visual Card / Highlights */}
            <div className="relative">
              <div className="rounded-3xl overflow-hidden border-2 border-[#E4C586]/40 shadow-2xl">
                <img 
                  src="/acacia-cover.jpg" 
                  alt="Acacia soirée" 
                  className="w-full h-80 object-cover"
                />
                <div className="bg-[#0F241E] p-6 text-center">
                  <h4 className="text-lg font-bold text-[#E4C586] font-serif">
                    Une soirée mémorable vous attend
                  </h4>
                  <p className="mt-2 text-xs text-white/70">
                    Venez déguster un café ou un dîner sous la fraîcheur de la fontaine et la splendeur des arcades.
                  </p>
                  <a
                    href="tel:+21698268632"
                    className="mt-5 inline-flex items-center justify-center gap-2 w-full bg-[#E4C586] text-[#16332A] font-extrabold text-xs py-3 rounded-xl hover:bg-[#D4B370] transition shadow-md"
                  >
                    <Phone size={15} /> Appeler le restaurant (+216 98 268 632)
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0C1E18] border-t border-white/10 py-8 text-white/60 text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-white tracking-wider">ACACIA CAFÉ & RESTAURANT</span>
            <span>· Ras Jebel, Tunisie</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/commerces/acacia-cafe-restaurant-67" className="hover:text-white transition">
              Fiche Commerce
            </Link>
            <Link href="/" className="hover:text-white transition">
              Ras Jebel Digital
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
