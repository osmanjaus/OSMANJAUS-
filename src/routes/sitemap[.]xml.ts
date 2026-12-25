import { createFileRoute } from "@tanstack/react-router";
import { fetchPublishedPosts } from "@/lib/posts-db";
import { notConfigured, sitemapIndexXML, xml } from "@/lib/sitemap-extra";
import { SITE_URL } from "@/lib/site";

// Sitemap index → main pages, every post, and the Google News sitemap.
export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!SITE_URL) return notConfigured();
        const newest = (await fetchPublishedPosts()).reduce<string>((m, p) => ((p.updatedAt ?? p.publishedAt) > m ? (p.updatedAt ?? p.publishedAt) : m), "");
        return xml(
          sitemapIndexXML(SITE_URL, [
            { path: "/sitemap-main.xml" },
            newest ? { path: "/sitemap-posts.xml", lastmod: newest } : { path: "/sitemap-posts.xml" },
            newest ? { path: "/news-sitemap.xml", lastmod: newest } : { path: "/news-sitemap.xml" },
          ]),
        );
      },
    },
  },
});
