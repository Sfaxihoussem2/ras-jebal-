import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";

/** Les photos envoyées sur le site ont une adresse « /manus-storage/… », sans domaine. */
const caller = appRouter.createCaller({ user: { id: 1, role: "user", name: "Essai", email: null }, req: { headers: {}, protocol: "http" }, res: {} } as never);
const validates = async (image: string) => {
  try { await caller.pro.addPhoto({ businessId: 999_999_999, url: image }); return true; }
  catch (e) { return (e as { code?: string }).code !== "BAD_REQUEST"; } // refus d'accès ou base absente : l'adresse, elle, est acceptée
};

describe("adresses d'images", () => {
  it("accepte une photo envoyée sur le site ou un lien https", async () => {
    expect(await validates("/manus-storage/immobilier/0f5c-a1.jpg")).toBe(true);
    expect(await validates("https://exemple.tn/photo.jpg")).toBe(true);
  });
  it("refuse les autres chemins et protocoles", async () => {
    for (const bad of ["/admin", "/manus-storage/../secret", "javascript:alert(1)", "data:image/png;base64,AAAA", "//mal.tn/x.png", "photo.jpg"]) expect(await validates(bad), bad).toBe(false);
  });
});
