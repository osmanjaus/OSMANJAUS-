import type { Post } from "@/content/types";
import { ArrowRight } from "./Icons";
import { PostImage } from "./PostImage";
import { PostLink } from "./PostLink";
import { Reveal } from "./Reveal";

/** Four-up editorial columns separated by hairline rules (homepage + related). */
export function PostColumns({ posts, labelledBy, headingLevel = 3 }: { posts: Post[]; labelledBy?: string; headingLevel?: 3 | 4 }) {
  const H = headingLevel === 3 ? "h3" : "h4";
  return (
    <ul aria-labelledby={labelledBy} className="col-rules grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      {posts.map((p, i) => (
        <Reveal as="li" key={`${p.section}/${p.slug}`} delay={i * 90} className="group flex flex-col px-0 py-6 sm:px-6 lg:px-8 lg:py-2 lg:first:pl-0">
          {p.image && (
            <PostLink post={p} className="mb-4 block" aria-label={p.title} tabIndex={-1}>
              <PostImage image={p.image} ratio="4 / 3" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
            </PostLink>
          )}
          <H className="font-display text-[1.45rem] leading-snug lg:text-[1.38rem] xl:text-[1.5rem]">
            <PostLink post={p} className="link-ink">{p.title}</PostLink>
          </H>
          <p className="mt-2 text-[1.15rem] text-foreground/80">{p.dek}</p>
          <PostLink post={p} className="read-more mt-3" aria-label={`Read more: ${p.title}`}>
            Read More <ArrowRight />
          </PostLink>
        </Reveal>
      ))}
    </ul>
  );
}
