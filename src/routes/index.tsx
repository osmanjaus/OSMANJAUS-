import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "@/components/site/Icons";
import { NewsletterBanner } from "@/components/site/NewsletterBanner";
import { PostColumns } from "@/components/site/PostColumns";
import { SectionHeading } from "@/components/site/SectionHeading";
import { homeRow } from "@/content/posts";
import { postsQuery, usePosts } from "@/lib/posts-query";
import { breadcrumbLd, collectionLd, DEFAULT_OG_IMAGE, originFrom, pageHead } from "@/lib/seo";
import { SITE } from "@/lib/site";

const TITLE = `${SITE.name} — Stories, Poetry & Articles on Love, Life and Healing`;
const DESCRIPTION =
  "Some feelings deserve more than silence. Osmanjaus publishes love stories, poetry, journal entries and articles on writing, healing and a meaningful life.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: async ({ context }) => {
    const posts = await context.queryClient.ensureQueryData(postsQuery);
    const items = [...homeRow(posts, "stories"), ...homeRow(posts, "articles")];
    return { items: items.map((p) => ({ section: p.section, slug: p.slug, title: p.title })) };
  },
  head: ({ matches, loaderData }) => {
    const o = originFrom(matches);
    return pageHead({
      origin: o,
      path: "/",
      title: TITLE,
      description: DESCRIPTION,
      image: DEFAULT_OG_IMAGE,
      imageAlt: `${SITE.name} — ${SITE.tagline}`,
      jsonLd: [
        collectionLd(o, "/", TITLE, DESCRIPTION, loaderData?.items ?? []),
        breadcrumbLd(o, [{ name: "Home", path: "/" }]),
      ],
    });
  },
  component: Home,
});

function Home() {
  const posts = usePosts();
  const stories = homeRow(posts, "stories");
  const articles = homeRow(posts, "articles");
  return (
    <main id="main">
      {/* Hero */}
      <section aria-labelledby="hero-title" className="bg-hero">
        <div className="container-editorial pb-10 pt-12 text-center sm:pb-12 sm:pt-14">
          <p className="ruled kicker mx-auto max-w-4xl animate-rise text-[0.72rem] text-foreground/90 sm:text-[0.9rem]">
            <span className="min-w-0 max-w-[80%] sm:max-w-none sm:shrink-0">Words that heal. Stories that live forever.</span>
          </p>
          <h1
            id="hero-title"
            className="mx-auto mt-6 max-w-5xl animate-rise font-display text-[2.7rem] font-normal leading-[1.02] tracking-[-0.02em] [animation-delay:120ms] sm:text-[4.4rem] lg:text-[5.4rem]"
          >
            Some feelings deserve more than <em className="font-medium text-brand">silence.</em>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl animate-rise text-[1.35rem] text-foreground/90 [animation-delay:240ms] sm:text-[1.75rem]">
            Love, life, and the words we leave unspoken.
          </p>
          <div className="mt-8 flex animate-rise flex-col items-center justify-center gap-4 [animation-delay:360ms] sm:flex-row sm:gap-8">
            <Button asChild variant="editorial" size="pill" className="w-full max-w-xs sm:w-auto">
              <Link to="/stories">Explore Stories <ArrowRight /></Link>
            </Button>
            <Button asChild variant="editorialOutline" size="pill" className="w-full max-w-xs sm:w-auto">
              <Link to="/articles">Read Articles</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured Stories */}
      <section aria-labelledby="featured-title" className="bg-background">
        <div className="container-editorial pb-10 pt-2 sm:pb-12">
          <SectionHeading id="featured-title" lead="Featured" accent="Stories" lede="Dive into handpicked stories that touch the heart." />
          <div className="mt-8">
            <PostColumns posts={stories} labelledBy="featured-title" />
          </div>
        </div>
      </section>

      {/* Our Articles */}
      <section aria-labelledby="articles-title" className="bg-band-gradient">
        <div className="container-editorial py-10 sm:py-12">
          <div className="mx-auto max-w-4xl">
            <SectionHeading id="articles-title" lead="Our" accent="Articles" lede="Thoughtful reads to inspire your mind and heart." />
          </div>
          <div className="mt-8">
            <PostColumns posts={articles} labelledBy="articles-title" />
          </div>
        </div>
        <NewsletterBanner source="homepage" />
      </section>
    </main>
  );
}
