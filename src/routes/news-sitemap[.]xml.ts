import { createFileRoute } from "@tanstack/react-router";
import { postPath, recentPosts } from "@/content/posts";
import { fetchPublishedPosts } from "@/lib/posts-db";
import { newsSitemapXML, notConfigured, xml } from "@/lib/sitemap-extra";
import { SITE_URL } from "@/lib/site";

// Google News sitemap: only pieces published in the last 48 hours (Google's rule), max 1000.
export const Route = createFileRoute("/news-sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!SITE_URL) return notConfigured();
        const items = recentPosts(await fetchPublishedPosts(), new Date(), 48)
          .slice(0, 1000)
          .map((p) => ({ path: postPath(p), title: p.title, publishedAt: p.publishedAt }));
        return xml(newsSitemapXML(SITE_URL, items));
      },
    },
  },
});
