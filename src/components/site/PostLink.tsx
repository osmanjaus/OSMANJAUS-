import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { Post } from "@/content/types";

type Props = {
  post: Pick<Post, "section" | "slug">;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  tabIndex?: number;
  "aria-label"?: string;
};

/** Type-safe link to any post, whichever section it lives in. */
export function PostLink({ post, children, ...rest }: Props) {
  const params = { slug: post.slug };
  switch (post.section) {
    case "stories":
      return <Link to="/stories/$slug" params={params} {...rest}>{children}</Link>;
    case "poetry":
      return <Link to="/poetry/$slug" params={params} {...rest}>{children}</Link>;
    case "journal":
      return <Link to="/journal/$slug" params={params} {...rest}>{children}</Link>;
    case "articles":
      return <Link to="/articles/$slug" params={params} {...rest}>{children}</Link>;
  }
}
