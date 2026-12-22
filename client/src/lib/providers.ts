/** Annuaire des artisans et prestataires de Ras Jebel (numéros directs). */
type Locale = "ar" | "fr" | "en";

export type TradeGroup =
  | "all"
  | "electricity"
  | "plumbing"
  | "construction"
  | "paint"
  | "hvac"
  | "tech"
  | "other";

type Provider = {
  name: Record<Locale, string>;
  category: Record<Locale, string>;
  group: Exclude<TradeGroup, "all">;
  phones: string[];
};

export const providers: Provider[] = [
  { name: { ar: "رضوان بوهديدة", fr: "Radhwen Bouhdida", en: "Radhwen Bouhdida" }, category: { ar: "طباخ مناسبات", fr: "Traiteur", en: "Caterer" }, group: "other", phones: ["99 703 703"] },
  { name: { ar: "سعاد مقدّم", fr: "Souad Mkaddem", en: "Souad Mkaddem" }, category: { ar: "خياطة", fr: "Couture", en: "Tailoring" }, group: "other", phones: ["94 787 547"] },
  { name: { ar: "عايد الساحلي", fr: "Ayed Sahli", en: "Ayed Sahli" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["98 141 566"] },
  { name: { ar: "موسى بن عيسى", fr: "Moussa Ben Aissa", en: "Moussa Ben Aissa" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["92 442 536"] },
  { name: { ar: "محمد بن حامد", fr: "Mohamed Ben Hamed", en: "Mohamed Ben Hamed" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["98 136 974"] },
  { name: { ar: "أحمد لونيسي", fr: "Ahmed Lounissi", en: "Ahmed Lounissi" }, category: { ar: "تدفئة مركزية", fr: "Chauffage central", en: "Central heating" }, group: "hvac", phones: ["41 104 004", "22 732 124"] },
  { name: { ar: "حمدي بن طيبة", fr: "Hamdi Ben Tiba", en: "Hamdi Ben Tiba" }, category: { ar: "نقل وتوصيل", fr: "Livraison", en: "Delivery" }, group: "other", phones: ["22 970 229"] },
  { name: { ar: "محمد العربي الجزيري", fr: "Mohamed ElArbi Eljaziri", en: "Mohamed ElArbi Eljaziri" }, category: { ar: "دهان", fr: "Peinture", en: "Painting" }, group: "paint", phones: ["52 090 410"] },
  { name: { ar: "محمد أمين ملك", fr: "Mohamed Amine Mallekh", en: "Mohamed Amine Mallekh" }, category: { ar: "إصلاح الحواسيب والكاميرات", fr: "Réparation PC et caméras", en: "PC and camera repair" }, group: "tech", phones: ["52 640 340"] },
  { name: { ar: "إلكترو نورا", fr: "Electro Noura", en: "Electro Noura" }, category: { ar: "إصلاح الأجهزة والبرابول", fr: "Réparation appareils et paraboles", en: "Appliance and satellite repair" }, group: "tech", phones: ["54 850 338"] },
  { name: { ar: "صبري العلج", fr: "Sabri Elj", en: "Sabri Elj" }, category: { ar: "ميكانيك دراجات نارية", fr: "Mécanique moto", en: "Motorcycle mechanic" }, group: "tech", phones: ["27 772 424"] },
  { name: { ar: "وسام النفزي", fr: "Wissam Nefzi", en: "Wissam Nefzi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["47 139 210", "27 467 258"] },
  { name: { ar: "دخل أوتو إكسبرت", fr: "Dhkil Auto Expert", en: "Dhkil Auto Expert" }, category: { ar: "إصلاح ودهان السيارات", fr: "Réparation et peinture auto", en: "Auto body repair and paint" }, group: "tech", phones: ["97 450 460"] },
  { name: { ar: "عادل هلال", fr: "Adel Helal", en: "Adel Helal" }, category: { ar: "غسالات وتسخين", fr: "Chauffe-eaux et machines à laver", en: "Water heaters and washing machines" }, group: "hvac", phones: ["53 102 230"] },
  { name: { ar: "أوليمة بلكحل", fr: "Olima Belakhel", en: "Olima Belakhel" }, category: { ar: "تركيب وإصلاح المكيفات", fr: "Installation et réparation climatiseurs", en: "Air-conditioning installation and repair" }, group: "hvac", phones: ["28 442 445"] },
  { name: { ar: "شعيب الصعافي", fr: "Chouayeb Saafi", en: "Chouayeb Saafi" }, category: { ar: "دهان", fr: "Peinture", en: "Painting" }, group: "paint", phones: ["22 778 702"] },
  { name: { ar: "حميدة العلج", fr: "Hmida Elj", en: "Hmida Elj" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["97 544 828", "28 544 828"] },
  { name: { ar: "فتحي الصفصي", fr: "Fathi Sfaxi", en: "Fathi Sfaxi" }, category: { ar: "الجبس والديكور", fr: "Plâtre et décoration", en: "Plaster and decoration" }, group: "paint", phones: ["21 525 617"] },
  { name: { ar: "أيمن الرياحي", fr: "Aymen Riahi", en: "Aymen Riahi" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["21 027 652"] },
  { name: { ar: "خالد حامد", fr: "Khaled Hamed", en: "Khaled Hamed" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["95 744 202"] },
  { name: { ar: "رمزي موسى", fr: "Ramzi Moussa", en: "Ramzi Moussa" }, category: { ar: "كهرباء وسباكة", fr: "Électricité et plomberie", en: "Electrical and plumbing" }, group: "electricity", phones: ["98 664 964"] },
  { name: { ar: "وسام بويناز", fr: "Wissam Bouinez", en: "Wissam Bouinez" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["52 776 734"] },
  { name: { ar: "محمد العج", fr: "Mohamed El Aj", en: "Mohamed El Aj" }, category: { ar: "إصلاح الأجهزة", fr: "Réparation appareils", en: "Appliance repair" }, group: "tech", phones: ["97 652 260"] },
  { name: { ar: "حشمي مزاغ", fr: "Hchmi Mzagh", en: "Hchmi Mzagh" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["92 871 208"] },
  { name: { ar: "أحمد كواش", fr: "Ahmed Kawash", en: "Ahmed Kawash" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["51 784 554", "53 802 845"] },
  { name: { ar: "بلال نخيل", fr: "Bilel Nkhil", en: "Bilel Nkhil" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["94 443 649"] },
  { name: { ar: "أمين بن جديد", fr: "Amine Ben Jdid", en: "Amine Ben Jdid" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["52 847 430"] },
  { name: { ar: "زياد المبارك", fr: "Zied Mabrouk", en: "Zied Mabrouk" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["20 884 416"] },
  { name: { ar: "محمد أمين بوبكر", fr: "Mohamed Amine Boukhris", en: "Mohamed Amine Boukhris" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["26 802 269"] },
  { name: { ar: "أسامة جويني", fr: "Osama Jouini", en: "Osama Jouini" }, category: { ar: "كهرباء البناء", fr: "Électricité bâtiment", en: "Building electrician" }, group: "electricity", phones: ["51 732 478"] },
  { name: { ar: "عبد المنعم الغربي", fr: "Abdelmonem Gharbi", en: "Abdelmonem Gharbi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["22 232 602"] },
  { name: { ar: "جلال مزاغ", fr: "Jalel Mzagh", en: "Jalel Mzagh" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["40 696 253"] },
  { name: { ar: "أيمن التليلي", fr: "Aymen Tlili", en: "Aymen Tlili" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["95 802 931"] },
  { name: { ar: "أيمن العياري", fr: "Aymen El Ayari", en: "Aymen El Ayari" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["54 620 912"] },
  { name: { ar: "صادق بالحول", fr: "Sadeq Belhouel", en: "Sadeq Belhouel" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["26 040 037"] },
  { name: { ar: "مهدي الجندوبي", fr: "Mahdi Jendoubi", en: "Mahdi Jendoubi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["99 414 797"] },
  { name: { ar: "غسان الخلفي", fr: "Ghassen Khalfi", en: "Ghassen Khalfi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["98 141 399"] },
  { name: { ar: "محمد معاوية", fr: "Mohamed Maouia", en: "Mohamed Maouia" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["22 555 466", "47 093 120"] },
  { name: { ar: "سهيل القنطاسي", fr: "Sofien Gantassi", en: "Sofien Gantassi" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["21 567 676"] },
  { name: { ar: "رضا الوسلاتي", fr: "Redha Oueslati", en: "Redha Oueslati" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["53 096 936"] },
  { name: { ar: "أحمد دريس", fr: "Ahmed Driss", en: "Ahmed Driss" }, category: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" }, group: "plumbing", phones: ["96 037 049"] },
  { name: { ar: "أحمد عجاج", fr: "Ahmed Ajaj", en: "Ahmed Ajaj" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["97 975 550"] },
  { name: { ar: "حمدي عبد الله", fr: "Hamdi Abdallah", en: "Hamdi Abdallah" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["50 658 764"] },
  { name: { ar: "بسّام الزواري", fr: "Bassem Zouari", en: "Bassem Zouari" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["97 765 587", "50 049 404"] },
  { name: { ar: "زهير الجباري", fr: "Zouheir Jbari", en: "Zouheir Jbari" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["50 750 492"] },
  { name: { ar: "كريم الفردي", fr: "Karim El Ferdi", en: "Karim El Ferdi" }, category: { ar: "بناء", fr: "Construction", en: "Construction" }, group: "construction", phones: ["94 468 679"] },
];

export const tradeFilters: Array<{ id: TradeGroup; label: Record<Locale, string> }> = [
  { id: "all", label: { ar: "الكل", fr: "Tous", en: "All" } },
  { id: "electricity", label: { ar: "كهرباء", fr: "Électricité", en: "Electrical" } },
  { id: "plumbing", label: { ar: "سباكة", fr: "Plomberie", en: "Plumbing" } },
  { id: "construction", label: { ar: "بناء", fr: "Construction", en: "Construction" } },
  { id: "paint", label: { ar: "دهان وديكور", fr: "Peinture & Décor", en: "Paint & Decor" } },
  { id: "hvac", label: { ar: "تكييف وتدفئة", fr: "Clim & Chauffage", en: "HVAC & Heating" } },
  { id: "tech", label: { ar: "إصلاح وتقنية", fr: "Réparation & Tech", en: "Repair & Tech" } },
  { id: "other", label: { ar: "خدمات أخرى", fr: "Autres services", en: "Other services" } },
];
