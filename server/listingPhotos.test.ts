import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { displayablePhotos } from "./listingPhotos";

it("sert la copie locale, et écarte les adresses que le navigateur refuse", () => {
  const [copy] = displayablePhotos(["http://www.tunisie-annonce.com/upload2/202609/tunisie-annonce.com/photos/38863_20260922_174848.jpg"]);
  expect(copy).toMatch(/^\/immobilier-photos\//);
  expect(existsSync(`client/public${copy}`)).toBe(true);
  expect(displayablePhotos(["http://exemple.tn/a.jpg", "https://www.facebook.com/photo/?fbid=1", "https://exemple.tn/b.jpg", "https://exemple.tn/b.jpg", "/manus-storage/c.jpg"])).toEqual(["https://exemple.tn/b.jpg", "/manus-storage/c.jpg"]);
});
