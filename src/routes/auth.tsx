import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { ArrowRight, FeatherIcon } from "@/components/site/Icons";
import { GoogleButton } from "@/components/dashboard/GoogleButton";
import { errorClass, fieldClass, labelClass } from "@/components/dashboard/fields";
import { emailSchema } from "@/lib/newsletter.functions";
import { originFrom, pageHead } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { hasSupabaseClientConfig } from "@/lib/supabase-config";
import { sessionQuery } from "@/lib/writer";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: ({ matches }) =>
    pageHead({ origin: originFrom(matches), path: "/auth", title: "Writer Sign In", description: `Sign in to the ${SITE.name} writer's desk to write and publish.`, noindex: true }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";
const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer.");

function AuthPage() {
  const navigate = useNavigate();
  const session = useQuery(sessionQuery);
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string | undefined; password?: string | undefined }>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (session.data) void navigate({ to: "/dashboard", replace: true });
  }, [session.data, navigate]);

  if (!hasSupabaseClientConfig()) {
    return (
      <main id="main" className="bg-hero">
        <div className="container-editorial grid min-h-[70vh] place-items-center py-14 sm:py-20">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card/95 p-6 text-center shadow-soft sm:p-9">
            <p className="kicker text-brand">{SITE.name} · Writers</p>
            <h1 className="mt-3 font-display text-3xl">Writer sign-in is unavailable</h1>
            <p className="mt-4 text-lg text-muted-foreground">
              The writer's desk is not connected right now. Please email <a className="link-ink text-brand" href="mailto:osmanjaus@gmail.com">osmanjaus@gmail.com</a> for help.
            </p>
            <p className="mt-7"><Link to="/" className="link-ink text-brand">Back to the site</Link></p>
          </div>
        </div>
      </main>
    );
  }

  const switchMode = (m: Mode) => {
    setMode(m);
    setErrors({});
    setNotice(null);
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const em = emailSchema.safeParse(email);
    const pw = mode === "forgot" ? null : passwordSchema.safeParse(password);
    const next = { email: em.success ? undefined : em.error.issues[0]?.message, password: pw && !pw.success ? pw.error.issues[0]?.message : undefined };
    setErrors(next);
    if (next.email || next.password || !em.success) return;
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: em.data, password });
        if (error) {
          setNotice({ tone: "error", text: /confirm/i.test(error.message) ? "Please confirm your email first — check your inbox for the link." : "That email and password don't match." });
          return;
        }
        await navigate({ to: "/dashboard", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: em.data, password, options: { emailRedirectTo: `${window.location.origin}/auth` } });
        if (error) {
          setNotice({ tone: "error", text: /registered|exists/i.test(error.message) ? "An account with this email already exists. Sign in instead." : "The account could not be created. Please try again." });
          return;
        }
        if (data.session) await navigate({ to: "/dashboard", replace: true });
        else setNotice({ tone: "ok", text: `Almost there — we sent a confirmation link to ${em.data}. Open it to finish signing in.` });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(em.data, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) setNotice({ tone: "error", text: "The reset email could not be sent. Please try again in a minute." });
        else setNotice({ tone: "ok", text: `If an account exists for ${em.data}, a link to set a new password is on its way.` });
      }
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setNotice(null);
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      setNotice({ tone: "error", text: "Google sign-in didn't finish. Please try again." });
      setBusy(false);
      return;
    }
    if (result.redirected) return;
    await navigate({ to: "/dashboard", replace: true });
  }

  const titles: Record<Mode, [string, string]> = {
    signin: ["Welcome back to the", "writer's desk"],
    signup: ["Open your", "writer's desk"],
    forgot: ["Set a new", "password"],
  };

  return (
    <main id="main" className="bg-hero">
      <div className="container-editorial grid min-h-[70vh] place-items-center py-14 sm:py-20">
        <div className="w-full max-w-md animate-rise rounded-3xl border border-border bg-card/95 p-6 shadow-soft sm:p-9">
          <div className="text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand text-primary-foreground dark:text-background">
              <FeatherIcon className="h-7 w-7" />
            </span>
            <p className="kicker mt-5 text-brand">{SITE.name} · Writers</p>
            <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
              {titles[mode][0]} <em className="text-brand">{titles[mode][1]}</em>
            </h1>
          </div>

          {mode !== "forgot" && (
            <div className="mt-7 grid grid-cols-2 rounded-full border border-border p-1 text-lg" role="tablist" aria-label="Account">
              {(["signin", "signup"] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`rounded-full py-2 font-semibold transition ${mode === m ? "bg-brand text-primary-foreground dark:text-background" : "text-foreground/75 hover:text-brand"}`}
                >
                  {m === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="a-email" className={labelClass}>Email</label>
              <input id="a-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby="a-email-err" className={fieldClass} />
              {errors.email && <p id="a-email-err" className={errorClass}>{errors.email}</p>}
            </div>
            {mode !== "forgot" && (
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="a-pass" className={labelClass}>Password</label>
                  {mode === "signin" && (
                    <button type="button" onClick={() => switchMode("forgot")} className="link-ink text-base text-brand">Forgot password?</button>
                  )}
                </div>
                <input id="a-pass" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} aria-describedby="a-pass-err" className={fieldClass} />
                {errors.password && <p id="a-pass-err" className={errorClass}>{errors.password}</p>}
              </div>
            )}
            <Button type="submit" variant="editorial" size="pill" className="w-full" disabled={busy}>
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"} <ArrowRight />
            </Button>
            <p role="status" aria-live="polite" className={`min-h-[1.5rem] text-center text-lg ${notice?.tone === "error" ? "text-destructive" : "text-success"}`}>
              {notice?.text}
            </p>
          </form>

          {mode === "forgot" ? (
            <p className="text-center text-lg">
              <button type="button" onClick={() => switchMode("signin")} className="link-ink font-semibold text-brand">← Back to sign in</button>
            </p>
          ) : (
            <>
              <div className="ruled my-2 text-base text-muted-foreground"><span className="shrink-0">or</span></div>
              <div className="mt-4"><GoogleButton onClick={google} disabled={busy} /></div>
            </>
          )}

          <p className="mt-7 text-center text-base text-muted-foreground">
            Writer access is given to the {SITE.name} editor's account. <Link to="/" className="link-ink text-brand">Back to the site</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
