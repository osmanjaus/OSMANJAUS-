import type { SectionKey } from "@/lib/site";

/** Body building blocks used by the shared article template. */
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string }
  | { type: "verse"; text: string }
  | { type: "list"; items: string[] }
  | { type: "image"; src: string; alt: string; caption?: string | undefined };

export type PostImage = {
  /** Absolute or same-origin URL, ready for <img src>. */
  src: string;
  alt: string;
  caption?: string | undefined;
};

export type Post = {
  slug: string;
  section: SectionKey;
  /** Category slug from SECTIONS[section].categories */
  category: string;
  title: string;
  /** One-line summary shown on cards and the homepage. */
  dek: string;
  /** Meta description, ~150 characters. */
  description: string;
  /** ISO 8601. */
  publishedAt: string;
  updatedAt?: string | undefined;
  keywords: string[];
  body: Block[];
  /** Featured (cover) image, when the piece has one. */
  image?: PostImage | undefined;
  /** Shown in the homepage Featured Stories / Our Articles rows. */
  featured?: boolean | undefined;
};
