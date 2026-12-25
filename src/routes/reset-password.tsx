import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "@/components/site/Icons";
import { errorClass, fieldClass, labelClass } from "@/components/dashboard/fields";
import { originFrom, pageHead } from "@/lib/seo";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: ({ matches }) => pageHead({ origin: originFrom(matches), path: "/reset-password", title: "Set a New Password", description: "Choose a new password for your writer account.", noindex: true }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const recovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void supabase.auth.getSession().then(({ data: s }) => setReady((r) => r || (recovery || !!s.session)));
    return () => data.subscription.unsubscribe();
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError("The password could not be changed. Request a new reset link and try again.");
    await navigate({ to: "/dashboard", replace: true });
  }

  return (
    <main id="main" className="bg-hero">
      <div className="container-editorial grid min-h-[60vh] place-items-center py-16">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-9">
          <h1 className="text-center font-display text-3xl">Set a new <em className="text-brand">password</em></h1>
          {ready === false ? (
            <p className="mt-6 text-center text-lg text-muted-foreground">This reset link has expired or was already used. Ask for a new one from the sign-in page.</p>
          ) : (
            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="r-pass" className={labelClass}>New password</label>
                <input id="r-pass" type="password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="r-confirm" className={labelClass}>Type it again</label>
                <input id="r-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => { setConfirm(e.target.value); setError(""); }} className={fieldClass} />
              </div>
              {error && <p role="alert" className={errorClass}>{error}</p>}
              <Button type="submit" variant="editorial" size="pill" className="w-full" disabled={busy || ready === null}>
                {busy ? "Saving…" : "Save new password"} <ArrowRight />
              </Button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
