import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { fetchPublishedPosts } from "@/lib/posts-db";
import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapXML, type SitemapEntry } from "@/lib/sitemap";
import { notConfigured, xml } from "@/lib/sitemap-extra";
import { SITE_URL } from "@/lib/site";

const ROUTES = {
  stories: "/stories/$slug",
  poetry: "/poetry/$slug",
  journal: "/journal/$slug",
  articles: "/articles/$slug",
} as const;

// Post sitemap: one entry per story, poem, journal entry and article, with its own lastmod.
export const Route = createFileRoute("/sitemap-posts.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!SITE_URL) return notConfigured();
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = [];
        for (const post of await fetchPublishedPosts()) {
          const routeId = ROUTES[post.section];
          if (!isSitemapRouteIncluded(router.routesById[routeId])) continue;
          const location = router.buildLocation({ to: routeId, params: { slug: post.slug }, search: () => ({}), hash: "" });
          const path = sitemapPathForLocation(router, location, routeId);
          if (path) entries.push({ path, lastmod: post.updatedAt ?? post.publishedAt, image: post.image?.src, imageTitle: post.image?.alt });
        }
        return xml(sitemapXML(SITE_URL, entries));
      },
    },
  },
});
