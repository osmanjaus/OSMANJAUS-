import { createServerFn } from "@tanstack/react-start";
import { fetchPublishedPosts } from "./posts-db";

/** Public: every published piece, newest first. */
export const listPublishedPosts = createServerFn({ method: "GET" }).handler(async () => fetchPublishedPosts());
