import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("prayer PWA assets", () => {
  it("links the manifest and has service-worker assets", () => {
    const html = readFileSync("client/index.html", "utf8");
    const manifest = readFileSync("public/manifest.webmanifest", "utf8");
    const sw = readFileSync("public/sw.js", "utf8");

    expect(html).toContain('rel="manifest"');
    expect(manifest).toContain('"name": "RAS JEBEL DIGITAL"');
    expect(sw).toContain("addEventListener(\"push\"");
    expect(sw).toContain("notificationclick");
  });
});
