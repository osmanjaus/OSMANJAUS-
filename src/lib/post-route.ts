import { notFound } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { getPost, postPath, type Post } from "@/content/posts";
import { postsQuery } from "./posts-query";
import { SECTIONS, type SectionKey } from "./site";
import { abs, articleMeta, breadcrumbLd, newsArticleLd, originFrom, pageHead } from "./seo";

// Shared loader + head for every /{section}/$slug route, so all posts get identical SEO.

export async function loadPost(queryClient: QueryClient, section: SectionKey, slug: string): Promise<{ post: Post }> {
  const posts = await queryClient.ensureQueryData(postsQuery);
  const post = getPost(posts, section, slug);
  if (!post) throw notFound();
  return { post };
}

export function postHead(matches: ReadonlyArray<{ loaderData?: unknown }>, post: Post | undefined) {
  const o = originFrom(matches);
  if (!post) {
    return { meta: [{ title: "Not found | Osmanjaus" }, { name: "robots", content: "noindex" }] };
  }
  const section = SECTIONS[post.section];
  const img = post.image ? abs(o, post.image.src) : "";
  const imageMeta = /^https?:\/\//.test(img)
    ? [
        { property: "og:image", content: img },
        { property: "og:image:alt", content: post.image?.alt ?? post.title },
        { name: "twitter:image", content: img },
      ]
    : [];
  return pageHead({
    origin: o,
    path: postPath(post),
    title: post.title,
    description: post.description,
    type: "article",
    meta: [...articleMeta(post), ...imageMeta],
    jsonLd: [
      newsArticleLd(o, post),
      breadcrumbLd(o, [
        { name: "Home", path: "/" },
        { name: section.label, path: section.path },
        { name: post.title, path: postPath(post) },
      ]),
    ],
  });
}
