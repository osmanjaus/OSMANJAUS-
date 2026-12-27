import type { QueryClient } from "@tanstack/react-query";
import { postsBySection, type Post } from "@/content/posts";
import { postsQuery } from "./posts-query";
import { SECTIONS, type SectionKey } from "./site";
import { breadcrumbLd, collectionLd, originFrom, pageHead, SECTION_OG_IMAGES } from "./seo";

export type SectionSearch = { category?: string };

export function validateSectionSearch(search: Record<string, unknown>): SectionSearch {
  const raw = search["category"];
  const c = typeof raw === "string" ? raw.slice(0, 40) : undefined;
  return c ? { category: c } : {};
}

export type HeadItem = Pick<Post, "section" | "slug" | "title">;
const toHeadItem = (p: Post): HeadItem => ({ section: p.section, slug: p.slug, title: p.title });

/** Primes the posts cache and returns the small list the page's JSON-LD needs. */
export async function loadSection(queryClient: QueryClient, key: SectionKey): Promise<{ items: HeadItem[] }> {
  const posts = await queryClient.ensureQueryData(postsQuery);
  return { items: postsBySection(posts, key).map(toHeadItem) };
}

export async function loadAll(queryClient: QueryClient): Promise<{ items: HeadItem[] }> {
  const posts = await queryClient.ensureQueryData(postsQuery);
  return { items: posts.map(toHeadItem) };
}

export function sectionHead(
  key: SectionKey,
  matches: ReadonlyArray<{ loaderData?: unknown }>,
  items: HeadItem[] | undefined,
  title: string,
  description: string,
) {
  const o = originFrom(matches);
  const s = SECTIONS[key];
  return pageHead({
    origin: o,
    path: s.path,
    title,
    description,
    image: SECTION_OG_IMAGES[key],
    imageAlt: `${s.label} — Osmanjaus`,
    jsonLd: [
      collectionLd(o, s.path, title, description, items ?? []),
      breadcrumbLd(o, [{ name: "Home", path: "/" }, { name: s.label, path: s.path }]),
    ],
  });
}
