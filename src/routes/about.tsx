import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "@/components/site/Icons";
import { NewsletterBanner } from "@/components/site/NewsletterBanner";
import { PageHero } from "@/components/site/PageHero";
import { postsQuery, usePosts } from "@/lib/posts-query";
import { abs, breadcrumbLd, orgId, originFrom, pageHead } from "@/lib/seo";
import { SECTIONS, SITE } from "@/lib/site";

const TITLE = "About Osmanjaus — Our Mission, Founder and Masthead";
const DESC = `Osmanjaus is an independent literary publication founded and edited by ${SITE.founder}. Learn what we publish, why we write and how to reach the editor.`;

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(postsQuery);
  },
  head: ({ matches }) => {
    const o = originFrom(matches);
    return pageHead({
      origin: o,
      path: "/about",
      title: TITLE,
      description: DESC,
      jsonLd: [
        { "@context": "https://schema.org", "@type": "AboutPage", url: abs(o, "/about"), name: TITLE, description: DESC, about: { "@id": orgId(o) } },
        breadcrumbLd(o, [{ name: "Home", path: "/" }, { name: "About", path: "/about" }]),
      ],
    });
  },
  component: About,
});

function About() {
  return (
    <main id="main">
      <PageHero kicker="About the publication" lead="Words that" accent="heal.">
        <p>{SITE.name} exists for the feelings that deserve more than silence.</p>
      </PageHero>
      <div className="container-prose pb-14">
        <div className="prose-editorial">
          <p className="dropcap">
            {SITE.name} is an independent literary publication of stories, poetry, journal entries and articles about love, life and healing. Every piece is written to be read slowly — on a quiet evening, on a long journey, or in the small hours when the world finally goes still.
          </p>
          <h2>Our mission</h2>
          <p>
            We believe the words we leave unspoken shape us as much as the ones we say. Our mission is to give those words a home: to write honestly about longing and loss, hope and new beginnings, and to offer practical, compassionate guidance to readers and writers alike.
          </p>
          <h2>What we publish</h2>
          <ul className="list-none space-y-3 pl-0">
            {Object.values(SECTIONS).map((s) => (
              <li key={s.path} className="border-t border-rule pt-3">
                <Link to={s.path} className="font-display text-2xl text-brand no-underline">{s.label}</Link>
                <span className="block text-lg text-foreground/80">{s.blurb}</span>
              </li>
            ))}
          </ul>
          <h2>Masthead</h2>
          <p>
            <strong>{SITE.founder}</strong> — {SITE.founderTitle}. {SITE.name} is owned and run by {SITE.founder}. All pieces are published under the {SITE.author} byline and reviewed by the editor before publication.
          </p>
          <p>
            Editorial enquiries: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          </p>
          <p className="text-lg text-muted-foreground">
            {usePosts().length} pieces published so far. Read our <Link to="/editorial-standards">editorial standards</Link> to learn how we write, fact-check and correct.
          </p>
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Button asChild variant="editorial" size="pill"><Link to="/stories">Explore Stories <ArrowRight /></Link></Button>
          <Button asChild variant="editorialOutline" size="pill"><Link to="/contact">Contact the editor</Link></Button>
        </div>
      </div>
      <div className="bg-band-gradient py-4"><NewsletterBanner source="about" /></div>
    </main>
  );
}
