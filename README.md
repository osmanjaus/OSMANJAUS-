# Osmanjaus

An independent literary publication for stories, poetry, journal entries, and thoughtful articles. The public byline and profile handle are **Osmanjaus** / **@osmanjaus**.

## Run locally

Requires Node.js 22+ and Bun 1.5.0 (pinned in `package.json`).

```sh
bun install --frozen-lockfile
bun run dev
```

## Checks and production build

```sh
bun run test
bun x tsc --noEmit
bun run build
```

The build script selects Nitro's Vercel preset and writes the Vercel Build Output API bundle to `.vercel/output`.

## Deploy on Vercel

Connect the `main` branch of this repository to the Vercel project. Use Bun's frozen-lockfile install, `bun run build`, and Nitro's generated Build Output API output. The canonical public origin is `https://osmanjaus.vercel.app` in `src/lib/site.ts`; RSS and sitemap routes use that origin.

## Content and optional backend

The public site bundles a snapshot of the 16 published pieces from the supplied migration and their article-cover photos under `public/article-pictures/`. Public pages continue to work if Supabase is not configured or unreachable; when the content API is available and returns published rows, those rows take precedence.

The optional browser-side writer sign-in uses `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SUPABASE_PROJECT_ID`. Dynamic server-side reads can additionally use `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. The newsletter and database-backed contact submissions require the private `SUPABASE_SERVICE_ROLE_KEY`; that key was not present in the supplied archive, so these forms report an unavailable/failed submission rather than claiming success. The contact page always provides the editor's email as an alternative. Keep the service-role key server-side only, never use a `VITE_` prefix, and never commit a real `.env` file. See `.env.example` for variable names.

The database policy and owner role are tied to `osmanjaus@gmail.com`; retain that account when configuring the writer backend.
