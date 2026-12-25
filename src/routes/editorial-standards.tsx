import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/site/PageHero";
import { abs, breadcrumbLd, orgId, originFrom, pageHead } from "@/lib/seo";
import { SITE } from "@/lib/site";

const TITLE = "Editorial Standards, Ethics & Corrections Policy";
const DESC = `How ${SITE.name} writes, edits, attributes and corrects its work: our publishing principles, ethics policy, corrections policy and ownership.`;

export const Route = createFileRoute("/editorial-standards")({
  staticData: { sitemap: true },
  head: ({ matches }) => {
    const o = originFrom(matches);
    return pageHead({
      origin: o,
      path: "/editorial-standards",
      title: TITLE,
      description: DESC,
      jsonLd: [
        { "@context": "https://schema.org", "@type": "WebPage", url: abs(o, "/editorial-standards"), name: TITLE, description: DESC, publisher: { "@id": orgId(o) } },
        breadcrumbLd(o, [{ name: "Home", path: "/" }, { name: "Editorial Standards", path: "/editorial-standards" }]),
      ],
    });
  },
  component: Standards,
});

function Standards() {
  return (
    <main id="main">
      <PageHero kicker="Publishing principles" lead="Editorial" accent="Standards">
        <p>How we write, edit and stand behind every word.</p>
      </PageHero>
      <div className="container-prose pb-16">
        <div className="prose-editorial">
          <h2 id="principles">Publishing principles</h2>
          <p>
            {SITE.name} publishes original creative writing and essays. Fiction and poetry are clearly labelled by section. Articles that give advice or state facts are written to be accurate, fair and useful, and we link to reliable sources where claims depend on them.
          </p>
          <h2 id="ethics">Ethics</h2>
          <ul className="list-none space-y-2 pl-0">
            <li>❦ Every piece is original to {SITE.name} and published under the {SITE.author} byline.</li>
            <li>❦ We do not publish paid content disguised as editorial. Any sponsorship would be clearly disclosed.</li>
            <li>❦ We respect privacy: real people are never identifiable in our stories without their consent.</li>
            <li>❦ We credit quotations and sources accurately.</li>
          </ul>
          <h2 id="corrections">Corrections policy</h2>
          <p>
            If we get something wrong, we fix it promptly and transparently. Corrected articles show an updated date, and significant corrections are noted at the end of the piece. To report an error, write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a> with the page link and the correction.
          </p>
          <h2 id="voices">Voices and diversity</h2>
          <p>
            We write for readers of every background and welcome feedback on how our work can better reflect the people who read it.
          </p>
          <h2 id="ownership">Ownership</h2>
          <p>
            {SITE.name} is independently owned and edited by {SITE.founder}. See the <Link to="/about">masthead</Link> for details.
          </p>
          <h2 id="feedback">Feedback</h2>
          <p>
            We read every message. <Link to="/contact">Contact the editor</Link> with questions, corrections or ideas.
          </p>
        </div>
      </div>
    </main>
  );
}
