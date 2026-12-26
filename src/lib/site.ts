// Single source of truth for the publication's identity, navigation and public origin.

/**
 * Public origin of the live site, e.g. "https://your-domain.example".
 * Sitemaps and the RSS feed stay switched off (503) until this is set, so they never
 * advertise a preview address to search engines.
 */
export const SITE_URL = "https://osmanjaus.vercel.app";

/**
 * Google Search Console ownership token (the content value only, e.g. "abc123XYZ_-...").
 * Set via the VITE_GOOGLE_SITE_VERIFICATION environment variable in Vercel
 * (Production + Preview), then redeploy. When set, the root route emits
 * <meta name="google-site-verification" content="..."> on every page so the
 * "URL prefix" property for https://osmanjaus.vercel.app can be verified.
 * Leave empty to emit nothing. Get the token from Search Console:
 * Add property → URL prefix → https://osmanjaus.vercel.app → HTML tag method.
 */
export const GOOGLE_SITE_VERIFICATION =
  (import.meta.env["VITE_GOOGLE_SITE_VERIFICATION"] as string | undefined)?.trim() ?? "";

export const SITE = {
  name: "Osmanjaus",
  logo: "Osmanjaus",
  alternateName: "Osmanjaus",
  tagline: "Words that heal. Stories that live forever.",
  motto: ["Write", "Reflect", "Inspire"],
  description:
    "Osmanjaus is an independent literary publication of love stories, poetry, journal entries and thoughtful articles on writing, healing and a meaningful life.",
  email: "osmanjaus@gmail.com",
  founder: "Usman Jabbar",
  founderTitle: "Founder & Editor",
  author: "Osmanjaus",
  language: "en",
  locale: "en_US",
  twitter: "@osmanjaus",
} as const;

export type SectionKey = "stories" | "poetry" | "journal" | "articles";

export const SECTIONS: Record<
  SectionKey,
  { label: string; singular: string; path: `/${SectionKey}`; blurb: string; categories: { slug: string; label: string; note: string }[] }
> = {
  stories: {
    label: "Stories",
    singular: "Story",
    path: "/stories",
    blurb: "Short fiction and true-feeling tales about love, solitude and the hope that stays.",
    categories: [
      { slug: "love", label: "Love Stories", note: "Longing, devotion and what remains" },
      { slug: "life", label: "Life Stories", note: "Lessons from ordinary days" },
      { slug: "hope", label: "Stories of Hope", note: "For the mornings after" },
    ],
  },
  poetry: {
    label: "Poetry",
    singular: "Poem",
    path: "/poetry",
    blurb: "Verses for the heart, for dreamers, and for the quiet hours.",
    categories: [
      { slug: "love", label: "Love Poems", note: "Verses for the heart" },
      { slug: "dreamers", label: "Poems for Dreamers", note: "For those who dream more" },
      { slug: "quiet", label: "Quiet Verses", note: "Short, still and honest" },
    ],
  },
  journal: {
    label: "Journal",
    singular: "Journal entry",
    path: "/journal",
    blurb: "Notes, reflections and unfinished sentences from the writing desk.",
    categories: [{ slug: "reflections", label: "Reflections", note: "Notes from the desk" }],
  },
  articles: {
    label: "Articles",
    singular: "Article",
    path: "/articles",
    blurb: "Essays and guides on writing, healing, letting go and living with intention.",
    categories: [
      { slug: "craft", label: "Writing Craft", note: "Technique for storytellers" },
      { slug: "healing", label: "Healing", note: "Release and repair" },
      { slug: "mindset", label: "Mindset", note: "Small changes, big impact" },
      { slug: "culture", label: "Culture", note: "Reading, letters and the written word" },
    ],
  },
};

export type NavItem = {
  label: string;
  to: "/" | "/stories" | "/poetry" | "/journal" | "/articles" | "/about" | "/contact";
  section?: SectionKey;
};

export const NAV: NavItem[] = [
  { label: "Home", to: "/" },
  { label: "Stories", to: "/stories", section: "stories" },
  { label: "Poetry", to: "/poetry", section: "poetry" },
  { label: "Journal", to: "/journal" },
  { label: "Articles", to: "/articles" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

// Replace with the real profile addresses when available.
export const SOCIALS = [
  { key: "tiktok", label: "Osmanjaus on TikTok", href: "https://www.tiktok.com/@osmanjaus" },
  { key: "instagram", label: "Osmanjaus on Instagram", href: "https://www.instagram.com/osmanjaus" },
  { key: "youtube", label: "Osmanjaus on YouTube", href: "https://www.youtube.com/@osmanjaus" },
  { key: "pinterest", label: "Osmanjaus on Pinterest", href: "https://www.pinterest.com/osmanjaus" },
] as const;
