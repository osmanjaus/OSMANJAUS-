import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { rowToPost } from "@/content/posts";
import { seedPostRows } from "@/content/seed-posts";
import { fetchPublishedPosts } from "@/lib/posts-db";
import { hasSupabaseClientConfig } from "@/lib/supabase-config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("bundled published content", () => {
  it("contains the 16 published pieces across all four sections", () => {
    const posts = seedPostRows.map(rowToPost).filter((post) => post !== null);
    expect(posts).toHaveLength(16);
    expect(new Set(posts.map((post) => post.section))).toEqual(new Set(["stories", "poetry", "journal", "articles"]));
  });

  it("resolves all seeded cover images to bundled public files", () => {
    const posts = seedPostRows.map(rowToPost).filter((post) => post !== null);
    expect(posts.every((post) => post.image?.src.startsWith("/article-pictures/") === true)).toBe(true);
    expect(
      posts.every((post) => post.image && existsSync(resolve(process.cwd(), "public", post.image.src.slice(1)))),
    ).toBe(true);
  });

  it("serves the bundled snapshot when Supabase credentials are missing", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    await expect(fetchPublishedPosts()).resolves.toHaveLength(16);
  });

  it("keeps optional browser auth disabled when its public credentials are missing", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    expect(hasSupabaseClientConfig()).toBe(false);
  });
});
