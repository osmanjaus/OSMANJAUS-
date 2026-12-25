import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { categoryLabel, formatDate, readingMinutes, relatedPosts, type Block, type Post } from "@/content/posts";
import { usePostsMaybe } from "@/lib/posts-query";
import { SECTIONS, SITE } from "@/lib/site";
import { CheckIcon, FacebookIcon, Fleuron, LinkIcon, MailIcon, WhatsAppIcon, XIcon } from "./Icons";
import { NewsletterBanner } from "./NewsletterBanner";
import { PostColumns } from "./PostColumns";
import { PostImage } from "./PostImage";

function ReadingProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setP(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-30 h-[3px]">
      <div className="h-full origin-left bg-brand transition-transform duration-150" style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

function ShareBar({ title }: { title: string }) {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(window.location.href.split("#")[0] ?? ""), []);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: "X", Icon: XIcon, href: `https://twitter.com/intent/tweet?url=${u}&text=${t}` },
    { label: "Facebook", Icon: FacebookIcon, href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: "WhatsApp", Icon: WhatsAppIcon, href: `https://wa.me/?text=${t}%20${u}` },
    { label: "Email", Icon: MailIcon, href: `mailto:?subject=${t}&body=${u}` },
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-base">
      <span className="kicker mr-2 text-[0.72rem] text-muted-foreground">Share</span>
      {links.map(({ label, Icon, href }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${label}`}
          title={label}
          className="grid h-10 w-10 place-items-center rounded-full border border-border text-brand transition hover:-translate-y-0.5 hover:border-brand hover:bg-brand hover:text-primary-foreground dark:hover:text-background"
        >
          <Icon className="h-[1.1rem] w-[1.1rem]" />
        </a>
      ))}
      <button
        type="button"
        onClick={copy}
        aria-live="polite"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 font-semibold text-brand transition hover:border-brand"
      >
        {copied ? <CheckIcon className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />}
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}

export function BlockView({ block, first }: { block: Block; first: boolean }) {
  switch (block.type) {
    case "p":
      return <p className={first ? "dropcap" : undefined}>{block.text}</p>;
    case "h2":
      return <h2>{block.text}</h2>;
    case "quote":
      return <blockquote><p>{block.text}</p></blockquote>;
    case "verse":
      return <p className="verse">{block.text}</p>;
    case "list":
      return (
        <ul className="list-none space-y-2 pl-0">
          {block.items.map((i) => (
            <li key={i} className="relative pl-6 before:absolute before:left-0 before:top-[0.1em] before:font-display before:text-brand before:content-['❦']">{i}</li>
          ))}
        </ul>
      );
    case "image":
      return (
        <figure className="not-prose my-8">
          <PostImage image={block} ratio="auto" sizes="(min-width: 768px) 42rem, 100vw" caption={Boolean(block.caption)} />
        </figure>
      );
  }
}

/**
 * The single built-in template every story, poem, journal entry and article uses,
 * so headline, byline, dateline, body typography and follow-ups stay consistent.
 */
export function ArticleTemplate({ post }: { post: Post }) {
  const section = SECTIONS[post.section];
  const related = relatedPosts(usePostsMaybe(), post, 4);
  const isVerse = post.body.every((b) => b.type === "verse");
  const firstP = post.body.findIndex((b) => b.type === "p");
  const modified = post.updatedAt && post.updatedAt !== post.publishedAt ? post.updatedAt : undefined;

  return (
    <main id="main">
      <ReadingProgress />
      <article>
        <header className="bg-hero">
          <div className="container-prose max-w-4xl pb-10 pt-10 text-center sm:pt-14">
            <nav aria-label="Breadcrumb" className="text-base text-muted-foreground">
              <ol className="flex flex-wrap items-center justify-center gap-2">
                <li><Link to="/" className="link-ink">Home</Link></li>
                <li aria-hidden>/</li>
                <li><Link to={section.path} className="link-ink">{section.label}</Link></li>
                <li aria-hidden>/</li>
                <li>
                  <Link to={section.path} search={{ category: post.category }} className="link-ink">
                    {categoryLabel(post)}
                  </Link>
                </li>
              </ol>
            </nav>
            <p className="kicker mt-6 animate-rise text-brand">
              <span>{section.label}</span> · {categoryLabel(post)}
            </p>
            <h1 className="mx-auto mt-4 max-w-3xl animate-rise font-display text-[2.4rem] leading-[1.06] [animation-delay:100ms] sm:text-[3.6rem]">
              {post.title}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl animate-rise font-display text-xl italic text-foreground/80 [animation-delay:200ms] sm:text-2xl">
              {post.dek}
            </p>
            <div className="mt-7 flex animate-rise flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[1.05rem] text-foreground/85 [animation-delay:300ms]">
              <span>
                By{" "}
                <Link to="/author/osmanjaus" rel="author" className="font-semibold text-brand link-ink">
                  <span>{SITE.author}</span>
                </Link>
              </span>
              <span aria-hidden>·</span>
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              {modified && (
                <>
                  <span aria-hidden>·</span>
                  <span>Updated <time dateTime={modified}>{formatDate(modified)}</time></span>
                </>
              )}
              <span aria-hidden>·</span>
              <span>{readingMinutes(post)} min read</span>
            </div>
          </div>
          {post.image && (
            <div className="container-editorial max-w-6xl pb-2">
              <PostImage
                image={post.image}
                priority
                caption
                ratio="16 / 9"
                sizes="(min-width: 1152px) 72rem, 100vw"
                className="animate-rise [animation-delay:350ms]"
                frameClassName="rounded-2xl shadow-soft"
              />
            </div>
          )}
        </header>

        <div className="container-prose pb-6">
          <div className="ruled text-brand" aria-hidden><Fleuron className="h-6 w-12 shrink-0" /></div>
          <div className={`prose-editorial mt-8 ${isVerse ? "text-center" : ""}`}>
            {post.body.map((b, i) => (
              <BlockView key={i} block={b} first={i === firstP} />
            ))}
            <p aria-hidden className="text-center font-display text-brand">■</p>
          </div>

          <footer className="mt-10 space-y-6 border-t border-rule pt-6">
            <ul className="flex flex-wrap gap-2" aria-label="Topics">
              {post.keywords.map((k) => (
                <li key={k}>
                  <Link to="/search" search={{ q: k }} className="inline-block rounded-full border border-border px-3 py-1 text-base transition hover:border-brand hover:text-brand">
                    {k}
                  </Link>
                </li>
              ))}
            </ul>
            <ShareBar title={post.title} />
            <aside aria-label="About the writer" className="rounded-2xl border border-border bg-card p-6">
              <p className="kicker text-[0.72rem] text-brand">Written by</p>
              <p className="mt-1 font-display text-2xl">
                <Link to="/author/osmanjaus" className="link-ink">{SITE.author}</Link>
              </p>
              <p className="mt-2 text-lg text-foreground/85">
                {SITE.name} is an independent literary publication founded and edited by {SITE.founder}, publishing stories, poetry and essays on love, life and healing.
              </p>
              <p className="mt-2 text-lg">
                <a href={`mailto:${SITE.email}`} className="link-ink font-semibold text-brand">{SITE.email}</a>
                <span className="text-muted-foreground"> · </span>
                <Link to="/editorial-standards" className="link-ink text-muted-foreground">Editorial standards</Link>
              </p>
            </aside>
          </footer>
        </div>
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="bg-band-gradient mt-10">
          <div className="container-editorial py-10">
            <div className="ruled">
              <h2 id="related-title" className="shrink-0 font-display text-3xl sm:text-4xl">
                Keep <span className="text-brand">Reading</span>
              </h2>
            </div>
            <div className="mt-8"><PostColumns posts={related} labelledBy="related-title" /></div>
          </div>
          <NewsletterBanner source={`post:${post.section}/${post.slug}`} />
        </section>
      )}
    </main>
  );
}
