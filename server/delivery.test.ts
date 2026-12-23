import { describe, expect, it } from "vitest";
import { CHATEAU_VERT, HAPPY_FOOD } from "../scripts/delivery-menus";
import { DELIVERY_CENTER, DELIVERY_RULES, deliveryFee, inZone, isOpenAt, resolveChoices, type OptionGroup, type WeekHours } from "../shared/delivery";

const groups: OptionGroup[] = [
  { id: "size", name: "Taille", min: 1, max: 1, sections: ["Pizzas"], choices: [{ id: "m", name: "Moyenne", price: 0 }, { id: "l", name: "Grande", price: 4 }] },
  { id: "extra", name: "Suppléments", min: 0, max: 2, sections: [], choices: [{ id: "a", name: "Fromage", price: 1.5 }, { id: "b", name: "Œuf", price: 1 }, { id: "c", name: "Thon", price: 2 }] },
];
describe("livraison : règles", () => {
  it("fait payer la distance et chaque arrêt en plus", () => {
    expect(deliveryFee(DELIVERY_CENTER, [null])).toBe(DELIVERY_RULES.baseFee);
    expect(deliveryFee(DELIVERY_CENTER, [null, null])).toBe(DELIVERY_RULES.baseFee + DELIVERY_RULES.perExtraStore);
    expect(deliveryFee({ lat: DELIVERY_CENTER.lat + 0.02, lng: DELIVERY_CENTER.lng }, [null])).toBe(DELIVERY_RULES.baseFee + 2 * DELIVERY_RULES.perKm); // ≈ 2,2 km
  });
  it("limite la zone", () => { expect(inZone(DELIVERY_CENTER)).toBe(true); expect(inZone({ lat: 36.8, lng: 10.18 })).toBe(false); });
  it("ouvre aux bonnes heures, y compris après minuit", () => {
    const h: WeekHours = [["11:00", "22:00"], null, ["18:00", "02:00"], null, null, null, ["20:00", "01:00"]];
    expect([isOpenAt(h, 0, "11:00"), isOpenAt(h, 0, "22:00"), isOpenAt(h, 1, "12:00"), isOpenAt(h, 2, "23:30"), isOpenAt(h, 3, "01:59"), isOpenAt(h, 3, "02:00"), isOpenAt(h, 0, "00:30")]).toEqual([true, false, false, true, true, false, true]);
  });
  it("vérifie les choix : obligatoire, maximum, rubrique, inconnu", () => {
    expect(resolveChoices(groups, "Pizzas", ["size:l", "extra:a"]).map(c => c.price)).toEqual([4, 1.5]);
    expect(() => resolveChoices(groups, "Pizzas", [])).toThrow("Taille"); expect(() => resolveChoices(groups, "Jus", ["extra:a", "extra:b", "extra:c"])).toThrow("2 choix");
    expect(() => resolveChoices(groups, "Jus", ["size:l"])).toThrow("plus proposé"); expect(resolveChoices(groups, "Jus", [])).toEqual([]);
  });
  it("donne une photo différente à chaque article", () => {
    const used = [HAPPY_FOOD, CHATEAU_VERT].flatMap(m => Object.values(m).flat().map(r => r[2]));
    expect(new Set(used).size).toBe(used.length); expect(used.length).toBe(84);
  });
});
