import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { IMAGE_BUCKET, resolveImageSrc } from "@/content/body";
import { hasSupabaseClientConfig } from "@/lib/supabase-config";
import type { PostInput } from "./post-schema";

// Browser-side data access for the writer dashboard. Row-level security in the database
// is the real gate: only accounts with the writer (admin) role can see drafts or save.

export type WriterPost = Database["public"]["Tables"]["posts"]["Row"];

export const sessionQuery = queryOptions({
  queryKey: ["auth", "session"] as const,
  queryFn: async () => {
    if (!hasSupabaseClientConfig()) return null;
    const { data } = await supabase.auth.getSession();
    const u = data.session?.user;
    return u ? { id: u.id, email: u.email ?? "" } : null;
  },
  staleTime: Infinity,
});

export const writerAccessQuery = (userId: string) =>
  queryOptions({
    queryKey: ["writer", "access", userId] as const,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw new Error("Could not check writer access");
      return data === true;
    },
    staleTime: 5 * 60_000,
  });

const LIST_COLUMNS = "id, slug, section, category, title, dek, status, featured, image_url, image_alt, published_at, updated_at";
export type WriterListItem = Pick<WriterPost, "id" | "slug" | "section" | "category" | "title" | "dek" | "status" | "featured" | "image_url" | "image_alt" | "published_at" | "updated_at">;

export const writerPostsQuery = queryOptions({
  queryKey: ["writer", "posts"] as const,
  queryFn: async (): Promise<WriterListItem[]> => {
    const { data, error } = await supabase.from("posts").select(LIST_COLUMNS).order("updated_at", { ascending: false }).limit(1000);
    if (error) throw new Error("Could not load your pieces");
    return data ?? [];
  },
});

export const writerPostQuery = (id: string) =>
  queryOptions({
    queryKey: ["writer", "post", id] as const,
    queryFn: async (): Promise<WriterPost | null> => {
      const { data, error } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error("Could not load this piece");
      return data;
    },
  });

export class SlugTakenError extends Error {}

export async function savePost(input: PostInput, id?: string): Promise<string> {
  const row = { ...input, image_url: input.image_url || null };
  if (id) {
    const { error } = await supabase.from("posts").update(row).eq("id", id);
    if (error) throw error.code === "23505" ? new SlugTakenError() : new Error("Could not save. Please try again.");
    return id;
  }
  const { data: u } = await supabase.auth.getUser();
  const { data, error } = await supabase.from("posts").insert({ ...row, author_id: u.user?.id ?? null }).select("id").single();
  if (error || !data) throw error?.code === "23505" ? new SlugTakenError() : new Error("Could not save. Please try again.");
  return data.id;
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw new Error("Could not delete this piece.");
}

/** Uploads a picture to the article image store and returns its storage path. */
export async function uploadImage(file: File): Promise<string> {
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const base = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "image";
  const now = new Date();
  const path = `uploads/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID().slice(0, 8)}-${base}.${ext}`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error("The picture could not be uploaded. Please try again.");
  return path;
}

const publicPrefix = () => {
  const base = ((import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? "").replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${IMAGE_BUCKET}/`;
};

/** Storage path for an uploaded picture (stored value or its public address), else null. */
export function storagePathOf(value: string): string | null {
  const v = value.trim();
  if (v.startsWith(publicPrefix())) return decodeURIComponent(v.slice(publicPrefix().length));
  if (/^https?:\/\//i.test(v) || v.startsWith("/")) return null;
  return /^[\w\-./]+$/.test(v) && !v.includes("..") ? v : null;
}

const signed = new Map<string, Promise<string | null>>();

/** Address the writer's browser can show now; uploads use a short-lived private link. */
export function previewSrc(value: string): Promise<string | null> {
  const path = storagePathOf(value);
  if (!path) return Promise.resolve(resolveImageSrc(value));
  let p = signed.get(path);
  if (!p) {
    p = supabase.storage
      .from(IMAGE_BUCKET)
      .createSignedUrl(path, 3600)
      .then(({ data }) => data?.signedUrl ?? null);
    signed.set(path, p);
  }
  return p;
}
