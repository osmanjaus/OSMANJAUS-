import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, SearchIcon } from "@/components/site/Icons";
import { PageHero } from "@/components/site/PageHero";
import { PostLink } from "@/components/site/PostLink";
import { PostImage } from "@/components/site/PostImage";
import { categoryLabel, formatDate, searchPosts } from "@/content/posts";
import { postsQuery, usePosts } from "@/lib/posts-query";
import { originFrom, pageHead } from "@/lib/seo";
import { SECTIONS } from "@/lib/site";

export const Route = createFileRoute("/search")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { q?: string } => {
    const raw = s["q"];
    const q = typeof raw === "string" ? raw.trim().slice(0, 100) : "";
    return q ? { q } : {};
  },
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(postsQuery);
  },
  head: ({ matches }) =>
    pageHead({ origin: originFrom(matches), path: "/search", title: "Search", description: "Search stories, poetry, journal entries and articles.", noindex: true }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const [value, setValue] = useState(q);
  useEffect(() => setValue(q), [q]);
  const results = searchPosts(usePosts(), q, 50);

  return (
    <main id="main">
      <PageHero kicker="Search" lead="Find a" accent="feeling" />
      <div className="container-prose max-w-3xl pb-16">
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); const v = value.trim().slice(0, 100); navigate({ search: v ? { q: v } : {} }); }}
          className="flex items-center gap-3 border-b-2 border-brand pb-2"
        >
          <SearchIcon className="h-6 w-6 shrink-0 text-brand" />
          <label htmlFor="q" className="sr-only">Search</label>
          <input id="q" type="search" value={value} maxLength={100} onChange={(e) => setValue(e.target.value)} placeholder="Search stories, poetry, articles…" className="min-w-0 flex-1 bg-transparent font-display text-2xl outline-none" />
          <button type="submit" className="read-more">Search <ArrowRight /></button>
        </form>
        <p className="mt-4 text-lg text-muted-foreground" aria-live="polite">
          {q ? `${results.length} result${results.length === 1 ? "" : "s"} for “${q}”` : "Type a word like love, hope or writing."}
        </p>
        <ol className="mt-4 divide-y divide-rule">
          {results.map((p) => (
            <li key={`${p.section}/${p.slug}`} className="group flex gap-4 py-5 sm:gap-6">
              <div className="min-w-0 flex-1">
                <p className="kicker text-[0.7rem] text-brand">{SECTIONS[p.section].singular} · {categoryLabel(p)} · {formatDate(p.publishedAt, "short")}</p>
                <h2 className="mt-1 font-display text-2xl"><PostLink post={p} className="link-ink">{p.title}</PostLink></h2>
                <p className="mt-1 text-lg text-foreground/80">{p.description}</p>
              </div>
              {p.image && (
                <PostLink post={p} className="block w-24 shrink-0 sm:w-36" aria-label={p.title} tabIndex={-1}>
                  <PostImage image={p.image} ratio="4 / 3" sizes="9rem" frameClassName="rounded-lg" />
                </PostLink>
              )}
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
