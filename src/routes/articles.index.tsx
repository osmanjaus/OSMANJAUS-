import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "@/components/site/Icons";
import { NewsletterBanner } from "@/components/site/NewsletterBanner";
import { PostImage } from "@/components/site/PostImage";
import { PostLink } from "@/components/site/PostLink";
import { Reveal } from "@/components/site/Reveal";
import { categoryLabel, formatDate, postsBySection, readingMinutes, type Post } from "@/content/posts";
import { usePosts } from "@/lib/posts-query";
import { loadSection, sectionHead, validateSectionSearch } from "@/lib/section-route";
import { SECTIONS, SITE } from "@/lib/site";

export const Route = createFileRoute("/articles/")({
  staticData: { sitemap: true },
  validateSearch: validateSectionSearch,
  loader: ({ context }) => loadSection(context.queryClient, "articles"),
  head: ({ matches, loaderData }) =>
    sectionHead(
      "articles",
      matches,
      loaderData?.items,
      "Articles — Essays on Writing, Healing and a Meaningful Life",
      "The Osmanjaus articles desk: essays and guides on how to write better stories, letting go, journaling, mindset and the culture of the written word.",
    ),
  component: ArticlesFrontPage,
});

function Byline({ post }: { post: Post }) {
  return (
    <p className="text-[0.98rem] text-muted-foreground">
      By <Link to="/author/osmanjaus" className="font-semibold text-brand link-ink">{SITE.author}</Link> ·{" "}
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, "short")}</time> · {readingMinutes(post)} min
    </p>
  );
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="kicker text-[0.7rem] text-brand">{children}</p>;
}

function ArticlesFrontPage() {
  const { category } = Route.useSearch();
  const desk = SECTIONS.articles;
  const activeCat = desk.categories.find((c) => c.slug === category);
  const allPosts = usePosts();
  const articles = postsBySection(allPosts, "articles", activeCat?.slug);
  const [lead, second, third, ...more] = articles;
  const latest = allPosts.slice(0, 6);
  const leadParas = lead ? lead.body.filter((b) => b.type === "p").slice(0, 2) : [];
  const edition = allPosts[0];

  return (
    <main id="main" className="bg-paper">
      {/* Masthead */}
      <header className="container-editorial pt-8">
        <div className="flex flex-col items-center justify-between gap-1 border-b border-foreground/70 pb-2 text-[0.95rem] text-foreground/80 sm:flex-row">
          <span className="kicker text-[0.68rem]">Vol. I · No. {allPosts.length}</span>
          {edition && <span className="italic">Latest edition · {formatDate(edition.publishedAt)}</span>}
          <span className="kicker text-[0.68rem]">Independent · Free to read</span>
        </div>
        <div className="py-6 text-center sm:py-8">
          <p className="kicker animate-rise text-[0.75rem] text-muted-foreground">{SITE.name} presents</p>
          <h1 className="mt-2 animate-rise font-display text-[3.4rem] font-semibold uppercase leading-none tracking-[0.02em] [animation-delay:80ms] sm:text-[6rem] lg:text-[7.5rem]">
            The <em className="font-medium normal-case text-brand">Articles</em>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl animate-rise font-display text-lg italic text-foreground/80 [animation-delay:160ms] sm:text-xl">
            Essays, guides and reflections on writing, healing and a meaningful life.
          </p>
        </div>
        <div aria-hidden className="h-[5px] border-y border-foreground/80" />
        <nav aria-label="Article desks" className="border-b border-foreground/25">
          <ul className="flex flex-wrap items-center justify-center gap-x-1 py-2 text-[1.05rem] sm:gap-x-3">
            <li>
              <Link to="/articles" className={`rounded-full px-3 py-1 ${!activeCat ? "bg-chrome text-chrome-foreground" : "hover:text-brand"}`} aria-current={!activeCat ? "page" : undefined}>
                Front Page
              </Link>
            </li>
            {desk.categories.map((c) => (
              <li key={c.slug}>
                <Link
                  to="/articles"
                  search={{ category: c.slug }}
                  className={`rounded-full px-3 py-1 ${activeCat?.slug === c.slug ? "bg-chrome text-chrome-foreground" : "hover:text-brand"}`}
                  aria-current={activeCat?.slug === c.slug ? "page" : undefined}
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* Latest ticker */}
        <div className="flex items-stretch overflow-hidden border-b border-foreground/25">
          <span className="kicker flex shrink-0 items-center bg-chrome px-3 text-[0.68rem] text-chrome-foreground">Latest</span>
          <div className="relative min-w-0 flex-1 overflow-hidden py-2" aria-label="Latest headlines">
            <ul className="animate-ticker flex w-max gap-10 whitespace-nowrap pl-6 hover:[animation-play-state:paused]">
              {[...latest, ...latest].map((p, i) => (
                <li key={i} aria-hidden={i >= latest.length || undefined}>
                  <PostLink post={p} className="link-ink">
                    <span className="text-brand">{SECTIONS[p.section].singular}:</span> {p.title}
                  </PostLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      {!lead && (
        <p className="container-editorial py-20 text-center text-xl text-muted-foreground">No articles on this desk yet.</p>
      )}

      {lead && (
        <section aria-label="Top stories" className="container-editorial">
          <div className="grid gap-0 lg:grid-cols-12">
            {/* Lead story */}
            <Reveal as="article" className="group border-b border-rule py-8 lg:col-span-6 lg:border-b-0 lg:pr-8">
              {lead.image && (
                <PostLink post={lead} className="mb-5 block" aria-label={lead.title} tabIndex={-1}>
                  <PostImage image={lead.image} priority caption sizes="(min-width: 1024px) 48vw, 100vw" frameClassName="rounded-none" />
                </PostLink>
              )}
              <Kicker>Lead story · {categoryLabel(lead)}</Kicker>
              <h2 className="mt-3 font-display text-[2.4rem] font-semibold leading-[1.05] sm:text-[3.4rem]">
                <PostLink post={lead} className="link-ink">{lead.title}</PostLink>
              </h2>
              <p className="mt-3 font-display text-xl italic text-foreground/80">{lead.description}</p>
              <div className="mt-3"><Byline post={lead} /></div>
              <div className="news-columns mt-5 text-[1.1rem] leading-relaxed text-foreground/90">
                {leadParas.map((b, i) => (
                  <p key={i} className={`mb-3 ${i === 0 ? "dropcap" : ""}`}>{b.type === "p" ? b.text : ""}</p>
                ))}
              </div>
              <PostLink post={lead} className="read-more mt-2" aria-label={`Continue reading: ${lead.title}`}>
                Continue reading <ArrowRight />
              </PostLink>
            </Reveal>

            {/* Secondary stories */}
            <div className="divide-y divide-rule border-b border-rule lg:col-span-3 lg:border-b-0 lg:border-l lg:px-6">
              {[second, third].filter(Boolean).map((p, i) => (
                <Reveal as="article" key={p!.slug} delay={i * 100} className="group py-8">
                  {p!.image && (
                    <PostLink post={p!} className="mb-4 block" aria-label={p!.title} tabIndex={-1}>
                      <PostImage image={p!.image} sizes="(min-width: 1024px) 22vw, 100vw" frameClassName="rounded-none" />
                    </PostLink>
                  )}
                  <Kicker>{categoryLabel(p!)}</Kicker>
                  <h3 className="mt-2 font-display text-[1.75rem] leading-tight">
                    <PostLink post={p!} className="link-ink">{p!.title}</PostLink>
                  </h3>
                  <p className="mt-2 text-[1.08rem] text-foreground/85">{p!.description}</p>
                  <div className="mt-3"><Byline post={p!} /></div>
                </Reveal>
              ))}
            </div>

            {/* Latest across the publication */}
            <aside aria-labelledby="latest-title" className="py-8 lg:col-span-3 lg:border-l lg:border-rule lg:pl-6">
              <h2 id="latest-title" className="kicker border-b-2 border-foreground pb-2 text-[0.78rem]">Latest from {SITE.name}</h2>
              <ol className="divide-y divide-rule">
                {latest.slice(0, 5).map((p, i) => (
                  <li key={`${p.section}/${p.slug}`} className="flex gap-4 py-4">
                    <span aria-hidden className="font-display text-3xl leading-none text-brand/80">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="kicker text-[0.62rem] text-muted-foreground">{SECTIONS[p.section].label}</p>
                      <PostLink post={p} className="link-ink font-display text-[1.15rem] leading-snug">{p.title}</PostLink>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section aria-labelledby="more-title" className="container-editorial">
          <div aria-hidden className="h-[5px] border-y border-foreground/70" />
          <h2 id="more-title" className="kicker py-3 text-center text-[0.78rem]">More from the desk</h2>
          <div className="col-rules-3 grid border-t border-rule sm:grid-cols-2 lg:grid-cols-3">
            {more.map((p, i) => (
              <Reveal as="article" key={p.slug} delay={i * 80} className="group py-6 sm:px-6">
                {p.image && (
                  <PostLink post={p} className="mb-4 block" aria-label={p.title} tabIndex={-1}>
                    <PostImage image={p.image} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" frameClassName="rounded-none" />
                  </PostLink>
                )}
                <Kicker>{categoryLabel(p)}</Kicker>
                <h3 className="mt-2 font-display text-2xl leading-tight">
                  <PostLink post={p} className="link-ink">{p.title}</PostLink>
                </h3>
                <p className="mt-2 text-[1.05rem] text-foreground/85">{p.description}</p>
                <div className="mt-3"><Byline post={p} /></div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Category desks */}
      {!activeCat && (
        <section aria-labelledby="desks-title" className="container-editorial pt-6">
          <div aria-hidden className="h-[5px] border-y border-foreground/70" />
          <h2 id="desks-title" className="kicker py-3 text-center text-[0.78rem]">The Desks</h2>
          <div className="col-rules grid border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
            {desk.categories.map((c) => {
              const items = postsBySection(allPosts, "articles", c.slug);
              return (
                <div key={c.slug} className="py-6 sm:px-6 lg:first:pl-0">
                  <h3 className="font-display text-2xl">
                    <Link to="/articles" search={{ category: c.slug }} className="link-ink">{c.label}</Link>
                  </h3>
                  <p className="text-base italic text-muted-foreground">{c.note}</p>
                  <ul className="mt-3 space-y-2">
                    {items.map((p) => (
                      <li key={p.slug} className="border-t border-rule pt-2">
                        <PostLink post={p} className="link-ink text-[1.1rem]">{p.title}</PostLink>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Other desks */}
      <section aria-labelledby="other-title" className="container-editorial pb-6 pt-6">
        <div aria-hidden className="h-[5px] border-y border-foreground/70" />
        <h2 id="other-title" className="kicker py-3 text-center text-[0.78rem]">Also in {SITE.name}</h2>
        <div className="col-rules-3 grid border-t border-rule sm:grid-cols-2 lg:grid-cols-3">
          {(["stories", "poetry", "journal"] as const).map((key) => (
            <div key={key} className="py-6 sm:px-6">
              <h3 className="font-display text-2xl">
                <Link to={SECTIONS[key].path} className="link-ink">{SECTIONS[key].label}</Link>
              </h3>
              <ul className="mt-3 space-y-2">
                {postsBySection(allPosts, key).slice(0, 3).map((p) => (
                  <li key={p.slug} className="group flex gap-4 border-t border-rule pt-3">
                    {p.image && (
                      <PostLink post={p} className="block w-24 shrink-0 sm:w-28" aria-label={p.title} tabIndex={-1}>
                        <PostImage image={p.image} ratio="1 / 1" sizes="7rem" frameClassName="rounded-md" />
                      </PostLink>
                    )}
                    <div className="min-w-0">
                      <PostLink post={p} className="link-ink font-display text-[1.15rem]">{p.title}</PostLink>
                      <p className="text-base text-muted-foreground">{p.dek}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <div className="bg-band-gradient py-4"><NewsletterBanner source="articles" /></div>
    </main>
  );
}
