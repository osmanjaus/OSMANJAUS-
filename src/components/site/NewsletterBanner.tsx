import { useServerFn } from "@tanstack/react-start";
import { useId, useState } from "react";
import { emailSchema, subscribeToNewsletter } from "@/lib/newsletter.functions";
import { ArrowRight } from "./Icons";

type Status = { kind: "idle" | "error" | "success" | "loading"; text: string };

export function NewsletterBanner({ source = "website" }: { source?: string }) {
  const id = useId();
  const subscribe = useServerFn(subscribeToNewsletter);
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setStatus({ kind: "error", text: parsed.error.issues[0]?.message ?? "Check your email address." });
      return;
    }
    setStatus({ kind: "loading", text: "Subscribing…" });
    try {
      const res = await subscribe({ data: { email: parsed.data, source, website: trap } });
      if (!res.ok) return setStatus({ kind: "error", text: res.message });
      setEmail("");
      setStatus({ kind: "success", text: "You're subscribed. New writing will reach your inbox." });
    } catch {
      setStatus({ kind: "error", text: "Something went wrong. Please try again in a moment." });
    }
  }

  const invalid = status.kind === "error";

  return (
    <section aria-labelledby={`${id}-title`} className="container-editorial py-6 sm:py-8">
      <div className="bg-brand-gradient relative overflow-hidden rounded-[1.75rem] px-6 py-8 text-chrome-foreground shadow-brand sm:px-10 lg:px-16 lg:py-7">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full border border-chrome-foreground/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full border border-chrome-foreground/10" />
        <div className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.35fr)] lg:gap-10">
          <div className="text-center lg:text-left">
            <h2 id={`${id}-title`} className="font-display text-[2.2rem] leading-tight sm:text-[2.6rem]">Stay Inspired</h2>
            <p className="mt-1 text-[1.12rem] text-chrome-foreground/85">Get new stories, articles, and more — straight to your inbox.</p>
          </div>
          <span aria-hidden className="hidden h-16 w-px bg-chrome-foreground/35 lg:block" />
          <form onSubmit={onSubmit} noValidate className="w-full">
            <div className="flex flex-col gap-3 rounded-full sm:flex-row sm:items-stretch sm:gap-0 sm:border sm:border-chrome-foreground/80 sm:bg-chrome-foreground sm:p-1">
              <label htmlFor={`${id}-email`} className="sr-only">Email address</label>
              <input
                id={`${id}-email`}
                type="email"
                name="email"
                inputMode="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (invalid) setStatus({ kind: "idle", text: "" }); }}
                aria-invalid={invalid}
                aria-describedby={`${id}-msg`}
                className="h-12 min-w-0 flex-1 rounded-full bg-chrome-foreground px-6 text-[1.1rem] text-chrome outline-none placeholder:text-chrome/60 focus-visible:ring-2 focus-visible:ring-chrome-foreground/60 sm:bg-transparent sm:focus-visible:ring-0"
              />
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="hidden" aria-hidden />
              <button
                type="submit"
                disabled={status.kind === "loading"}
                className="btn-sheen inline-flex h-12 items-center justify-center gap-3 rounded-full border border-chrome-foreground/70 bg-chrome px-8 text-[1.15rem] font-semibold text-chrome-foreground transition hover:bg-chrome-deep disabled:opacity-70"
              >
                {status.kind === "loading" ? "Subscribing…" : "Subscribe"} <ArrowRight className="h-5 w-5" />
              </button>
            </div>
            <p id={`${id}-msg`} role="status" aria-live="polite" className={`mt-2 min-h-[1.5rem] px-4 text-base ${status.kind === "error" ? "font-semibold text-chrome-foreground" : "text-chrome-foreground/90"}`}>
              {status.kind === "error" ? `⚠ ${status.text}` : status.kind === "success" ? `✓ ${status.text}` : ""}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
