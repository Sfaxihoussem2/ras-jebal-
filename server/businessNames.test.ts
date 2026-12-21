import { describe, expect, it } from "vitest";
import { parseNameSheet } from "@shared/businessNames";

const header = ["N°", "Nom actuel", "Français", "Arabe", "Anglais", "Validé", "Catégorie", "Remarque"];
const known = [{ id: 7, original: "7alawiyet Laila" }, { id: 82, original: "Cafė Jasmine Ras Jebal" }];

describe("import Excel des noms", () => {
  it("n'importe que les lignes marquées oui, dans n'importe quel ordre", () => {
    const r = parseNameSheet([header, [82, "Cafė Jasmine Ras Jebal", " Café Jasmine ", "مقهى الياسمين", "Café Jasmine", "OUI"], [7, "7alawiyet Laila", "x", "x", "x", "non"], [null, null]], known);
    expect(r).toEqual({ items: [{ id: 82, fr: "Café Jasmine", ar: "مقهى الياسمين", en: "Café Jasmine" }], errors: [] });
  });

  it("signale les lignes décalées, incomplètes ou en double", () => {
    const ok = [7, "7alawiyet Laila", "a", "b", "c", "oui"];
    const r = parseNameSheet([header, ok, ok, [82, "7alawiyet Laila", "a", "b", "c", "oui"], [82, "Cafė Jasmine Ras Jebal", "a", "", "c", "oui"]], known);
    expect(r.items).toHaveLength(1);
    expect(r.errors.map(e => e.split(" :")[0])).toEqual(["Ligne 3", "Ligne 4", "Ligne 5"]);
  });

  it("refuse un classeur sans les bonnes colonnes", () => {
    expect(parseNameSheet([["Nom", "Arabe"]], known).errors[0]).toMatch(/Colonnes manquantes/);
    expect(parseNameSheet([], known).items).toEqual([]);
  });
});
