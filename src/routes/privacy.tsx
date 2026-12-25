import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/site/PageHero";
import { breadcrumbLd, originFrom, pageHead } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: ({ matches }) => {
    const o = originFrom(matches);
    return pageHead({
      origin: o,
      path: "/privacy",
      title: "Privacy Policy",
      description: `How ${SITE.name} handles newsletter sign-ups and messages sent through the contact form.`,
      jsonLd: [breadcrumbLd(o, [{ name: "Home", path: "/" }, { name: "Privacy", path: "/privacy" }])],
    });
  },
  component: Privacy,
});

function Privacy() {
  return (
    <main id="main">
      <PageHero kicker="Your information" lead="Privacy" accent="Policy" />
      <div className="container-prose pb-16">
        <div className="prose-editorial">
          <p>{SITE.name} collects only what it needs to send you writing and reply to your messages.</p>
          <h2>Newsletter</h2>
          <p>When you subscribe, we store your email address and the date you signed up. We use it only to send new stories, articles and updates from {SITE.name}. We never sell or share it.</p>
          <h2>Contact form</h2>
          <p>Messages you send through the <Link to="/contact">contact page</Link> are stored so the editor can read and reply to them.</p>
          <h2>Your choices</h2>
          <p>To unsubscribe or ask us to delete your information, email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
        </div>
      </div>
    </main>
  );
}
