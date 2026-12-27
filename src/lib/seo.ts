import { SECTIONS, SITE, SITE_URL } from "./site";
import { categoryLabel, postPath, readingMinutes, wordCount, type Post } from "@/content/posts";

type MatchLike = { loaderData?: unknown };

/** Public origin: the configured SITE_URL, else the request origin captured by the root loader. */
export function originFrom(matches: ReadonlyArray<MatchLike> | undefined): string {
  if (SITE_URL) return SITE_URL;
  const root = matches?.[0]?.loaderData as { origin?: string } | undefined;
  return root?.origin ?? "";
}

export const abs = (origin: string, path: string) => (origin ? new URL(path, origin).href : path);

export const fullTitle = (title: string) => (title.includes(SITE.name) ? title : `${title} | ${SITE.name}`);

type Meta = Record<string, string>;

export const DEFAULT_OG_IMAGE = "/og-image.jpg";
export const SECTION_OG_IMAGES: Record<string, string> = {
  stories: "/og-stories.jpg",
  poetry: "/og-poetry.jpg",
  journal: "/og-journal.jpg",
  articles: "/og-articles.jpg",
};

export function pageHead(opts: {
  origin: string;
  path: string;
  title: string;
  description: string;
  type?: "website" | "article" | "profile";
  noindex?: boolean;
  meta?: Meta[];
  jsonLd?: object[];
  image?: string;
  imageAlt?: string;
}) {
  const url = abs(opts.origin, opts.path);
  const title = fullTitle(opts.title);
  const imageUrl = opts.image ? abs(opts.origin, opts.image) : "";
  const hasImage = /^https?:\/\//.test(imageUrl);
  return {
    meta: [
      { title },
      { name: "description", content: opts.description },
      { property: "og:title", content: title },
      { property: "og:description", content: opts.description },
      { property: "og:type", content: opts.type ?? "website" },
      { property: "og:url", content: url },
      ...(hasImage
        ? [
            { property: "og:image", content: imageUrl },
            { property: "og:image:alt", content: opts.imageAlt ?? title },
            { name: "twitter:image", content: imageUrl },
          ]
        : []),
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: opts.description },
      ...(opts.noindex ? [{ name: "robots", content: "noindex, follow" }] : []),
      ...(opts.meta ?? []),
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: (opts.jsonLd ?? []).map((j) => ({ type: "application/ld+json", children: JSON.stringify(j) })),
  };
}

// ───────────── Structured data ─────────────

export const orgId = (o: string) => `${abs(o, "/")}#organization`;
export const siteId = (o: string) => `${abs(o, "/")}#website`;

export function organizationLd(o: string) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    "@id": orgId(o),
    name: SITE.name,
    alternateName: SITE.alternateName,
    url: abs(o, "/"),
    logo: { "@type": "ImageObject", url: abs(o, "/logo.svg"), width: 900, height: 420 },
    slogan: SITE.tagline,
    description: SITE.description,
    email: SITE.email,
    founder: { "@type": "Person", name: SITE.founder, jobTitle: SITE.founderTitle },
    contactPoint: { "@type": "ContactPoint", contactType: "editorial", email: SITE.email, availableLanguage: ["English"] },
    publishingPrinciples: abs(o, "/editorial-standards"),
    ethicsPolicy: abs(o, "/editorial-standards"),
    correctionsPolicy: abs(o, "/editorial-standards#corrections"),
    masthead: abs(o, "/about"),
    diversityPolicy: abs(o, "/editorial-standards#voices"),
    actionableFeedbackPolicy: abs(o, "/contact"),
    knowsLanguage: "en",
  };
}

export function websiteLd(o: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": siteId(o),
    url: abs(o, "/"),
    name: SITE.name,
    alternateName: SITE.alternateName,
    description: SITE.description,
    inLanguage: SITE.language,
    logo: { "@type": "ImageObject", url: abs(o, "/logo.svg"), width: 900, height: 420 },
    publisher: { "@id": orgId(o) },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${abs(o, "/search")}?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function authorLd(o: string) {
  return {
    "@type": "Organization",
    name: SITE.author,
    url: abs(o, "/author/osmanjaus"),
    email: SITE.email,
  };
}

export function breadcrumbLd(o: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(o, it.path) })),
  };
}

export function newsArticleLd(o: string, post: Post) {
  const url = abs(o, postPath(post));
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": `${url}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    headline: post.title,
    alternativeHeadline: post.dek,
    description: post.description,
    articleSection: SECTIONS[post.section].label,
    genre: categoryLabel(post),
    keywords: post.keywords.join(", "),
    wordCount: wordCount(post),
    timeRequired: `PT${readingMinutes(post)}M`,
    inLanguage: SITE.language,
    isAccessibleForFree: true,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: [authorLd(o)],
    publisher: { "@id": orgId(o), "@type": "NewsMediaOrganization", name: SITE.name, logo: { "@type": "ImageObject", url: abs(o, "/logo.svg") } },
    copyrightHolder: { "@id": orgId(o) },
    copyrightYear: new Date(post.publishedAt).getUTCFullYear(),
    isPartOf: { "@id": siteId(o) },
    image: post.image
      ? [
          {
            "@type": "ImageObject",
            url: abs(o, post.image.src),
            caption: post.image.caption ?? post.image.alt,
          },
        ]
      : [{ "@type": "ImageObject", url: abs(o, DEFAULT_OG_IMAGE), caption: post.title }],
    thumbnailUrl: post.image ? abs(o, post.image.src) : abs(o, DEFAULT_OG_IMAGE),
  };
}

export function collectionLd(
  o: string,
  path: string,
  name: string,
  description: string,
  posts: ReadonlyArray<Pick<Post, "section" | "slug" | "title">>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${abs(o, path)}#collection`,
    url: abs(o, path),
    name,
    description,
    inLanguage: SITE.language,
    isPartOf: { "@id": siteId(o) },
    publisher: { "@id": orgId(o) },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: posts.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(o, postPath(p)), name: p.title })),
    },
  };
}

export function articleMeta(post: Post): Meta[] {
  return [
    { property: "article:published_time", content: post.publishedAt },
    { property: "article:modified_time", content: post.updatedAt ?? post.publishedAt },
    { property: "article:section", content: SECTIONS[post.section].label },
    { property: "article:author", content: SITE.author },
    { property: "article:tag", content: post.keywords[0] ?? "" },
    { name: "author", content: SITE.author },
    { name: "news_keywords", content: post.keywords.join(", ") },
    { name: "keywords", content: post.keywords.join(", ") },
  ];
}
