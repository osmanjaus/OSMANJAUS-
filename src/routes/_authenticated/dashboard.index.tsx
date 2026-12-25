import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { EyeIcon, ImageIcon, PenIcon, PlusIcon, SearchIcon } from "@/components/site/Icons";
import { DeleteButton } from "@/components/dashboard/DeleteButton";
import { PreviewImg } from "@/components/dashboard/ImageSource";
import { formatDate } from "@/content/posts";
import { SECTIONS, type SectionKey } from "@/lib/site";
import { writerPostsQuery, type WriterListItem } from "@/lib/writer";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(writerPostsQuery),
  component: DashboardHome,
});

type Filter = "all" | "published" | "scheduled" | "draft";

const stateOf = (p: WriterListItem, now: number): Exclude<Filter, "all"> =>
  p.status !== "published" ? "draft" : Date.parse(p.published_at) > now ? "scheduled" : "published";

const STATE_LABEL = { published: "Published", scheduled: "Scheduled", draft: "Draft" } as const;
const STATE_TONE = { published: "bg-success/15 text-success", scheduled: "bg-brand/10 text-brand", draft: "bg-secondary text-foreground/80" } as const;

function DashboardHome() {
  const { data: posts } = useSuspenseQuery(writerPostsQuery);
  const [filter, setFilter] = useState<Filter>("all");
  const [section, setSection] = useState<SectionKey | "all">("all");
  const [q, setQ] = useState("");
  const now = Date.now();

  const counts = useMemo(() => {
    const c = { all: posts.length, published: 0, scheduled: 0, draft: 0 };
    for (const p of posts) c[stateOf(p, now)]++;
    return c;
  }, [posts, now]);

  const shown = posts.filter(
    (p) =>
      (filter === "all" || stateOf(p, now) === filter) &&
      (section === "all" || p.section === section) &&
      (!q.trim() || `${p.title} ${p.dek}`.toLowerCase().includes(q.trim().toLowerCase())),
  );

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["all", "published", "scheduled", "draft"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            aria-pressed={filter === k}
            className={cn("rounded-2xl border p-4 text-left transition", filter === k ? "border-brand bg-card shadow-soft" : "border-border bg-card/60 hover:border-brand/50")}
          >
            <span className="block font-display text-3xl text-brand">{counts[k]}</span>
            <span className="block text-base text-foreground/80">{k === "all" ? "All pieces" : STATE_LABEL[k]}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search your pieces</span>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your pieces" className="h-11 w-full rounded-full border border-input bg-card pl-9 pr-4 text-lg outline-none focus:border-brand focus:ring-2 focus:ring-ring/30" />
        </label>
        <label className="sm:w-56">
          <span className="sr-only">Section</span>
          <select value={section} onChange={(e) => setSection(e.target.value as SectionKey | "all")} className="h-11 w-full rounded-full border border-input bg-card px-4 text-lg outline-none focus:border-brand">
            <option value="all">All sections</option>
            {Object.entries(SECTIONS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-2xl">{posts.length === 0 ? "Your desk is empty" : "Nothing matches"}</p>
          <p className="mt-2 text-lg text-muted-foreground">{posts.length === 0 ? "Start your first piece — it stays a draft until you publish." : "Try another filter or search."}</p>
          <Link to="/dashboard/new" className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-lg font-semibold text-primary-foreground dark:text-background">
            <PlusIcon className="h-4 w-4" /> New piece
          </Link>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {shown.map((p) => {
            const st = stateOf(p, now);
            const sec = SECTIONS[p.section as SectionKey];
            return (
              <li key={p.id} className="flex items-center gap-4 p-3 sm:p-4">
                <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border sm:block">
                  {p.image_url ? (
                    <PreviewImg value={p.image_url} alt="" className="h-full w-full" />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-secondary text-muted-foreground"><ImageIcon className="h-5 w-5" /></div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[0.9rem]">
                    <span className={cn("rounded-full px-2.5 py-0.5 font-semibold", STATE_TONE[st])}>{STATE_LABEL[st]}</span>
                    <span className="kicker text-[0.68rem] text-brand">{sec?.label ?? p.section}</span>
                    {p.featured && <span className="text-muted-foreground">· On homepage</span>}
                  </div>
                  <Link to="/dashboard/edit/$id" params={{ id: p.id }} className="link-ink mt-1 block truncate font-display text-xl sm:text-2xl">
                    {p.title}
                  </Link>
                  <p className="truncate text-base text-muted-foreground">
                    {st === "draft" ? `Edited ${formatDate(p.updated_at, "short")}` : `${st === "scheduled" ? "Goes live" : "Published"} ${formatDate(p.published_at, "short")}`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {st === "published" && (
                    <a href={`/${p.section}/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`View “${p.title}” on the site`} className="hidden h-9 w-9 place-items-center rounded-full border border-border transition hover:border-brand hover:text-brand sm:grid">
                      <EyeIcon className="h-4 w-4" />
                    </a>
                  )}
                  <Link to="/dashboard/edit/$id" params={{ id: p.id }} aria-label={`Edit “${p.title}”`} className="grid h-9 w-9 place-items-center rounded-full border border-border transition hover:border-brand hover:text-brand">
                    <PenIcon className="h-4 w-4" />
                  </Link>
                  <DeleteButton id={p.id} title={p.title} compact />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
