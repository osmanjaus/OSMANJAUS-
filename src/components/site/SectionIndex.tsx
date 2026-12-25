import { Link } from "@tanstack/react-router";
import { categoryLabel, formatDate, postsBySection, readingMinutes } from "@/content/posts";
import { usePosts } from "@/lib/posts-query";
import { SECTIONS, SITE, type SectionKey } from "@/lib/site";
import { ArrowRight } from "./Icons";
import { NewsletterBanner } from "./NewsletterBanner";
import { PostImage } from "./PostImage";
import { PostLink } from "./PostLink";
import { Reveal } from "./Reveal";

/** Built-in listing template shared by Stories, Poetry and Journal. */
export function SectionIndex({ section: key, category }: { section: SectionKey; category?: string | undefined }) {
  const section = SECTIONS[key];
  const active = section.categories.find((c) => c.slug === category);
  const posts = postsBySection(usePosts(), key, active?.slug);
  const [lead, ...rest] = posts;
  const words = (active?.label ?? `Our ${section.label}`).split(" ");
  const heading = { lead: words.slice(0, -1).join(" "), accent: words.at(-1) };

  return (
    <main id="main">
      <header className="bg-hero">
        <div className="container-editorial pb-8 pt-12 text-center sm:pt-16">
          <p className="ruled kicker mx-auto max-w-3xl animate-rise text-brand"><span className="min-w-0 max-w-[80%] sm:max-w-none sm:shrink-0">{SITE.name} · {section.label}</span></p>
          <h1 className="mt-5 animate-rise font-display text-5xl [animation-delay:100ms] sm:text-7xl">
            {heading.lead} <em className="text-brand">{heading.accent}</em>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl animate-rise text-xl text-foreground/85 [animation-delay:200ms] sm:text-2xl">
            {active ? active.note : section.blurb}
          </p>
          {section.categories.length > 1 && (
            <nav aria-label={`${section.label} categories`} className="mt-8">
              <ul className="flex flex-wrap justify-center gap-2">
                <li>
                  <Link
                    to={section.path}
                    className={`inline-block rounded-full border px-4 py-1.5 text-[1.05rem] transition ${!active ? "border-brand bg-brand text-primary-foreground dark:text-background" : "border-border hover:border-brand hover:text-brand"}`}
                    aria-current={!active ? "page" : undefined}
                  >
                    All
                  </Link>
                </li>
                {section.categories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      to={section.path}
                      search={{ category: c.slug }}
                      className={`inline-block rounded-full border px-4 py-1.5 text-[1.05rem] transition ${active?.slug === c.slug ? "border-brand bg-brand text-primary-foreground dark:text-background" : "border-border hover:border-brand hover:text-brand"}`}
                      aria-current={active?.slug === c.slug ? "page" : undefined}
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </header>

      <div className="container-editorial pb-12">
        {!lead && <p className="py-16 text-center text-xl text-muted-foreground">Nothing here yet — new writing is on its way.</p>}

        {lead && (
          <Reveal as="article" className="group grid gap-6 border-y border-rule py-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-12">
            {lead.image && (
              <PostLink post={lead} className="block lg:row-span-2" aria-label={lead.title} tabIndex={-1}>
                <PostImage image={lead.image} priority sizes="(min-width: 1024px) 58vw, 100vw" />
              </PostLink>
            )}
            <div className={lead.image ? "lg:self-end" : undefined}>
              <p className="kicker text-[0.75rem] text-brand">Latest · {categoryLabel(lead)}</p>
              <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
                <PostLink post={lead} className="link-ink">{lead.title}</PostLink>
              </h2>
              <p className="mt-3 font-display text-xl italic text-foreground/80">{lead.dek}</p>
            </div>
            <div className={lead.image ? "lg:self-start" : "lg:border-l lg:border-rule lg:pl-12"}>
              <p className="text-[1.2rem] leading-relaxed text-foreground/85">{lead.description}</p>
              <p className="mt-4 text-base text-muted-foreground">
                By {SITE.author} · <time dateTime={lead.publishedAt}>{formatDate(lead.publishedAt)}</time> · {readingMinutes(lead)} min read
              </p>
              <PostLink post={lead} className="read-more mt-4" aria-label={`Read: ${lead.title}`}>
                Read {section.singular} <ArrowRight />
              </PostLink>
            </div>
          </Reveal>
        )}

        {rest.length > 0 && (
          <ol className="divide-y divide-rule">
            {rest.map((p, i) => (
              <Reveal as="li" key={p.slug} delay={i * 60} className="group grid grid-cols-[minmax(0,1fr)_6.5rem] gap-x-4 gap-y-2 py-7 sm:grid-cols-[8rem_minmax(0,1fr)_11rem] sm:gap-x-8 lg:grid-cols-[9rem_minmax(0,1fr)_14rem]">
                <time dateTime={p.publishedAt} className="kicker col-span-2 text-[0.72rem] text-muted-foreground sm:col-span-1 sm:pt-2">{formatDate(p.publishedAt, "short")}</time>
                <div className="min-w-0">
                  <h2 className="font-display text-[1.5rem] leading-snug sm:text-[1.7rem]">
                    <PostLink post={p} className="link-ink">{p.title}</PostLink>
                  </h2>
                  <p className="mt-1 text-[1.1rem] text-foreground/80 sm:text-[1.15rem]">{p.description}</p>
                  <PostLink post={p} className="read-more mt-2" aria-label={`Read more: ${p.title}`}>
                    Read More <ArrowRight />
                  </PostLink>
                </div>
                <div>
                  {p.image && (
                    <PostLink post={p} className="block" aria-label={p.title} tabIndex={-1}>
                      <PostImage image={p.image} ratio="4 / 3" sizes="(min-width: 1024px) 14rem, (min-width: 640px) 11rem, 6.5rem" frameClassName="rounded-lg" />
                    </PostLink>
                  )}
                </div>
              </Reveal>
            ))}
          </ol>
        )}
      </div>
      <div className="bg-band-gradient py-4"><NewsletterBanner source={`section:${key}`} /></div>
    </main>
  );
}
