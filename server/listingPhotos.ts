/**
 * Photos des annonces importées. Certains sites sources n'acceptent que « http:// » ou refusent l'affichage
 * depuis un autre site : on sert alors la copie déjà présente dans data/immobilier-package.
 */
const COPIES: Record<string, string> = {
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-0.webp": "/immobilier-photos/EDF-2737/01.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-1.webp": "/immobilier-photos/EDF-2737/02.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-2.webp": "/immobilier-photos/EDF-2737/03.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-3.webp": "/immobilier-photos/EDF-2737/04.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-4.webp": "/immobilier-photos/EDF-2737/05.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-5.webp": "/immobilier-photos/EDF-2737/06.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-6.webp": "/immobilier-photos/EDF-2737/07.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-8.webp": "/immobilier-photos/EDF-2737/09.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-9.webp": "/immobilier-photos/EDF-2737/10.webp",
  "https://www.tartivo.com/uploads/tartivo/6ae20b7893934e16d5a9391d-10.webp": "/immobilier-photos/EDF-2737/11.webp",
  "http://www.tunisie-annonce.com/upload2/202609/tunisie-annonce.com/photos/38863_20260922_174848.jpg": "/immobilier-photos/TA-3475077/01.jpg",
  "http://www.tunisie-annonce.com/upload2/202609/tunisie-annonce.com/photos/38863_20260922_174900.jpg": "/immobilier-photos/TA-3475077/02.jpg",
  "http://www.tunisie-annonce.com/upload2/202609/tunisie-annonce.com/photos/38863_20260922_174926.jpg": "/immobilier-photos/TA-3475077/03.jpg",
  "http://www.tunisie-annonce.com/upload2/202609/tunisie-annonce.com/photos/38863_20260922_174944.jpg": "/immobilier-photos/TA-3475077/04.jpg",
  "http://www.tunisie-annonce.com/upload2/202609/tunisie-annonce.com/photos/38863_20260922_175011.jpg": "/immobilier-photos/TA-3475077/05.jpg",
  "http://www.tunisie-annonce.com/upload2/202609/tunisie-annonce.com/photos/433857_20260910_121422.jpg": "/immobilier-photos/TA-3473724/02.jpg",
  "http://www.tunisie-annonce.com/upload2/202608/tunisie-annonce.com/photos/682434_20260828_151131.jpg": "/immobilier-photos/TA-3472426/01.jpg",
  "http://www.tunisie-annonce.com/upload2/202608/tunisie-annonce.com/photos/682434_20260828_151148.jpg": "/immobilier-photos/TA-3472426/02.jpg",
  "http://www.tunisie-annonce.com/upload2/202608/tunisie-annonce.com/photos/682434_20260828_151202.jpg": "/immobilier-photos/TA-3472426/03.jpg",
  "http://www.tunisie-annonce.com/upload2/202608/tunisie-annonce.com/photos/682434_20260828_151218.jpg": "/immobilier-photos/TA-3472426/04.jpg",
  "http://www.tunisie-annonce.com/upload2/202608/tunisie-annonce.com/photos/682434_20260828_151231.jpg": "/immobilier-photos/TA-3472426/05.jpg",
  "http://www.tunisie-annonce.com/upload2/202608/tunisie-annonce.com/photos/791574_20260827_144200.jpg": "/immobilier-photos/TA-3472346/02.jpg"
};

/** Pages Facebook (pas des images) et site qui ne répond plus qu'aux siens. */
const REFUSED = /^https:\/\/([^/]*facebook\.com\/photo|(www\.)?tartivo\.com\/)/i;

/** Adresses affichables : copie locale si elle existe ; ni « http:// » (bloqué par le navigateur), ni page Facebook. */
export function displayablePhotos(urls: string[]): string[] {
  const found = urls.map(url => COPIES[url] ?? url).filter(url => url.startsWith("/") || (/^https:\/\//i.test(url) && !REFUSED.test(url)));
  return Array.from(new Set(found));
}
