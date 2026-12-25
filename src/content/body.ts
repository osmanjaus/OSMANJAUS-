import type { Block } from "./types";

/**
 * Writer markup used by the dashboard editor and stored in the database.
 *
 *   Blank line          → new paragraph
 *   ## Heading          → section heading
 *   > Quote             → pull quote
 *   - Item              → list
 *   ![alt](url "caption") on its own line → image
 *   :::verse … :::      → poem / verse (keeps line breaks and stanzas)
 */

export const IMAGE_BUCKET = "article-images";

const IMG = /^!\[([^\]]*)\]\(\s*(\S+?)(?:\s+"([^"]*)")?\s*\)$/;

/** Only http(s), same-origin paths and storage paths are allowed as image sources. */
export function resolveImageSrc(value: string | null | undefined): string | null {
  const v = (value ?? "").trim();
  if (!v) return null;
  const legacyAsset = v.match(/^\/__l5e\/assets-v1\/[A-Za-z0-9-]+\/([^/]+\.(?:jpe?g|png|webp|avif))$/i);
  if (legacyAsset) return `/article-pictures/${encodeURIComponent(legacyAsset[1]!)}`;
  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
    } catch {
      return null;
    }
  }
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  // A path inside the image bucket, e.g. "uploads/2026/cover.jpg".
  if (/^[\w\-./]+$/.test(v) && !v.includes("..")) {
    const base = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? "";
    if (!base) return null;
    return `${base.replace(/\/$/, "")}/storage/v1/object/public/${IMAGE_BUCKET}/${v.split("/").map(encodeURIComponent).join("/")}`;
  }
  return null;
}

export function parseBody(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ").trim() });
    para = [];
  };
  let i = 0;
  while (i < lines.length) {
    const t = lines[i]!.trim();
    if (!t) {
      flush();
      i++;
      continue;
    }
    if (/^:::\s*verse\s*$/i.test(t)) {
      flush();
      const buf: string[] = [];
      i++;
      while (i < lines.length && lines[i]!.trim() !== ":::") buf.push(lines[i++]!.trimEnd());
      i++;
      const text = buf.join("\n").replace(/^\n+|\n+$/g, "");
      if (text) blocks.push({ type: "verse", text });
      continue;
    }
    if (/^#{1,3}\s+/.test(t)) {
      flush();
      blocks.push({ type: "h2", text: t.replace(/^#+\s+/, "") });
      i++;
      continue;
    }
    const img = t.match(IMG);
    if (img) {
      flush();
      const src = resolveImageSrc(img[2]);
      if (src) blocks.push({ type: "image", src, alt: img[1]?.trim() ?? "", ...(img[3]?.trim() ? { caption: img[3].trim() } : {}) });
      i++;
      continue;
    }
    if (t.startsWith(">")) {
      flush();
      const buf: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith(">")) buf.push(lines[i++]!.trim().replace(/^>\s?/, ""));
      blocks.push({ type: "quote", text: buf.join(" ").trim() });
      continue;
    }
    if (/^[-*]\s+/.test(t)) {
      flush();
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i]!.trim())) items.push(lines[i++]!.trim().replace(/^[-*]\s+/, ""));
      blocks.push({ type: "list", items });
      continue;
    }
    para.push(t);
    i++;
  }
  flush();
  return blocks;
}

export function serializeBody(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "p":
          return b.text;
        case "h2":
          return `## ${b.text}`;
        case "quote":
          return `> ${b.text}`;
        case "verse":
          return `:::verse\n${b.text}\n:::`;
        case "list":
          return b.items.map((i) => `- ${i}`).join("\n");
        case "image":
          return `![${b.alt}](${b.src}${b.caption ? ` "${b.caption.replace(/"/g, "'")}"` : ""})`;
      }
    })
    .join("\n\n");
}
