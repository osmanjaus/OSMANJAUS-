import { SECTIONS, type SectionKey } from "@/lib/site";
import { parseBody, resolveImageSrc } from "./body";
import type { Block, Post, PostImage } from "./types";

export type { Block, Post, PostImage };

// Pure helpers over the list of published posts. The list itself is loaded from the
// database (see src/lib/posts-query.ts), so every helper takes it as an argument.

const byNewest = (a: Post, b: Post) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt);

export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[];
export const isSectionKey = (v: string): v is SectionKey => (SECTION_KEYS as string[]).includes(v);

/** Database row shape used by both the public site and the writer dashboard. */
export type PostRow = {
  slug: string;
  section: string;
  category: string;
  title: string;
  dek: string;
  description: string;
  body: string;
  keywords: string[];
  image_url: string | null;
  image_alt: string;
  image_caption: string;
  featured: boolean;
  published_at: string;
  updated_at: string;
};

export const POST_COLUMNS =
  "slug, section, category, title, dek, description, body, keywords, image_url, image_alt, image_caption, featured, published_at, updated_at";

export function rowToPost(row: PostRow): Post | null {
  if (!isSectionKey(row.section)) return null;
  const src = resolveImageSrc(row.image_url);
  const image: PostImage | undefined = src
    ? { src, alt: row.image_alt || row.title, ...(row.image_caption ? { caption: row.image_caption } : {}) }
    : undefined;
  const published = new Date(row.published_at).toISOString();
  const updated = new Date(row.updated_at).toISOString();
  return {
    slug: row.slug,
    section: row.section,
    category: row.category,
    title: row.title,
    dek: row.dek,
    description: row.description || row.dek,
    publishedAt: published,
    // Edits within 10 minutes of publishing don't count as an update.
    updatedAt: Date.parse(updated) - Date.parse(published) > 10 * 60_000 ? updated : published,
    keywords: row.keywords ?? [],
    body: parseBody(row.body),
    image,
    featured: row.featured,
  };
}

export const sortPosts = (posts: Post[]) => [...posts].sort(byNewest);

export function postsBySection(posts: Post[], section: SectionKey, category?: string): Post[] {
  return posts.filter((p) => p.section === section && (!category || p.category === category));
}

export function getPost(posts: Post[], section: SectionKey, slug: string): Post | undefined {
  return posts.find((p) => p.section === section && p.slug === slug);
}

export function postPath(post: Pick<Post, "section" | "slug">): string {
  return `/${post.section}/${post.slug}`;
}

export function categoryLabel(post: Pick<Post, "section" | "category">): string {
  return SECTIONS[post.section].categories.find((c) => c.slug === post.category)?.label ?? SECTIONS[post.section].label;
}

function blockText(b: Block): string {
  if (b.type === "list") return b.items.join(" ");
  if (b.type === "image") return b.caption ?? "";
  return b.text;
}

export function wordCount(post: Post): number {
  return post.body.map(blockText).join(" ").split(/\s+/).filter(Boolean).length;
}

export function readingMinutes(post: Post): number {
  return Math.max(1, Math.round(wordCount(post) / 200));
}

export function relatedPosts(posts: Post[], post: Post, limit = 3): Post[] {
  const isSelf = (p: Post) => p.slug === post.slug && p.section === post.section;
  const same = posts.filter((p) => !isSelf(p) && p.section === post.section);
  const sameCat = same.filter((p) => p.category === post.category);
  const rest = same.filter((p) => p.category !== post.category);
  const others = posts.filter((p) => p.section !== post.section);
  return [...sameCat, ...rest, ...others].slice(0, limit);
}

export function searchPosts(posts: Post[], query: string, limit = 20): Post[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return posts
    .map((p) => {
      const hay = `${p.title} ${p.dek} ${p.description} ${p.keywords.join(" ")} ${SECTIONS[p.section].label} ${categoryLabel(p)}`.toLowerCase();
      const score = terms.reduce((s, t) => s + (p.title.toLowerCase().includes(t) ? 3 : 0) + (hay.includes(t) ? 1 : 0), 0);
      return { p, score, all: terms.every((t) => hay.includes(t)) };
    })
    .filter((r) => r.all)
    .sort((a, b) => b.score - a.score || byNewest(a.p, b.p))
    .slice(0, limit)
    .map((r) => r.p);
}

/** Posts published within the last `hours` — Google News sitemaps only list these. */
export function recentPosts(posts: Post[], now: Date, hours = 48): Post[] {
  const cutoff = now.getTime() - hours * 3600_000;
  return posts.filter((p) => {
    const t = Date.parse(p.publishedAt);
    return t >= cutoff && t <= now.getTime();
  });
}

/**
 * Homepage rows: the newest four pieces marked "Show on homepage" in a section,
 * topped up with the newest others so the row is never empty.
 */
export function homeRow(posts: Post[], section: SectionKey, size = 4): Post[] {
  const inSection = sortPosts(postsBySection(posts, section));
  const featured = inSection.filter((p) => p.featured);
  const rest = inSection.filter((p) => !p.featured);
  return [...featured, ...rest].slice(0, size);
}

export function formatDate(iso: string, style: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  }).format(new Date(iso));
}
