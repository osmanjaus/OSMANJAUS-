import { z } from "zod";
import { resolveImageSrc } from "@/content/body";
import { SECTIONS, type SectionKey } from "@/lib/site";

// Rules for what a writer may save from the dashboard. Pure, so tests can check them.

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "When Love Feels Like a Dream!" → "when-love-feels-like-a-dream" */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"] as const;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** Returns a reader-friendly problem with a picture file, or null when it can be uploaded. */
export function imageFileProblem(file: { type: string; size: number }): string | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return "Choose a JPG, PNG, WebP, GIF or AVIF picture.";
  if (file.size > MAX_IMAGE_BYTES) return "That picture is larger than 10 MB. Choose a smaller one.";
  return null;
}

/** A pasted picture link must be a full web address. */
export function imageLinkProblem(link: string): string | null {
  const v = link.trim();
  if (!v) return "Paste a link to a picture.";
  if (!/^https?:\/\//i.test(v) || !resolveImageSrc(v)) return "Use a full link that starts with https://";
  return null;
}

const SECTION_KEYS = Object.keys(SECTIONS) as [SectionKey, ...SectionKey[]];

export const postInputSchema = z
  .object({
    title: z.string().trim().min(1, "Add a title.").max(200, "Keep the title under 200 characters."),
    slug: z
      .string()
      .trim()
      .min(1, "Add a web address.")
      .max(100, "Keep the web address under 100 characters.")
      .regex(SLUG_RE, "Use lowercase letters, numbers and single hyphens only."),
    section: z.enum(SECTION_KEYS),
    category: z.string().min(1, "Choose a category."),
    dek: z.string().trim().max(200, "Keep the summary under 200 characters."),
    description: z.string().trim().max(320, "Keep the search description under 320 characters."),
    body: z.string().max(200_000, "This piece is too long to save."),
    keywords: z.array(z.string().trim().min(1).max(60, "Keep each topic under 60 characters.")).max(15, "Use 15 topics or fewer."),
    image_url: z.string().trim().max(2000).nullable(),
    image_alt: z.string().trim().max(300, "Keep the picture description under 300 characters."),
    image_caption: z.string().trim().max(300, "Keep the caption under 300 characters."),
    featured: z.boolean(),
    status: z.enum(["draft", "published"]),
    published_at: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Choose a valid publish date."),
  })
  .superRefine((v, ctx) => {
    if (!SECTIONS[v.section].categories.some((c) => c.slug === v.category)) {
      ctx.addIssue({ code: "custom", path: ["category"], message: "Choose a category from this section." });
    }
    if (v.image_url) {
      if (!resolveImageSrc(v.image_url)) ctx.addIssue({ code: "custom", path: ["image_url"], message: "That picture link can't be used." });
      if (!v.image_alt) ctx.addIssue({ code: "custom", path: ["image_alt"], message: "Describe the picture for readers who can't see it." });
    }
    if (v.status === "published") {
      if (!v.body.trim()) ctx.addIssue({ code: "custom", path: ["body"], message: "Write the piece before publishing it." });
      if (!v.dek) ctx.addIssue({ code: "custom", path: ["dek"], message: "Add a one-line summary before publishing." });
    }
  });

export type PostInput = z.infer<typeof postInputSchema>;
export type PostField = keyof PostInput;

export function parseKeywords(raw: string): string[] {
  const seen = new Set<string>();
  return raw
    .split(",")
    .map((k) => k.trim().replace(/\s+/g, " "))
    .filter((k) => k && !seen.has(k.toLowerCase()) && seen.add(k.toLowerCase()));
}
