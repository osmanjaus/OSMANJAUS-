import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { categoryLabel, searchPosts } from "@/content/posts";
import { usePostsMaybe } from "@/lib/posts-query";
import { SECTIONS } from "@/lib/site";
import { ArrowRight, CloseIcon, SearchIcon } from "./Icons";
import { PostLink } from "./PostLink";

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const posts = usePostsMaybe();
  const results = useMemo(() => searchPosts(posts, q, 6), [posts, q]);

  const submit = (e?: { preventDefault(): void }) => {
    e?.preventDefault();
    const query = q.trim().slice(0, 100);
    if (!query) return;
    onOpenChange(false);
    navigate({ to: "/search", search: { q: query } });
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setQ(""); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-chrome-deep/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content className="fixed left-1/2 top-[10vh] z-50 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-border bg-popover p-5 text-popover-foreground shadow-soft data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-4 sm:p-7">
          <DialogPrimitive.Title className="kicker text-brand">Search Osmanjaus</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Search stories, poetry, journal entries and articles.</DialogPrimitive.Description>
          <form onSubmit={submit} role="search" className="mt-3 flex items-center gap-3 border-b-2 border-brand pb-2">
            <SearchIcon className="h-6 w-6 shrink-0 text-brand" />
            <label htmlFor="site-search" className="sr-only">Search</label>
            <input
              id="site-search"
              autoFocus
              type="search"
              value={q}
              maxLength={100}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Love, hope, letting go…"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent font-display text-2xl outline-none placeholder:text-muted-foreground/70 sm:text-3xl"
            />
          </form>
          <div aria-live="polite" className="mt-4">
            {q.trim() && results.length === 0 && (
              <p className="py-4 text-muted-foreground">Nothing found for “{q.trim()}”. Try a word like love, hope or writing.</p>
            )}
            <ul className="divide-y divide-border">
              {results.map((p) => (
                <li key={`${p.section}/${p.slug}`}>
                  <PostLink
                    post={p}
                    onClick={() => onOpenChange(false)}
                    className="group flex items-center justify-between gap-4 py-3"
                  >
                    {p.image && (
                      <img src={p.image.src} alt="" width={64} height={64} loading="lazy" decoding="async" className="h-14 w-14 shrink-0 rounded-md object-cover" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg leading-snug group-hover:text-brand">{p.title}</span>
                      <span className="block text-base text-muted-foreground">{p.dek}</span>
                    </span>
                    <span className="kicker shrink-0 text-[0.7rem] text-brand">{SECTIONS[p.section].singular} · {categoryLabel(p)}</span>
                  </PostLink>
                </li>
              ))}
            </ul>
            {q.trim() && results.length > 0 && (
              <button type="button" onClick={() => submit()} className="read-more mt-3">
                See all results <ArrowRight />
              </button>
            )}
          </div>
          <DialogPrimitive.Close className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full hover:bg-muted" aria-label="Close search">
            <CloseIcon className="h-5 w-5" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
