import { createFileRoute } from "@tanstack/react-router";
import { categoryLabel, postPath } from "@/content/posts";
import { fetchPublishedPosts } from "@/lib/posts-db";
import { notConfigured, rssXML, xml } from "@/lib/sitemap-extra";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/rss.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!SITE_URL) return notConfigured();
        const items = (await fetchPublishedPosts()).slice(0, 50).map((p) => ({
          path: postPath(p),
          title: p.title,
          description: p.description,
          publishedAt: p.publishedAt,
          category: categoryLabel(p),
        }));
        return xml(rssXML(SITE_URL, items), "application/rss+xml");
      },
    },
  },
});
