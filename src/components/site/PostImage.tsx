import { useState } from "react";
import type { PostImage as PostImageData } from "@/content/types";
import { cn } from "@/lib/utils";

type Props = {
  image: PostImageData;
  /** CSS aspect ratio of the frame, e.g. "3 / 2"; "auto" keeps the picture's own shape. */
  ratio?: string;
  /** Hint for the browser: how wide the image renders at each breakpoint. */
  sizes?: string;
  /** Above-the-fold image: load immediately with high priority. */
  priority?: boolean;
  caption?: boolean;
  className?: string;
  frameClassName?: string;
};

/**
 * Responsive editorial image: fixed aspect frame (no layout shift), cover crop,
 * lazy loading, optional caption. Broken links hide themselves instead of showing an icon.
 */
export function PostImage({ image, ratio = "3 / 2", sizes = "100vw", priority, caption, className, frameClassName }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const natural = ratio === "auto";
  return (
    <figure className={cn("m-0", className)}>
      <div className={cn("relative overflow-hidden rounded-xl bg-secondary", frameClassName)} style={natural ? undefined : { aspectRatio: ratio }}>
        <img
          src={image.src}
          alt={image.alt}
          width={1536}
          height={1024}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={cn(
            natural ? "block h-auto w-full" : "absolute inset-0 h-full w-full object-cover",
            "transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none",
          )}
        />
      </div>
      {caption && (image.caption || image.alt) && (
        <figcaption className="mt-2 text-[0.98rem] italic leading-snug text-muted-foreground">{image.caption ?? image.alt}</figcaption>
      )}
    </figure>
  );
}
