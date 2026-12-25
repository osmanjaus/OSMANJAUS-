import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { POST_COLUMNS, rowToPost, sortPosts, type Post } from "@/content/posts";
import { seedPostRows } from "@/content/seed-posts";

const bundledPosts = sortPosts(seedPostRows.map(rowToPost).filter((post): post is Post => post !== null));

/**
 * Reads published posts with the publishable key (RLS: published and not in the future).
 * A bundled public snapshot keeps the publication available when the optional database is
 * unconfigured, empty, or unreachable. Server-only: call from server functions or routes.
 */
export async function fetchPublishedPosts(): Promise<Post[]> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return [...bundledPosts];
  try {
    const sb = createClient<Database>(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data, error } = await sb
      .from("posts")
      .select(POST_COLUMNS)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(1000);
    if (error) {
      console.warn("Published-post API unavailable; serving bundled content.");
      return [...bundledPosts];
    }
    const livePosts = sortPosts((data ?? []).map(rowToPost).filter((post): post is Post => post !== null));
    return livePosts.length ? livePosts : [...bundledPosts];
  } catch {
    console.warn("Published-post API unavailable; serving bundled content.");
    return [...bundledPosts];
  }
}
