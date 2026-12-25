import { describe, expect, it } from "vitest";
import { homeRow, recentPosts, type Post } from "@/content/posts";
import { parseBody, resolveImageSrc } from "@/content/body";
import { newsArticleLd, organizationLd } from "@/lib/seo";
import { newsSitemapXML } from "@/lib/sitemap-extra";

const ORIGIN = "https://example.com";

const post = (slug: string, section: Post["section"], publishedAt: string, extra: Partial<Post> = {}): Post => ({
  slug, section, category: "love", title: slug, dek: "", description: "", publishedAt, keywords: [], body: [], ...extra,
});

const POSTS: Post[] = [
  post("new", "stories", "2026-11-12T08:00:00Z", { featured: true }),
  post("old", "stories", "2026-11-01T08:00:00Z"),
  post("cover", "articles", "2026-11-11T08:00:00Z", { image: { src: "/__l5e/assets-v1/x/cover.jpg", alt: "Cover" } }),
];

describe("Osmanjaus publication rules", () => {
  it("credits every article to Osmanjaus with osmanjaus@gmail.com", () => {
    for (const p of POSTS) {
      const ld = newsArticleLd(ORIGIN, p);
      expect(ld["@type"]).toBe("NewsArticle");
      expect(ld.author[0]?.name).toBe("Osmanjaus");
      expect(ld.author[0]?.email).toBe("osmanjaus@gmail.com");
    }
  });

  it("describes the publisher as a NewsMediaOrganization founded by Usman Jabbar", () => {
    const org = organizationLd(ORIGIN);
    expect(org["@type"]).toBe("NewsMediaOrganization");
    expect(org.founder.name).toBe("Usman Jabbar");
  });

  it("Google News sitemap only lists pieces from the last 48 hours", () => {
    const recent = recentPosts(POSTS, new Date("2026-11-12T09:30:00Z"), 48);
    expect(recent.map((p) => p.slug).sort()).toEqual(["cover", "new"]);
    const xml = newsSitemapXML(ORIGIN, recent.map((p) => ({ path: `/${p.section}/${p.slug}`, title: p.title, publishedAt: p.publishedAt })));
    expect(xml).toContain("<news:name>Osmanjaus</news:name>");
    expect(xml).not.toContain("/stories/old");
  });

  it("homepage rows show pieces marked for the homepage first", () => {
    expect(homeRow(POSTS, "stories").map((p) => p.slug)).toEqual(["new", "old"]);
  });

  it("adds the featured image to the NewsArticle schema as an absolute URL", () => {
    const ld = newsArticleLd(ORIGIN, POSTS[2]!) as { image?: { url: string }[] };
    expect(ld.image?.[0]?.url).toBe("https://example.com/__l5e/assets-v1/x/cover.jpg");
  });

  it("only accepts safe image links", () => {
    expect(resolveImageSrc("javascript:alert(1)")).toBeNull();
    expect(resolveImageSrc("https://images.example.com/a.jpg")).toBe("https://images.example.com/a.jpg");
    expect(parseBody('![A rose](https://x.com/r.jpg "Caption")')).toEqual([{ type: "image", src: "https://x.com/r.jpg", alt: "A rose", caption: "Caption" }]);
  });
});
