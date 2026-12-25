import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";
import { notConfigured, xml } from "@/lib/sitemap-extra";
import { SITE_URL } from "@/lib/site";

// Main sitemap: every static page whose route opts in with staticData.sitemap = true.
export const Route = createFileRoute("/sitemap-main.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!SITE_URL) return notConfigured();
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        if (entries.length === 0) {
          return new Response("No pages are included in this sitemap.", { status: 404, headers: { "Cache-Control": "no-store" } });
        }
        return xml(sitemapXML(SITE_URL, entries));
      },
    },
  },
});
