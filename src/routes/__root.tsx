import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  ScriptOnce,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { getRequestOrigin } from "@/lib/origin.functions";
import { GOOGLE_SITE_VERIFICATION, SITE, SITE_URL } from "@/lib/site";
import { abs, DEFAULT_OG_IMAGE, organizationLd, websiteLd } from "@/lib/seo";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { themeBootScript } from "@/components/site/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { hasSupabaseClientConfig } from "@/lib/supabase-config";
import { sessionQuery } from "@/lib/writer";

function NotFoundComponent() {
  return (
    <main id="main" className="bg-hero grid min-h-[60vh] place-items-center px-4 py-20 text-center">
      <div className="max-w-lg">
        <p className="kicker text-brand">Error 404</p>
        <h1 className="mt-4 font-display text-5xl sm:text-6xl">
          This page left <em className="text-brand">unwritten.</em>
        </h1>
        <p className="mt-4 text-xl text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild variant="editorial" size="pill"><Link to="/">Go home</Link></Button>
          <Button asChild variant="editorialOutline" size="pill"><Link to="/articles">Read Articles</Link></Button>
        </div>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <main id="main" className="grid min-h-[60vh] place-items-center bg-background px-4 py-20 text-center">
      <div className="max-w-md">
        <h1 className="font-display text-3xl text-foreground">This page didn't load</h1>
        <p className="mt-2 text-lg text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button variant="editorial" size="pill" onClick={() => { router.invalidate(); reset(); }}>Try again</Button>
          <Button asChild variant="editorialOutline" size="pill"><a href="/">Go home</a></Button>
        </div>
      </div>
    </main>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  loader: async () => ({
    origin: SITE_URL || (typeof window !== "undefined" ? window.location.origin : await getRequestOrigin()),
  }),
  staleTime: Infinity,
  head: ({ loaderData }) => {
    const o = loaderData?.origin ?? "";
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
        { title: `${SITE.name} — ${SITE.tagline}` },
        { name: "description", content: SITE.description },
        { name: "author", content: SITE.author },
        { name: "publisher", content: SITE.name },
        { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" },
        { name: "theme-color", content: "#520B13" },
        { name: "color-scheme", content: "light dark" },
        { property: "og:site_name", content: SITE.name },
        { property: "og:locale", content: SITE.locale },
        { property: "og:type", content: "website" },
        { property: "og:image", content: abs(o, DEFAULT_OG_IMAGE) },
        { property: "og:image:alt", content: `${SITE.name} — ${SITE.tagline}` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: abs(o, DEFAULT_OG_IMAGE) },
        { name: "twitter:site", content: SITE.twitter },
        // Google Search Console ownership verification (URL-prefix property).
        // Emitted only when VITE_GOOGLE_SITE_VERIFICATION is set in Vercel.
        ...(GOOGLE_SITE_VERIFICATION
          ? [{ name: "google-site-verification", content: GOOGLE_SITE_VERIFICATION }]
          : []),
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&display=swap",
        },
        { rel: "alternate", type: "application/rss+xml", title: `${SITE.name} RSS`, href: "/rss.xml" },
        { rel: "author", href: "/author/osmanjaus" },
      ],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(organizationLd(o)) },
        { type: "application/ld+json", children: JSON.stringify(websiteLd(o)) },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ScriptOnce children={themeBootScript} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // One listener for identity changes: refresh route gates and signed-in data.
  useEffect(() => {
    if (!hasSupabaseClientConfig()) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event === "SIGNED_OUT") queryClient.setQueryData(sessionQuery.queryKey, null);
      else void queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <SiteHeader />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <SiteFooter />
      <Toaster position="bottom-center" richColors closeButton />
    </QueryClientProvider>
  );
}
