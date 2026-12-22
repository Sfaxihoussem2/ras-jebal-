import type { Locale } from "@/lib/i18n";

/** [français, arabe, anglais] */
export type T3 = [string, string, string];
export const tr = (value: T3, locale: Locale) => value[locale === "fr" ? 0 : locale === "ar" ? 1 : 2];

export type Field = { key: string; label: T3; type?: "text" | "number" | "date" | "time" | "url" | "select" | "textarea"; options?: string[]; filter?: boolean; required?: boolean };
export type RequestConfig = { kind: string; cta: T3; title: T3; dateLabel?: T3; fields: Field[] };
export type Vertical = {
  key: string;
  route: string; // liste
  detailBase: string; // /emploi → /emploi/:slug
  title: T3;
  intro: T3;
  group: "emploi" | "evenementiel" | "hebergement" | "beaute" | "sante" | "annonces" | "evenements" | "voitures";
  priceLabel?: T3;
  fields: Field[];
  request?: RequestConfig;
  expiresInDays?: number;
  empty: T3;
};

const phoneField: Field = { key: "guests", label: ["Nombre de personnes", "عدد الأشخاص", "Number of people"], type: "number" };

export const VERTICALS: Vertical[] = [
  {
    key: "jobs", route: "/emploi", detailBase: "/emploi", group: "emploi", expiresInDays: 30,
    title: ["Offres d'emploi", "عروض الشغل", "Job offers"],
    intro: ["Offres locales publiées après validation, avec salaire et horaires obligatoires. Elles expirent après 30 jours.", "عروض شغل محلية بعد المراجعة مع الأجر والتوقيت، وتنتهي بعد 30 يوماً.", "Local jobs published after review, with salary and hours. They expire after 30 days."],
    priceLabel: ["Salaire", "الأجر", "Salary"],
    empty: ["Aucune offre d'emploi publiée pour le moment.", "لا توجد عروض شغل منشورة حالياً.", "No job offers published yet."],
    fields: [
      { key: "sector", label: ["Secteur d'activité", "القطاع", "Sector"], type: "select", filter: true, options: ["Commerce", "Restauration", "Bâtiment", "Santé", "Services", "Agriculture", "Éducation", "Autre"] },
      { key: "contract", label: ["Contrat", "العقد", "Contract"], type: "select", filter: true, options: ["CDI", "CDD", "Saisonnier", "Stage"] },
      { key: "schedule", label: ["Temps de travail", "التوقيت", "Schedule"], type: "select", filter: true, options: ["Temps plein", "Temps partiel"] },
      { key: "hours", label: ["Horaires", "الساعات", "Hours"], required: true },
      { key: "company", label: ["Entreprise", "المؤسسة", "Company"], required: true },
    ],
    request: { kind: "application", cta: ["Postuler", "قدّم ترشحك", "Apply"], title: ["Postuler à cette offre", "الترشح لهذا العرض", "Apply to this job"], fields: [{ key: "experience", label: ["Expérience", "الخبرة", "Experience"], type: "textarea" }] },
  },
  {
    key: "cars", route: "/location-voitures", detailBase: "/location-voitures", group: "voitures",
    title: ["Location de voitures", "كراء السيارات", "Car rental"],
    intro: ["Agences et véhicules : filtrez par catégorie, boîte, prix par jour et disponibilité.", "وكالات وسيارات: صفّ حسب الصنف وناقل الحركة والسعر اليومي.", "Agencies and vehicles: filter by category, gearbox, daily price and availability."],
    priceLabel: ["Prix par jour", "السعر اليومي", "Price per day"],
    empty: ["Aucun véhicule publié pour le moment.", "لا توجد سيارات منشورة حالياً.", "No vehicles published yet."],
    fields: [
      { key: "category", label: ["Catégorie", "الصنف", "Category"], type: "select", filter: true, options: ["Citadine", "Berline", "SUV", "Utilitaire", "Monospace"] },
      { key: "gearbox", label: ["Boîte", "ناقل الحركة", "Gearbox"], type: "select", filter: true, options: ["Manuelle", "Automatique"] },
      { key: "availability", label: ["Disponibilité", "التوفر", "Availability"], type: "select", filter: true, options: ["Disponible", "Sur demande"] },
      { key: "deposit", label: ["Caution et conditions", "الضمان والشروط", "Deposit and conditions"] },
      { key: "mileage", label: ["Kilométrage inclus", "الكيلومترات المشمولة", "Included mileage"] },
      { key: "agency", label: ["Agence", "الوكالة", "Agency"] },
    ],
    request: { kind: "car_rental", cta: ["Demander la location", "اطلب الكراء", "Request rental"], title: ["Demande de location", "طلب كراء", "Rental request"], dateLabel: ["Date de prise", "تاريخ الاستلام", "Pick-up date"], fields: [{ key: "returnDate", label: ["Date de retour", "تاريخ الإرجاع", "Return date"], type: "date", required: true }] },
  },
  {
    key: "venues", route: "/evenementiel/salles", detailBase: "/evenementiel/salles", group: "evenementiel",
    title: ["Salles des fêtes", "قاعات الأفراح", "Event halls"],
    intro: ["Capacité, prix indicatif, photos et disponibilités. Contactez la salle pour une visite.", "السعة والسعر التقريبي والصور والتوفر. تواصل مع القاعة لطلب زيارة.", "Capacity, indicative price, photos and availability. Contact the hall to arrange a visit."],
    priceLabel: ["Prix indicatif", "السعر التقريبي", "Indicative price"],
    empty: ["Aucune salle publiée pour le moment.", "لا توجد قاعات منشورة حالياً.", "No halls published yet."],
    fields: [{ key: "capacity", label: ["Capacité (personnes)", "السعة", "Capacity"], type: "number" }, { key: "availability", label: ["Disponibilités", "التوفر", "Availability"] }],
    request: { kind: "visit", cta: ["Demander une visite", "اطلب زيارة", "Request a visit"], title: ["Visite et contact", "زيارة وتواصل", "Visit and contact"], dateLabel: ["Date souhaitée", "التاريخ المطلوب", "Preferred date"], fields: [phoneField] },
  },
  {
    key: "equipment", route: "/evenementiel/materiel", detailBase: "/evenementiel/materiel", group: "evenementiel",
    title: ["Location déco et matériel", "كراء الديكور والتجهيزات", "Decor and equipment rental"],
    intro: ["Tables, chaises, tentes, sono, éclairage et décoration de mariage, avec livraison et montage.", "طاولات وكراسي وخيام وصوتيات وإضاءة وديكور أعراس مع التوصيل والتركيب.", "Tables, chairs, tents, sound, lighting and wedding decor, with delivery and set-up."],
    priceLabel: ["Tarif", "التعريفة", "Rate"],
    empty: ["Aucun prestataire de matériel publié pour le moment.", "لا يوجد مزودو تجهيزات منشورون حالياً.", "No equipment providers published yet."],
    fields: [{ key: "type", label: ["Type", "النوع", "Type"], type: "select", filter: true, options: ["Tables et chaises", "Tentes", "Sono et éclairage", "Décoration de mariage"] }, { key: "delivery", label: ["Livraison et montage", "التوصيل والتركيب", "Delivery and set-up"], type: "select", options: ["Oui", "Non", "Sur demande"] }],
    request: { kind: "quote", cta: ["Demander un devis", "اطلب عرض سعر", "Request a quote"], title: ["Demande de devis", "طلب عرض سعر", "Quote request"], dateLabel: ["Date de l'événement", "تاريخ المناسبة", "Event date"], fields: [phoneField] },
  },
  {
    key: "event-pros", route: "/evenementiel/prestataires", detailBase: "/evenementiel/prestataires", group: "evenementiel",
    title: ["Prestataires d'événement", "مزودو خدمات المناسبات", "Event providers"],
    intro: ["Traiteurs, pâtissiers, photographes, DJ, coiffure et beauté pour vos événements.", "متعهدو حفلات وحلويات ومصورون وDJ وتجميل لمناسباتكم.", "Caterers, pastry chefs, photographers, DJs, hair and beauty for your events."],
    priceLabel: ["Tarif", "التعريفة", "Rate"],
    empty: ["Aucun prestataire publié pour le moment.", "لا يوجد مزودون منشورون حالياً.", "No providers published yet."],
    fields: [{ key: "type", label: ["Métier", "المهنة", "Trade"], type: "select", filter: true, options: ["Traiteur", "Pâtissier", "Photographe", "DJ", "Coiffure et beauté", "Autre"] }],
    request: { kind: "quote", cta: ["Demander un devis", "اطلب عرض سعر", "Request a quote"], title: ["Demande de devis", "طلب عرض سعر", "Quote request"], dateLabel: ["Date de l'événement", "تاريخ المناسبة", "Event date"], fields: [phoneField] },
  },
  {
    key: "photographers", route: "/evenementiel/photographes", detailBase: "/evenementiel/photographes", group: "evenementiel",
    title: ["Photographes", "المصورون", "Photographers"],
    intro: ["Portfolio, tarifs et forfaits, contact WhatsApp et réservation de la date.", "معرض الأعمال والتعريفة والباقات والتواصل عبر واتساب وحجز التاريخ.", "Portfolio, rates and packages, WhatsApp contact and date booking."],
    priceLabel: ["Forfait", "الباقة", "Package"],
    empty: ["Aucun photographe publié pour le moment.", "لا يوجد مصورون منشورون حالياً.", "No photographers published yet."],
    fields: [{ key: "style", label: ["Style", "الأسلوب", "Style"], type: "select", filter: true, options: ["Mariage", "Portrait", "Événement", "Produit"] }],
    request: { kind: "date_booking", cta: ["Réserver la date", "احجز التاريخ", "Book the date"], title: ["Réserver la date", "حجز التاريخ", "Book the date"], dateLabel: ["Date de l'événement", "تاريخ المناسبة", "Event date"], fields: [] },
  },
  {
    key: "outfits", route: "/evenementiel/tenues", detailBase: "/evenementiel/tenues", group: "evenementiel",
    title: ["Location robes et costumes", "كراء الفساتين والبدلات", "Dress and suit rental"],
    intro: ["Robes de soirée et de mariée, costumes homme, tailles et prix. Réservez un essayage.", "فساتين سهرة وعرائس وبدلات رجالية بالمقاسات والأسعار. احجز موعد قياس.", "Evening and bridal dresses, men's suits, sizes and prices. Book a fitting."],
    priceLabel: ["Prix", "السعر", "Price"],
    empty: ["Aucune boutique de tenues publiée pour le moment.", "لا توجد محلات لباس منشورة حالياً.", "No outfit rental shops published yet."],
    fields: [{ key: "type", label: ["Type", "النوع", "Type"], type: "select", filter: true, options: ["Robe de soirée", "Robe de mariée", "Costume homme"] }, { key: "sizes", label: ["Tailles", "المقاسات", "Sizes"] }],
    request: { kind: "fitting", cta: ["Réserver un essayage", "احجز موعد قياس", "Book a fitting"], title: ["Réserver un essayage", "حجز موعد قياس", "Book a fitting"], dateLabel: ["Date d'essayage", "تاريخ القياس", "Fitting date"], fields: [] },
  },
  {
    key: "guesthouses", route: "/hebergement", detailBase: "/hebergement", group: "hebergement",
    title: ["Maisons d'hôtes", "بيوت الضيافة", "Guest houses"],
    intro: ["Photos, chambres et capacité, prix par nuit, équipements et plage à proximité.", "صور وغرف وسعة وسعر الليلة وتجهيزات وقرب الشاطئ.", "Photos, rooms and capacity, price per night, amenities and beach nearby."],
    priceLabel: ["Prix par nuit", "سعر الليلة", "Price per night"],
    empty: ["Aucune maison d'hôtes publiée pour le moment.", "لا توجد بيوت ضيافة منشورة حالياً.", "No guest houses published yet."],
    fields: [{ key: "rooms", label: ["Chambres", "الغرف", "Rooms"], type: "number" }, { key: "capacity", label: ["Capacité", "السعة", "Capacity"], type: "number" }, { key: "amenities", label: ["Équipements", "التجهيزات", "Amenities"] }, { key: "beach", label: ["Plage à proximité", "الشاطئ القريب", "Nearby beach"] }],
    request: { kind: "stay", cta: ["Demander une réservation", "اطلب حجزاً", "Request a booking"], title: ["Demande de réservation", "طلب حجز", "Booking request"], dateLabel: ["Date d'arrivée", "تاريخ الوصول", "Arrival date"], fields: [{ key: "departure", label: ["Date de départ", "تاريخ المغادرة", "Departure date"], type: "date", required: true }, { ...phoneField, required: true }] },
  },
  {
    key: "summer", route: "/hebergement/ete", detailBase: "/hebergement/ete", group: "hebergement",
    title: ["Locations d'été", "كراء الصيف", "Summer rentals"],
    intro: ["Appartements saisonniers avec liens Airbnb et Booking lorsqu'ils existent.", "شقق موسمية مع روابط Airbnb وBooking عند توفرها.", "Seasonal apartments with Airbnb and Booking links when available."],
    priceLabel: ["Prix", "السعر", "Price"],
    empty: ["Aucune location d'été publiée pour le moment.", "لا توجد كراءات صيفية منشورة حالياً.", "No summer rentals published yet."],
    fields: [{ key: "airbnb", label: ["Lien Airbnb", "رابط Airbnb", "Airbnb link"] }, { key: "booking", label: ["Lien Booking", "رابط Booking", "Booking link"] }, { key: "capacity", label: ["Capacité", "السعة", "Capacity"], type: "number" }],
    request: { kind: "stay", cta: ["Demander une réservation", "اطلب حجزاً", "Request a booking"], title: ["Demande de réservation", "طلب حجز", "Booking request"], dateLabel: ["Date d'arrivée", "تاريخ الوصول", "Arrival date"], fields: [{ key: "departure", label: ["Date de départ", "تاريخ المغادرة", "Departure date"], type: "date", required: true }] },
  },
  {
    key: "salons", route: "/beaute/coiffure", detailBase: "/beaute", group: "beaute",
    title: ["Salons de coiffure", "صالونات الحلاقة", "Hair salons"],
    intro: ["Liste des salons, prestations et tarifs, contact WhatsApp et réservation d'un créneau.", "قائمة الصالونات والخدمات والأسعار والتواصل عبر واتساب وحجز موعد.", "Salons, services and prices, WhatsApp contact and slot booking."],
    priceLabel: ["À partir de", "ابتداءً من", "From"],
    empty: ["Aucun salon publié pour le moment.", "لا توجد صالونات منشورة حالياً.", "No salons published yet."],
    fields: [{ key: "services", label: ["Prestations", "الخدمات", "Services"], type: "textarea" }, { key: "hours", label: ["Horaires", "الأوقات", "Opening hours"] }, { key: "website", label: ["Site du salon", "موقع الصالون", "Salon website"] }],
    request: { kind: "beauty_booking", cta: ["Réserver un créneau", "احجز موعداً", "Book a slot"], title: ["Réservation beauté", "حجز تجميل", "Beauty booking"], dateLabel: ["Date et heure souhaitées", "التاريخ والوقت", "Preferred date and time"], fields: [{ key: "service", label: ["Prestation", "الخدمة", "Service"], required: true }, { key: "time", label: ["Heure", "الساعة", "Time"], required: true }] },
  },
  {
    key: "barbers", route: "/beaute/barber", detailBase: "/beaute", group: "beaute",
    title: ["Barber shops", "حلاقة الرجال", "Barber shops"],
    intro: ["Coupe et barbe, tarifs, site du barbier, contact WhatsApp, réservation ou file d'attente.", "قص وحلاقة اللحية والأسعار والتواصل وحجز موعد أو الانتظار.", "Cut and beard, prices, shop site, WhatsApp contact, booking or queue."],
    priceLabel: ["À partir de", "ابتداءً من", "From"],
    empty: ["Aucun barbier publié pour le moment.", "لا يوجد حلاقون منشورون حالياً.", "No barbers published yet."],
    fields: [{ key: "services", label: ["Coupe et barbe", "القص واللحية", "Cut and beard"], type: "textarea" }, { key: "hours", label: ["Horaires", "الأوقات", "Opening hours"] }, { key: "website", label: ["Site du barbier", "موقع الحلاق", "Shop website"] }],
    request: { kind: "beauty_booking", cta: ["Réserver ou rejoindre la file", "احجز أو انضم للطابور", "Book or join the queue"], title: ["Réservation beauté", "حجز تجميل", "Beauty booking"], dateLabel: ["Date souhaitée", "التاريخ", "Preferred date"], fields: [{ key: "service", label: ["Prestation", "الخدمة", "Service"], required: true }, { key: "time", label: ["Heure", "الساعة", "Time"] }] },
  },
  {
    key: "doctors", route: "/sante/medecins", detailBase: "/sante", group: "sante",
    title: ["Médecins", "الأطباء", "Doctors"],
    intro: ["Généralistes, spécialistes, dentistes et laboratoires. Adresse, horaires, appel et itinéraire.", "أطباء عامون واختصاصيون وأطباء أسنان ومخابر: العنوان والأوقات والاتصال والاتجاهات.", "GPs, specialists, dentists and labs. Address, hours, call and directions."],
    empty: ["Aucun professionnel de santé publié pour le moment.", "لا يوجد مهنيو صحة منشورون حالياً.", "No health professionals published yet."],
    fields: [{ key: "specialty", label: ["Spécialité", "الاختصاص", "Specialty"], type: "select", filter: true, options: ["Médecine générale", "Pédiatrie", "Gynécologie", "Cardiologie", "Dentiste", "Laboratoire", "Autre"] }, { key: "hours", label: ["Horaires", "الأوقات", "Hours"] }],
    request: { kind: "appointment", cta: ["Prendre rendez-vous", "حجز موعد", "Book appointment"], title: ["Prendre rendez-vous", "حجز موعد", "Book an appointment"], dateLabel: ["Créneau souhaité", "الموعد المطلوب", "Preferred slot"], fields: [{ key: "time", label: ["Heure", "الساعة", "Time"], required: true }, { key: "reason", label: ["Motif de la visite", "سبب الزيارة", "Reason for visit"], type: "textarea", required: true }] },
  },
  {
    key: "classifieds", route: "/annonces", detailBase: "/annonces", group: "annonces", expiresInDays: 60,
    title: ["Petites annonces", "إعلانات صغيرة", "Classifieds"],
    intro: ["Objets, véhicules et emploi entre particuliers. Chaque annonce peut être signalée.", "أشياء وسيارات وشغل بين الأفراد. يمكن الإبلاغ عن أي إعلان.", "Items, vehicles and jobs between individuals. Every ad can be reported."],
    priceLabel: ["Prix", "السعر", "Price"],
    empty: ["Aucune annonce publiée pour le moment.", "لا توجد إعلانات منشورة حالياً.", "No ads published yet."],
    fields: [{ key: "type", label: ["Rubrique", "الصنف", "Section"], type: "select", filter: true, options: ["Objets", "Véhicules", "Emploi"] }, { key: "condition", label: ["État", "الحالة", "Condition"], type: "select", options: ["Neuf", "Bon état", "À réparer"] }],
    request: { kind: "contact_seller", cta: ["Contacter le vendeur", "تواصل مع البائع", "Contact the seller"], title: ["Contacter le vendeur", "التواصل مع البائع", "Contact the seller"], fields: [] },
  },
  {
    key: "events", route: "/evenements", detailBase: "/evenements", group: "evenements", expiresInDays: 365,
    title: ["Agenda des événements", "أجندة الأحداث", "Events calendar"],
    intro: ["Calendrier du mois, filtre par sport, ateliers et culture. Les événements proposés sont validés par l'administration.", "تقويم الشهر وتصفية حسب الرياضة والورشات والثقافة. الأحداث المقترحة تُراجع من الإدارة.", "Monthly calendar with sport, workshop and culture filters. Proposed events are reviewed by the admin."],
    empty: ["Aucun événement publié pour le moment.", "لا توجد أحداث منشورة حالياً.", "No events published yet."],
    fields: [
      { key: "date", label: ["Date de début", "تاريخ البداية", "Start date"], type: "date", required: true },
      { key: "endDate", label: ["Date de fin (facultatif)", "تاريخ النهاية (اختياري)", "End date (optional)"], type: "date" },
      { key: "time", label: ["Heure de début", "ساعة البداية", "Start time"], type: "time" },
      { key: "endTime", label: ["Heure de fin", "ساعة النهاية", "End time"], type: "time" },
      { key: "entry", label: ["Entrée", "الدخول", "Entry"], type: "select", options: ["Gratuit", "Payant"] },
      { key: "category", label: ["Catégorie", "الصنف", "Category"], type: "select", filter: true, options: ["Sport", "Ateliers", "Culture"], required: true },
      { key: "subtype", label: ["Type", "النوع", "Type"], type: "select", options: ["Marathon, courses", "Tournoi", "Atelier DIY", "Exposition", "Concert, festival", "Spectacle", "Autre"] },
      { key: "place", label: ["Lieu", "المكان", "Place"], required: true },
      { key: "program", label: ["Programme", "البرنامج", "Programme"], type: "textarea" },
      { key: "organizer", label: ["Organisateur", "المنظّم", "Organizer"] },
      { key: "tickets", label: ["Lien des billets (facultatif)", "رابط التذاكر (اختياري)", "Ticket link (optional)"], type: "url" },
    ],
    request: { kind: "event_signup", cta: ["Participer", "شارك", "Take part"], title: ["Inscription", "التسجيل", "Sign up"], fields: [] },
  },
];

export const verticalByKey = (key: string) => VERTICALS.find(v => v.key === key);
export const verticalByRoute = (route: string) => VERTICALS.find(v => v.route === route);

export const EVENT_SUBPAGES = [
  { route: "/evenements/sport", category: "Sport", title: ["Sport", "الرياضة", "Sport"] as T3, items: ["Marathon, courses", "Tournoi"], signup: true },
  { route: "/evenements/ateliers", category: "Ateliers", title: ["Ateliers et bricolage", "ورشات وأعمال يدوية", "Workshops and DIY"] as T3, items: ["Atelier DIY"], signup: true },
  { route: "/evenements/culture", category: "Culture", title: ["Art et culture", "الفن والثقافة", "Art and culture"] as T3, items: ["Exposition", "Concert, festival", "Spectacle"], signup: false },
];

export const HUBS: Record<string, { title: T3; intro: T3; links: { href: string; label: T3 }[] }> = {
  "/evenementiel": {
    title: ["Événementiel", "المناسبات", "Events & weddings"],
    intro: ["Tout pour organiser un mariage ou une fête à Ras Jebel.", "كل ما تحتاجه لتنظيم عرس أو حفل في رأس الجبل.", "Everything to organise a wedding or party in Ras Jebel."],
    links: [
      { href: "/evenementiel/salles", label: ["Salles des fêtes", "قاعات الأفراح", "Event halls"] },
      { href: "/evenementiel/materiel", label: ["Location déco et matériel", "كراء الديكور والتجهيزات", "Decor and equipment"] },
      { href: "/evenementiel/prestataires", label: ["Prestataires d'événement", "مزودو الخدمات", "Event providers"] },
      { href: "/evenementiel/devis", label: ["Demande de devis", "طلب عرض سعر", "Quote request"] },
      { href: "/evenementiel/photographes", label: ["Photographes", "المصورون", "Photographers"] },
      { href: "/evenementiel/tenues", label: ["Robes et costumes", "الفساتين والبدلات", "Dresses and suits"] },
    ],
  },
  "/beaute": {
    title: ["Beauté", "التجميل", "Beauty"],
    intro: ["Salons de coiffure et barbiers de Ras Jebel.", "صالونات حلاقة وحلاقون في رأس الجبل.", "Hair salons and barbers in Ras Jebel."],
    links: [{ href: "/beaute/coiffure", label: ["Salons de coiffure", "صالونات الحلاقة", "Hair salons"] }, { href: "/beaute/barber", label: ["Barber shops", "حلاقة الرجال", "Barber shops"] }],
  },
  "/sante": {
    title: ["Santé", "الصحة", "Health"],
    intro: ["Médecins, rendez-vous, urgences et pharmacies.", "الأطباء والمواعيد والاستعجالي والصيدليات.", "Doctors, appointments, emergencies and pharmacies."],
    links: [{ href: "/sante/medecins", label: ["Médecins", "الأطباء", "Doctors"] }, { href: "/pharmacies", label: ["Urgences et pharmacies", "الاستعجالي والصيدليات", "Emergencies and pharmacies"] }],
  },
  "/transport": {
    title: ["Transport local", "النقل المحلي", "Local transport"],
    intro: ["Taxi, louages en direct, alertes, carte et bus.", "تاكسي ولواج مباشر وتنبيهات وخريطة وحافلات.", "Taxi, live louages, alerts, map and buses."],
    links: [
      { href: "/transport/taxi", label: ["Commander un taxi", "اطلب تاكسي", "Order a taxi"] },
      { href: "/transport/louages", label: ["Louages en direct", "اللواج مباشر", "Live louages"] },
      { href: "/transport/alertes", label: ["Alertes louage", "تنبيهات اللواج", "Louage alerts"] },
      { href: "/transport/carte", label: ["Carte en direct", "الخريطة المباشرة", "Live map"] },
      { href: "/transport/chauffeur", label: ["Espace chauffeur", "فضاء السائق", "Driver space"] },
      { href: "/buses", label: ["Bus SRTB et SNTRI", "حافلات SRTB وSNTRI", "SRTB and SNTRI buses"] },
    ],
  },
};
