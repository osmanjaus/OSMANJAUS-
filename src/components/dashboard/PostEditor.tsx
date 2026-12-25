import { Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BlockView } from "@/components/site/ArticleTemplate";
import { ArrowRight, EyeIcon, FeatherIcon, HeadingIcon, ImageIcon, ListIcon, PenIcon, QuoteIcon } from "@/components/site/Icons";
import { parseBody } from "@/content/body";
import { postInputSchema, parseKeywords, slugify, type PostField, type PostInput } from "@/lib/post-schema";
import { SECTIONS, SITE, type SectionKey } from "@/lib/site";
import { savePost, SlugTakenError, storagePathOf, type WriterPost } from "@/lib/writer";
import { cn } from "@/lib/utils";
import { DeleteButton } from "./DeleteButton";
import { errorClass, fieldClass, hintClass, labelClass } from "./fields";
import { ImageSource, PreviewImg, UPLOAD_NOTE } from "./ImageSource";

type Form = Omit<PostInput, "keywords" | "published_at"> & { keywords: string; published_at: string };

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

function initialForm(p?: WriterPost | null): Form {
  const section = (p?.section as SectionKey | undefined) ?? "articles";
  return {
    title: p?.title ?? "",
    slug: p?.slug ?? "",
    section,
    category: p?.category ?? SECTIONS[section].categories[0]!.slug,
    dek: p?.dek ?? "",
    description: p?.description ?? "",
    body: p?.body ?? "",
    keywords: (p?.keywords ?? []).join(", "),
    image_url: p?.image_url ?? null,
    image_alt: p?.image_alt ?? "",
    image_caption: p?.image_caption ?? "",
    featured: p?.featured ?? false,
    status: p?.status === "published" ? "published" : "draft",
    published_at: toLocalInput(p?.published_at ?? new Date().toISOString()),
  };
}

const card = "rounded-2xl border border-border bg-card p-5 sm:p-6";
const cardTitle = "kicker text-[0.72rem] text-brand";

export function PostEditor({ post }: { post?: WriterPost | null }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState<Form>(() => initialForm(post));
  const [saved, setSaved] = useState(() => JSON.stringify(initialForm(post)));
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [errors, setErrors] = useState<Partial<Record<PostField, string | undefined>>>({});
  const [busy, setBusy] = useState<"draft" | "published" | null>(null);
  const [view, setView] = useState<"write" | "preview">("write");
  const [imgDialog, setImgDialog] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const dirty = JSON.stringify(form) !== saved;
  const wasPublished = post?.status === "published";

  useBlocker({ shouldBlockFn: () => dirty && !window.confirm("You have unsaved changes. Leave without saving?"), enableBeforeUnload: () => dirty });

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k as PostField]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function onTitle(v: string) {
    setForm((f) => ({ ...f, title: v, ...(slugTouched ? {} : { slug: slugify(v) }) }));
    setErrors((e) => ({ ...e, title: undefined, slug: undefined }));
  }

  function onSection(s: SectionKey) {
    setForm((f) => ({ ...f, section: s, category: SECTIONS[s].categories.some((c) => c.slug === f.category) ? f.category : SECTIONS[s].categories[0]!.slug }));
  }

  async function save(status: "draft" | "published") {
    const candidate = { ...form, status, keywords: parseKeywords(form.keywords), published_at: new Date(form.published_at).toISOString() };
    const parsed = postInputSchema.safeParse(candidate);
    if (!parsed.success) {
      const next: Partial<Record<PostField, string | undefined>> = {};
      for (const i of parsed.error.issues) {
        const k = i.path[0] as PostField;
        if (!next[k]) next[k] = i.message;
      }
      setErrors(next);
      toast.error("Please fix the highlighted fields.");
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setBusy(status);
    try {
      const id = await savePost(parsed.data, post?.id);
      const nextForm = { ...form, status };
      setForm(nextForm);
      setSaved(JSON.stringify(nextForm));
      await Promise.all([qc.invalidateQueries({ queryKey: ["writer"] }), qc.invalidateQueries({ queryKey: ["posts"] })]);
      const future = Date.parse(parsed.data.published_at) > Date.now();
      toast.success(status === "draft" ? "Draft saved." : future ? "Scheduled — it goes live on the publish date." : wasPublished ? "Changes are live." : "Published — it's live on the site.");
      if (!post) await navigate({ to: "/dashboard/edit/$id", params: { id }, replace: true, ignoreBlocker: true });
    } catch (e) {
      if (e instanceof SlugTakenError) {
        setErrors((er) => ({ ...er, slug: "Another piece in this section already uses this web address." }));
        toast.error("That web address is taken.");
      } else toast.error(e instanceof Error ? e.message : "Could not save. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  // Cmd/Ctrl+S keeps the current status.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveRef.current(form.status);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [form.status]);

  function insert(before: string, after = "", placeholder = "") {
    const el = bodyRef.current;
    const v = form.body;
    const start = el?.selectionStart ?? v.length;
    const end = el?.selectionEnd ?? v.length;
    const selected = v.slice(start, end) || placeholder;
    const lead = start > 0 && !v.slice(0, start).endsWith("\n\n") ? (v.slice(0, start).endsWith("\n") ? "\n" : "\n\n") : "";
    const text = `${lead}${before}${selected}${after}\n\n`;
    set("body", v.slice(0, start) + text + v.slice(end));
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const s = start + lead.length + before.length;
      el.setSelectionRange(s, s + selected.length);
    });
  }

  const tools = [
    { label: "Heading", Icon: HeadingIcon, run: () => insert("## ", "", "Section heading") },
    { label: "Quote", Icon: QuoteIcon, run: () => insert("> ", "", "A line worth pulling out") },
    { label: "List", Icon: ListIcon, run: () => insert("- ", "", "First point") },
    { label: "Verse", Icon: FeatherIcon, run: () => insert(":::verse\n", "\n:::", "First line of the poem\nSecond line") },
    { label: "Picture", Icon: ImageIcon, run: () => setImgDialog(true) },
  ];

  const blocks = useMemo(() => (view === "preview" ? parseBody(form.body) : []), [view, form.body]);
  const section = SECTIONS[form.section];
  const descLen = form.description.trim().length;
  const isFuture = Date.parse(form.published_at) > Date.now();
  const words = form.body.split(/\s+/).filter(Boolean).length;
  const fieldErr = (k: PostField) => errors[k] && <p id={`e-${k}-err`} className={errorClass}>{errors[k]}</p>;
  const aria = (k: PostField) => ({ "aria-invalid": !!errors[k], "aria-describedby": `e-${k}-err` });
  const statusLabel = form.status === "published" ? (isFuture ? "Scheduled" : "Published") : "Draft";

  return (
    <div className="pb-24">
      {/* Action bar */}
      <div className="sticky top-[4.5rem] z-20 -mx-4 mb-6 border-b border-border bg-background/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/dashboard" className="link-ink text-base text-muted-foreground">← All pieces</Link>
            <span className={cn("rounded-full px-3 py-0.5 text-[0.9rem] font-semibold", form.status === "published" ? "bg-success/15 text-success" : "bg-secondary text-foreground/80")}>{statusLabel}</span>
            <span className="hidden text-base text-muted-foreground sm:inline" aria-live="polite">{dirty ? "Unsaved changes" : "All changes saved"}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {post && form.status === "published" && !isFuture && !dirty && (
              <a href={`/${post.section}/${post.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-base hover:border-brand hover:text-brand">
                <EyeIcon className="h-4 w-4" /> View live
              </a>
            )}
            <Button type="button" variant="editorialOutline" className="h-10 rounded-full px-5 text-base" disabled={!!busy} onClick={() => void save("draft")}>
              {busy === "draft" ? "Saving…" : wasPublished ? "Unpublish" : "Save draft"}
            </Button>
            <Button type="button" variant="editorial" className="h-10 rounded-full px-5 text-base" disabled={!!busy} onClick={() => void save("published")}>
              {busy === "published" ? "Publishing…" : wasPublished ? "Update" : isFuture ? "Schedule" : "Publish"} <ArrowRight />
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        {/* Main column */}
        <div className="min-w-0 space-y-6">
          <div className={card}>
            <label htmlFor="e-title" className="sr-only">Title</label>
            <textarea
              id="e-title"
              rows={1}
              value={form.title}
              onChange={(e) => onTitle(e.target.value.replace(/\n/g, " "))}
              placeholder="Title of your piece"
              maxLength={200}
              {...aria("title")}
              className="w-full resize-none border-0 bg-transparent font-display text-3xl leading-tight outline-none [field-sizing:content] placeholder:text-muted-foreground/60 sm:text-4xl"
            />
            {fieldErr("title")}
            <label htmlFor="e-dek" className="sr-only">One-line summary</label>
            <textarea
              id="e-dek"
              rows={1}
              value={form.dek}
              onChange={(e) => set("dek", e.target.value.replace(/\n/g, " "))}
              placeholder="One-line summary shown on cards and under the title"
              maxLength={200}
              {...aria("dek")}
              className="mt-3 w-full resize-none border-0 bg-transparent font-display text-xl italic text-foreground/85 outline-none [field-sizing:content] placeholder:text-muted-foreground/60"
            />
            {fieldErr("dek")}
          </div>

          <div className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="grid grid-cols-2 rounded-full border border-border p-1 text-base" role="tablist" aria-label="Editor view">
                {(
                  [
                    ["write", "Write", PenIcon],
                    ["preview", "Preview", EyeIcon],
                  ] as const
                ).map(([k, label, Icon]) => (
                  <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-semibold transition ${view === k ? "bg-brand text-primary-foreground dark:text-background" : "text-foreground/75 hover:text-brand"}`}>
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </div>
              <span className="text-base text-muted-foreground">{words.toLocaleString()} words · {Math.max(1, Math.round(words / 200))} min read</span>
            </div>

            {view === "write" ? (
              <>
                <div className="mt-4 flex flex-wrap gap-1.5" role="toolbar" aria-label="Formatting">
                  {tools.map(({ label, Icon, run }) => (
                    <button key={label} type="button" onClick={run} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-base transition hover:border-brand hover:text-brand">
                      <Icon className="h-4 w-4" /> {label}
                    </button>
                  ))}
                </div>
                <label htmlFor="e-body" className="sr-only">Body</label>
                <textarea
                  id="e-body"
                  ref={bodyRef}
                  value={form.body}
                  onChange={(e) => set("body", e.target.value)}
                  rows={22}
                  placeholder={"Begin writing…\n\nLeave a blank line between paragraphs."}
                  {...aria("body")}
                  className={cn(fieldClass, "mt-3 min-h-[28rem] resize-y font-serif text-[1.2rem] leading-relaxed")}
                />
                {fieldErr("body")}
                <details className="mt-3 text-base text-muted-foreground">
                  <summary className="cursor-pointer font-semibold text-foreground/80">How formatting works</summary>
                  <ul className="mt-2 space-y-1 pl-1">
                    <li>Blank line — new paragraph (the first one gets a drop cap)</li>
                    <li><code>## Heading</code> — section heading</li>
                    <li><code>&gt; Text</code> — pull quote</li>
                    <li><code>- Item</code> — list</li>
                    <li><code>:::verse</code> … <code>:::</code> — poem lines, kept exactly as typed</li>
                    <li><code>![description](link "caption")</code> on its own line — picture</li>
                  </ul>
                </details>
              </>
            ) : (
              <article className="mt-6 rounded-xl border border-rule bg-background px-4 py-8 sm:px-8">
                <p className="kicker text-center text-brand">{section.label} · {section.categories.find((c) => c.slug === form.category)?.label}</p>
                <h2 className="mx-auto mt-3 max-w-2xl text-center font-display text-3xl leading-tight sm:text-5xl">{form.title || "Untitled"}</h2>
                {form.dek && <p className="mx-auto mt-3 max-w-xl text-center font-display text-xl italic text-foreground/80">{form.dek}</p>}
                <p className="mt-4 text-center text-base text-muted-foreground">By {SITE.author}</p>
                {form.image_url && (
                  <figure className="mt-6">
                    <PreviewImg value={form.image_url} alt={form.image_alt} className="aspect-video w-full rounded-xl" />
                    {(form.image_caption || form.image_alt) && <figcaption className="mt-2 text-[0.98rem] italic text-muted-foreground">{form.image_caption || form.image_alt}</figcaption>}
                  </figure>
                )}
                <div className={cn("prose-editorial mx-auto mt-8", blocks.every((b) => b.type === "verse") && blocks.length > 0 && "text-center")}>
                  {blocks.length === 0 && <p className="text-muted-foreground">Nothing written yet.</p>}
                  {blocks.map((b, i) =>
                    b.type === "image" ? (
                      <figure key={i} className="not-prose my-8">
                        <PreviewImg value={b.src} alt={b.alt} className="h-auto w-full rounded-xl" />
                        {b.caption && <figcaption className="mt-2 text-[0.98rem] italic text-muted-foreground">{b.caption}</figcaption>}
                      </figure>
                    ) : (
                      <BlockView key={i} block={b} first={i === blocks.findIndex((x) => x.type === "p")} />
                    ),
                  )}
                </div>
              </article>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <aside className="min-w-0 space-y-6">
          <section className={card} aria-labelledby="s-pub">
            <h2 id="s-pub" className={cardTitle}>Publishing</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="e-section" className={labelClass}>Section</label>
                <select id="e-section" value={form.section} onChange={(e) => onSection(e.target.value as SectionKey)} className={fieldClass}>
                  {Object.entries(SECTIONS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="e-category" className={labelClass}>Category</label>
                <select id="e-category" value={form.category} onChange={(e) => set("category", e.target.value)} {...aria("category")} className={fieldClass}>
                  {section.categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                </select>
                {fieldErr("category")}
              </div>
              <div>
                <label htmlFor="e-date" className={labelClass}>Publish date</label>
                <input id="e-date" type="datetime-local" value={form.published_at} onChange={(e) => set("published_at", e.target.value)} {...aria("published_at")} className={fieldClass} />
                {fieldErr("published_at")}
                <p className={hintClass}>{isFuture ? "In the future — it goes live automatically then." : "Pick a future date to schedule."}</p>
              </div>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
                <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} className="mt-1 h-5 w-5 accent-brand" />
                <span>
                  <span className="block text-lg font-semibold">Show on homepage</span>
                  <span className="block text-base text-muted-foreground">Featured Stories (Stories) or Our Articles (Articles) rows.</span>
                </span>
              </label>
            </div>
          </section>

          <section className={card} aria-labelledby="s-img">
            <h2 id="s-img" className={cardTitle}>Featured picture</h2>
            <p className={hintClass}>Optional. Shown at the top of the piece and on cards.</p>
            <div className="mt-4">
              <ImageSource value={form.image_url} onChange={(v) => set("image_url", v)} alt={form.image_alt} />
              {fieldErr("image_url")}
            </div>
            {form.image_url && (
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="e-alt" className={labelClass}>Describe the picture</label>
                  <input id="e-alt" value={form.image_alt} onChange={(e) => set("image_alt", e.target.value)} maxLength={300} placeholder="e.g. A letter on a wooden desk at dusk" {...aria("image_alt")} className={fieldClass} />
                  {fieldErr("image_alt") ?? <p className={hintClass}>Read aloud to blind readers and used by Google Images.</p>}
                </div>
                <div>
                  <label htmlFor="e-cap" className={labelClass}>Caption <span className="font-normal text-muted-foreground">(optional)</span></label>
                  <input id="e-cap" value={form.image_caption} onChange={(e) => set("image_caption", e.target.value)} maxLength={300} {...aria("image_caption")} className={fieldClass} />
                </div>
              </div>
            )}
          </section>

          <section className={card} aria-labelledby="s-seo">
            <h2 id="s-seo" className={cardTitle}>Search &amp; sharing</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="e-slug" className={labelClass}>Web address</label>
                <div className="mt-1 flex items-center overflow-hidden rounded-xl border border-input bg-card focus-within:border-brand focus-within:ring-2 focus-within:ring-ring/30">
                  <span className="shrink-0 pl-3 text-base text-muted-foreground">/{form.section}/</span>
                  <input
                    id="e-slug"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value.toLowerCase().replace(/\s+/g, "-"));
                    }}
                    {...aria("slug")}
                    className="min-w-0 flex-1 bg-transparent py-3 pr-3 text-lg outline-none"
                  />
                </div>
                {fieldErr("slug") ?? (wasPublished && form.slug !== post?.slug ? <p className="mt-1 text-base text-destructive">Changing this breaks links people have already shared.</p> : null)}
              </div>
              <div>
                <label htmlFor="e-desc" className={labelClass}>Search description</label>
                <textarea id="e-desc" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={320} {...aria("description")} className={fieldClass} placeholder="What Google shows under the title." />
                {fieldErr("description") ?? (
                  <p className={cn(hintClass, descLen > 160 && "text-destructive", descLen >= 120 && descLen <= 160 && "text-success")}>
                    {descLen} characters · aim for 120–160{descLen === 0 ? " (the summary is used if empty)" : ""}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="e-kw" className={labelClass}>Topics</label>
                <input id="e-kw" value={form.keywords} onChange={(e) => set("keywords", e.target.value)} placeholder="love, healing, letters" {...aria("keywords")} className={fieldClass} />
                {fieldErr("keywords") ?? <p className={hintClass}>Separate with commas. Shown as tags and used for search.</p>}
              </div>
              <div className="rounded-xl border border-border bg-background p-4" aria-label="Google preview">
                <p className="text-[0.85rem] text-muted-foreground">Google preview</p>
                <p className="mt-1 truncate text-[0.95rem] text-foreground/70">osmanjaus › {form.section} › {form.slug || "…"}</p>
                <p className="mt-0.5 line-clamp-2 font-display text-xl leading-snug text-brand">{form.title || "Title of your piece"} | {SITE.name}</p>
                <p className="mt-1 line-clamp-2 text-base text-foreground/80">{form.description || form.dek || "Your search description appears here."}</p>
              </div>
            </div>
          </section>

          {post && (
            <div className="flex justify-end">
              <DeleteButton id={post.id} title={post.title} onDeleted={() => void navigate({ to: "/dashboard", ignoreBlocker: true })} />
            </div>
          )}
        </aside>
      </div>

      <InsertImageDialog
        open={imgDialog}
        onOpenChange={setImgDialog}
        onInsert={(markup) => {
          setImgDialog(false);
          insert(markup);
        }}
      />
    </div>
  );
}

function InsertImageDialog({ open, onOpenChange, onInsert }: { open: boolean; onOpenChange: (v: boolean) => void; onInsert: (markup: string) => void }) {
  const [src, setSrc] = useState<string | null>(null);
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (open) {
      setSrc(null);
      setAlt("");
      setCaption("");
      setError("");
    }
  }, [open]);
  const clean = (s: string) => s.replace(/[\]\n"]/g, "").trim();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Add a picture</DialogTitle>
          <DialogDescription className="text-base">It's placed where your cursor is in the text.</DialogDescription>
        </DialogHeader>
        <ImageSource value={src} onChange={setSrc} alt={alt} />
        {src && (
          <div className="space-y-3">
            <div>
              <label htmlFor="d-alt" className={labelClass}>Describe the picture</label>
              <input id="d-alt" value={alt} onChange={(e) => { setAlt(e.target.value); setError(""); }} maxLength={300} aria-invalid={!!error} className={fieldClass} />
              {error && <p className={errorClass}>{error}</p>}
            </div>
            <div>
              <label htmlFor="d-cap" className={labelClass}>Caption <span className="font-normal text-muted-foreground">(optional)</span></label>
              <input id="d-cap" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} className={fieldClass} />
            </div>
            {storagePathOf(src) && <p className="text-[0.95rem] text-muted-foreground">{UPLOAD_NOTE}</p>}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="editorialOutline" className="h-10 rounded-full px-5 text-base" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            type="button"
            variant="editorial"
            className="h-10 rounded-full px-5 text-base"
            disabled={!src}
            onClick={() => {
              if (!src) return;
              if (!clean(alt)) return setError("Describe the picture for readers who can't see it.");
              onInsert(`![${clean(alt)}](${src}${clean(caption) ? ` "${clean(caption)}"` : ""})`);
            }}
          >
            Insert picture
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
