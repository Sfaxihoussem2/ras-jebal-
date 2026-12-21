/** Lecture du classeur des noms : seules les lignes marquées « oui » dans « Validé » sont importées. */
export type NameItem = { id: number; fr: string; ar: string; en: string };
export type ImportResult = { items: NameItem[]; errors: string[] };

const COLUMNS = { id: "N°", original: "Nom actuel", fr: "Français", ar: "Arabe", en: "Anglais", ok: "Validé" } as const;
const text = (value: unknown) => String(value ?? "").trim();

export function parseNameSheet(rows: unknown[][], known: { id: number; original: string }[]): ImportResult {
  const header = (rows[0] ?? []).map(text);
  const at = Object.fromEntries(Object.entries(COLUMNS).map(([key, label]) => [key, header.indexOf(label)])) as Record<keyof typeof COLUMNS, number>;
  const missing = Object.entries(COLUMNS).filter(([key]) => at[key as keyof typeof COLUMNS] < 0).map(([, label]) => label);
  if (missing.length) return { items: [], errors: [`Colonnes manquantes : ${missing.join(", ")}. Ne renommez pas la première ligne.`] };
  const originals = new Map(known.map(k => [k.id, k.original.trim()]));
  const items: NameItem[] = []; const errors: string[] = []; const seen = new Set<number>();
  rows.slice(1).forEach((row, index) => {
    if (!/^(oui|yes|نعم|ok|x)$/i.test(text(row[at.ok]))) return;
    const line = index + 2;
    const item = { id: Number(row[at.id]), fr: text(row[at.fr]), ar: text(row[at.ar]), en: text(row[at.en]) };
    // Le nom actuel prouve que le numéro désigne bien ce commerce (colonne triée seule, autre base…).
    if (originals.get(item.id) !== text(row[at.original])) errors.push(`Ligne ${line} : le N° ${text(row[at.id])} ne correspond pas à « ${text(row[at.original])} ».`);
    else if (seen.has(item.id)) errors.push(`Ligne ${line} : le N° ${item.id} est en double.`);
    else if (!item.fr || !item.ar || !item.en) errors.push(`Ligne ${line} : il manque un nom (français, arabe ou anglais).`);
    else if ([item.fr, item.ar, item.en].some(v => v.length > 255)) errors.push(`Ligne ${line} : nom trop long (255 caractères maximum).`);
    else { seen.add(item.id); items.push(item); }
  });
  return { items, errors };
}
