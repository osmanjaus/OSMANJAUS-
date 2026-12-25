import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { EyeIcon, FeatherIcon, LogOutIcon, PlusIcon } from "@/components/site/Icons";
import { originFrom, pageHead } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { writerAccessQuery } from "@/lib/writer";

export const Route = createFileRoute("/_authenticated/dashboard")({
  staticData: { sitemap: false },
  head: ({ matches }) =>
    pageHead({ origin: originFrom(matches), path: "/dashboard", title: "Writer's Desk", description: `Write, edit and publish pieces for ${SITE.name}.`, noindex: true }),
  component: DashboardLayout,
});

function DashboardLayout() {
  const { user } = Route.useRouteContext();
  const access = useQuery(writerAccessQuery(user.id));
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <main id="main" className="bg-hero min-h-[70vh]">
      <div className="container-editorial max-w-[90rem] py-8 sm:py-10">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-primary-foreground dark:text-background">
              <FeatherIcon className="h-6 w-6" />
            </span>
            <div>
              <p className="kicker text-[0.72rem] text-brand">{SITE.name}</p>
              <h1 className="font-display text-3xl leading-tight sm:text-4xl">Writer's <em className="text-brand">Desk</em></h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden max-w-[16rem] truncate text-base text-muted-foreground md:inline" title={user.email}>{user.email}</span>
            {access.data && (
              <Button asChild variant="editorial" className="h-10 rounded-full px-5 text-base">
                <Link to="/dashboard/new"><PlusIcon /> New piece</Link>
              </Button>
            )}
            <Link to="/" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-base hover:border-brand hover:text-brand">
              <EyeIcon className="h-4 w-4" /> View site
            </Link>
            <button type="button" onClick={() => void signOut()} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-base hover:border-brand hover:text-brand">
              <LogOutIcon className="h-4 w-4" /> Sign out
            </button>
          </div>
        </header>

        <div className="mt-6">
          {access.isPending ? (
            <p className="py-16 text-center text-lg text-muted-foreground" role="status">Opening your desk…</p>
          ) : access.isError ? (
            <p className="py-16 text-center text-lg text-destructive" role="alert">We couldn't check your writer access. Refresh the page to try again.</p>
          ) : !access.data ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-8 text-center">
              <h2 className="font-display text-2xl">This account can't publish yet</h2>
              <p className="mt-3 text-lg text-foreground/85">
                You're signed in as <strong>{user.email}</strong>. Writer access is given to the editor's account, {SITE.email}. Sign in with that address, or confirm it from the email we sent.
              </p>
              <Button variant="editorialOutline" size="pill" className="mt-6" onClick={() => void signOut()}>Use a different account</Button>
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </div>
    </main>
  );
}
