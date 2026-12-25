import type { ReactNode } from "react";

export function PageHero({ kicker, lead, accent, children }: { kicker: string; lead: string; accent: string; children?: ReactNode }) {
  return (
    <header className="bg-hero">
      <div className="container-editorial pb-10 pt-12 text-center sm:pt-16">
        <p className="ruled kicker mx-auto max-w-3xl animate-rise text-brand"><span className="min-w-0 max-w-[80%] sm:max-w-none sm:shrink-0">{kicker}</span></p>
        <h1 className="mt-5 animate-rise font-display text-5xl [animation-delay:100ms] sm:text-7xl">
          {lead} <em className="text-brand">{accent}</em>
        </h1>
        {children && <div className="mx-auto mt-4 max-w-2xl animate-rise text-xl text-foreground/85 [animation-delay:200ms] sm:text-2xl">{children}</div>}
      </div>
    </header>
  );
}
