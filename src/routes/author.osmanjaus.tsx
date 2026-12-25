import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/site/PageHero";
import { PostColumns } from "@/components/site/PostColumns";
import { usePosts } from "@/lib/posts-query";
import { loadAll } from "@/lib/section-route";
import { abs, breadcrumbLd, collectionLd, orgId, originFrom, pageHead } from "@/lib/seo";
import { SITE } from "@/lib/site";

const TITLE = `${SITE.author} — Writer Profile & All Published Work`;
const DESC = `Every story, poem, journal entry and article written by ${SITE.author}, the byline of the independent publication edited by ${SITE.founder}.`;

export const Route = createFileRoute("/author/osmanjaus")({
  staticData: { sitemap: true },
  loader: ({ context }) => loadAll(context.queryClient),
  head: ({ matches, loaderData }) => {
    const o = originFrom(matches);
    return pageHead({
      origin: o,
      path: "/author/osmanjaus",
      title: TITLE,
      description: DESC,
      type: "profile",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: abs(o, "/author/osmanjaus"),
          name: TITLE,
          mainEntity: {
            "@type": "Organization",
            "@id": orgId(o),
            name: SITE.author,
            email: SITE.email,
            founder: { "@type": "Person", name: SITE.founder, jobTitle: SITE.founderTitle },
          },
        },
        collectionLd(o, "/author/osmanjaus", TITLE, DESC, loaderData?.items ?? []),
        breadcrumbLd(o, [{ name: "Home", path: "/" }, { name: SITE.author, path: "/author/osmanjaus" }]),
      ],
    });
  },
  component: Author,
});

function Author() {
  const allPosts = usePosts();
  return (
    <main id="main">
      <PageHero kicker="Writer" lead="By" accent={SITE.author}>
        <p>
          The byline of every piece on {SITE.name}, an independent publication founded and edited by {SITE.founder}.{" "}
          <a href={`mailto:${SITE.email}`} className="link-ink text-brand">{SITE.email}</a>
        </p>
      </PageHero>
      <section aria-labelledby="all-work" className="container-editorial pb-16">
        <h2 id="all-work" className="ruled kicker text-brand"><span className="shrink-0">All published work · {allPosts.length}</span></h2>
        <div className="mt-6"><PostColumns posts={allPosts} labelledBy="all-work" /></div>
      </section>
    </main>
  );
}
