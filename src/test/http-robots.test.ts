import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { withNoindexHeaderOn404 } from "@/lib/http-robots";

describe("crawler directives", () => {
  it("adds noindex to a 404 response without changing its status or body", async () => {
    const response = new Response("Not found", {
      status: 404,
      headers: { "content-type": "text/plain" },
    });

    const result = withNoindexHeaderOn404(response);

    expect(result.status).toBe(404);
    expect(result.headers.get("X-Robots-Tag")).toBe("noindex, follow");
    expect(result.headers.get("content-type")).toBe("text/plain");
    expect(await result.text()).toBe("Not found");
  });

  it("leaves successful responses unchanged", () => {
    const response = new Response("OK", { status: 200 });
    expect(withNoindexHeaderOn404(response)).toBe(response);
  });

  it("announces the canonical production sitemap to crawlers", () => {
    const robots = readFileSync("public/robots.txt", "utf8");
    expect(robots).toContain("Sitemap: https://osmanjaus.vercel.app/sitemap.xml");
    expect(robots).toContain("User-agent: *\nAllow: /");
  });
});
