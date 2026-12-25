import { describe, expect, it } from "vitest";
import { imageFileProblem, imageLinkProblem, postInputSchema, slugify, type PostInput } from "@/lib/post-schema";

const base: PostInput = {
  title: "The Letter I Never Sent",
  slug: "the-letter-i-never-sent",
  section: "stories",
  category: "love",
  dek: "Some words wait for years.",
  description: "",
  body: "First paragraph.",
  keywords: [],
  image_url: null,
  image_alt: "",
  image_caption: "",
  featured: false,
  status: "published",
  published_at: "2026-11-13T09:00:00.000Z",
};

const issuesFor = (v: Partial<PostInput>) => {
  const r = postInputSchema.safeParse({ ...base, ...v });
  return r.success ? [] : r.error.issues.map((i) => i.path[0]);
};

describe("writer dashboard rules", () => {
  it("builds web addresses from titles", () => {
    expect(slugify("When Love Feels Like a Dream!")).toBe("when-love-feels-like-a-dream");
    expect(slugify("Café & Letters — Part 2")).toBe("cafe-and-letters-part-2");
  });

  it("accepts only picture files up to 10 MB", () => {
    expect(imageFileProblem({ type: "image/jpeg", size: 10 * 1024 * 1024 })).toBeNull();
    expect(imageFileProblem({ type: "image/jpeg", size: 10 * 1024 * 1024 + 1 })).not.toBeNull();
    expect(imageFileProblem({ type: "application/pdf", size: 1000 })).not.toBeNull();
  });

  it("accepts only full https/http picture links", () => {
    expect(imageLinkProblem("https://example.com/cover.jpg")).toBeNull();
    expect(imageLinkProblem("javascript:alert(1)")).not.toBeNull();
    expect(imageLinkProblem("example.com/cover.jpg")).not.toBeNull();
  });

  it("requires a picture description when a featured picture is set", () => {
    expect(issuesFor({ image_url: "https://example.com/a.jpg" })).toContain("image_alt");
    expect(issuesFor({ image_url: "https://example.com/a.jpg", image_alt: "A letter" })).toEqual([]);
  });

  it("won't publish an empty piece, but saves it as a draft", () => {
    expect(issuesFor({ body: "  " })).toContain("body");
    expect(issuesFor({ body: "", status: "draft" })).toEqual([]);
  });

  it("keeps the category inside the chosen section", () => {
    expect(issuesFor({ section: "journal", category: "love" })).toContain("category");
  });
});
