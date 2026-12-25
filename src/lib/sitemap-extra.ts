import { SITE } from "./site";

// Sitemap index and Google News sitemap builders. The base urlset builder lives in ./sitemap.

const esc = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

export function sitemapIndexXML(baseURL: string, files: { path: string; lastmod?: string }[]): string {
  const items = files
    .map((f) => `<sitemap><loc>${esc(new URL(f.path, baseURL).href)}</loc>${f.lastmod ? `<lastmod>${esc(f.lastmod)}</lastmod>` : ""}</sitemap>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items}</sitemapindex>`;
}

export function newsSitemapXML(baseURL: string, items: { path: string; title: string; publishedAt: string }[]): string {
  const urls = items
    .map(
      (it) =>
        `<url><loc>${esc(new URL(it.path, baseURL).href)}</loc><news:news><news:publication><news:name>${esc(SITE.name)}</news:name><news:language>${SITE.language}</news:language></news:publication><news:publication_date>${esc(it.publishedAt)}</news:publication_date><news:title>${esc(it.title)}</news:title></news:news></url>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls}</urlset>`;
}

export function rssXML(baseURL: string, items: { path: string; title: string; description: string; publishedAt: string; category: string }[]): string {
  const home = new URL("/", baseURL).href;
  const entries = items
    .map((it) => {
      const link = esc(new URL(it.path, baseURL).href);
      return `<item><title>${esc(it.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><description>${esc(it.description)}</description><category>${esc(it.category)}</category><dc:creator>${esc(SITE.author)}</dc:creator><pubDate>${new Date(it.publishedAt).toUTCString()}</pubDate></item>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>${esc(SITE.name)}</title><link>${esc(home)}</link><description>${esc(SITE.description)}</description><language>${SITE.language}</language><atom:link href="${esc(new URL("/rss.xml", baseURL).href)}" rel="self" type="application/rss+xml"/>${entries}</channel></rss>`;
}

export const notConfigured = () =>
  new Response("Sitemap domain not configured", { status: 503, headers: { "Cache-Control": "no-store" } });

export const xml = (body: string, type = "application/xml") =>
  new Response(body, { headers: { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "public, max-age=900" } });
