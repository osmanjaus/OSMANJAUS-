import type { ReactNode } from "react";

/** Centered serif heading flanked by hairline rules, e.g. "Featured Stories". */
export function SectionHeading({ id, lead, accent, lede, as: Tag = "h2" }: { id?: string; lead: string; accent: string; lede?: ReactNode; as?: "h1" | "h2" }) {
  return (
    <div className="text-center">
      <div className="ruled">
        <Tag id={id} className="shrink-0 font-display text-[2.2rem] leading-none sm:text-5xl">
          {lead} <span className="text-brand">{accent}</span>
        </Tag>
      </div>
      {lede && <p className="mt-3 text-[1.2rem] text-foreground/85 sm:text-[1.35rem]">{lede}</p>}
    </div>
  );
}
