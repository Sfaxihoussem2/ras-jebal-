/** Noms en trois langues sur une vraie base (voir integration.db.test.ts pour TEST_DATABASE_URL). */
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;

run("noms des commerces : base de données", () => {
  let n: typeof import("./businessNames");
  let catalog: typeof import("./db");
  const tag = Date.now().toString(36);
  const original = `Cafė Jasmine ${tag}`;
  const names = { fr: `Café Jasmine ${tag}`, ar: `مقهى الياسمين ${tag}`, en: `Jasmine Coffee ${tag}` };
  let id = 0;

  beforeAll(async () => {
    n = await import("./businessNames"); catalog = await import("./db");
    const s = await import("../drizzle/schema"); const db = (await catalog.getDb())!;
    id = (await db.insert(s.businesses).values({ externalId: `t-${tag}`, slug: `cafe-${tag}`, name: original, category: "Café" }))[0].insertId;
    await db.insert(s.products).values({ externalId: `p-${tag}`, slug: `p-${tag}`, name: "Café", storeName: original, category: "Café" });
  });

  it("ne publie rien avant validation, puis garde les produits reliés", async () => {
    expect((await n.publicNames())[original]).toBeUndefined();
    expect((await n.listNames()).find(r => r.id === id)).toMatchObject({ original, fr: original, ar: "", validated: false });
    await n.saveNames([{ id, ...names }]);
    expect((await n.publicNames())[original]).toEqual(names);
    const detail = await catalog.getBusinessBySlug(`cafe-${tag}`);
    expect(detail?.business.name).toBe(original);
    expect(detail?.products).toHaveLength(1);
  });

  it("retrouve le commerce par ses nouveaux noms", async () => {
    for (const q of [names.ar, names.en]) {
      expect((await catalog.getBusinesses({ q, page: 1, pageSize: 5 })).items.map(b => b.id)).toEqual([id]);
      expect((await catalog.globalSearch(q)).businesses.map(b => b.id)).toEqual([id]);
    }
  });

  it("refuse un commerce inconnu sans rien enregistrer, et revient au nom d'origine", async () => {
    await expect(n.saveNames([{ id, ...names, fr: "Changé" }, { id: 99_999_999, ...names }])).rejects.toThrow(/introuvable/);
    expect((await n.publicNames())[original].fr).toBe(names.fr);
    await n.resetNames(id);
    expect((await n.publicNames())[original]).toBeUndefined();
  });
});
