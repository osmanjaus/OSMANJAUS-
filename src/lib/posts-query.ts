import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import type { Post } from "@/content/posts";
import { listPublishedPosts } from "./posts.functions";

export const postsQuery = queryOptions({
  queryKey: ["posts", "published"] as const,
  queryFn: (): Promise<Post[]> => listPublishedPosts(),
  staleTime: 60_000,
});

/** All published posts; the route loader must have primed `postsQuery`. */
export const usePosts = () => useSuspenseQuery(postsQuery).data;

/** Non-suspending variant for chrome (search dialog) that may render before data. */
export const usePostsMaybe = () => useQuery(postsQuery).data ?? [];
