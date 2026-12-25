<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Posts live in the database `posts` table (body in the writer markup parsed by `src/content/body.ts`); public pages read them through `postsQuery` / `fetchPublishedPosts()` and derive every page, listing, search entry, sitemap, RSS item and JSON-LD from that list, so never add per-post routes or hard-coded content.
- Writers publish from `/dashboard` (under `src/routes/_authenticated/`), which talks to the database from the browser via `src/lib/writer.ts`; row-level security plus the `has_role(..., 'admin')` check is the only write gate, so keep every post/storage write policy role-checked.
- Save rules for posts live in `src/lib/post-schema.ts` (tested in `src/test/writer.test.ts`) so the editor and tests share one definition.
- All posts render through `src/components/site/ArticleTemplate.tsx`, and section listings through `SectionIndex.tsx`, to keep editorial layout consistent.
- Per-route head tags come from `pageHead()` / `postHead()` / `sectionHead()` in `src/lib/`; never hand-write meta arrays in routes, so canonical, OG and schema stay uniform.
- Public origin for sitemaps/RSS is `SITE_URL` in `src/lib/site.ts`; handlers return 503 while it is empty so preview URLs are never advertised.
- Every route declares `staticData.sitemap` (enforced by `src/lib/sitemap.ts`); server/XML routes and noindex pages use `false`.
- Link to posts with `PostLink` (switches on section for typed routes) instead of building `to` strings.
- Newsletter and contact submissions are written by server functions in `src/lib/newsletter.functions.ts` using the admin client; tables have RLS on with no public policies.
