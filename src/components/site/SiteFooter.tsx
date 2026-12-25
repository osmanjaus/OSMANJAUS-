import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { sessionQuery } from "@/lib/writer";
import { NAV, SITE, SOCIALS } from "@/lib/site";
import { InstagramIcon, PinterestIcon, TikTokIcon, YouTubeIcon } from "./Icons";
import { Logo } from "./SiteHeader";

const ICONS = { tiktok: TikTokIcon, instagram: InstagramIcon, youtube: YouTubeIcon, pinterest: PinterestIcon } as const;

function WriterLink() {
  const { data: user } = useQuery(sessionQuery);
  return user ? (
    <Link to="/dashboard" className="link-ink">Writer's Desk</Link>
  ) : (
    <Link to="/auth" className="link-ink">Writer sign in</Link>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-6 bg-chrome-deep text-chrome-foreground">
      <div className="container-editorial grid gap-8 py-8 2xl:grid-cols-[auto_minmax(0,1fr)_auto_auto] 2xl:items-center 2xl:gap-10">
        <div className="text-center 2xl:text-left">
          <Logo className="text-[1.75rem]" />
          <p className="mt-1 text-[1.02rem] text-chrome-foreground/85">{SITE.motto.join("  ·  ")}</p>
        </div>

        <nav aria-label="Footer">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[1.1rem] 2xl:gap-x-0">
            {NAV.map((n, i) => (
              <li key={n.label} className="flex items-center">
                {i > 0 && <span aria-hidden className="mx-4 hidden h-4 w-px bg-chrome-foreground/40 2xl:block" />}
                <Link to={n.to} className="link-ink">{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <ul className="flex items-center justify-center gap-4 2xl:border-l 2xl:border-chrome-foreground/30 2xl:pl-10">
          {SOCIALS.map((s) => {
            const Icon = ICONS[s.key];
            return (
              <li key={s.key}>
                <a href={s.href} target="_blank" rel="noopener noreferrer me" aria-label={s.label} className="grid h-10 w-10 place-items-center rounded-full fill-current transition hover:-translate-y-0.5 hover:bg-chrome-foreground/10">
                  <Icon className="h-6 w-6" />
                </a>
              </li>
            );
          })}
        </ul>

        <p className="text-center text-sm text-chrome-foreground/80 2xl:border-l 2xl:border-chrome-foreground/30 2xl:pl-10 2xl:text-right">
          © {year} {SITE.name}. All rights reserved.
        </p>
      </div>
      <div className="border-t border-chrome-foreground/15">
        <div className="container-editorial flex flex-col items-center justify-between gap-3 py-4 text-[0.98rem] text-chrome-foreground/75 sm:flex-row">
          <p>
            Founded &amp; edited by {SITE.founder} ·{" "}
            <a className="link-ink" href={`mailto:${SITE.email}`}>{SITE.email}</a>
          </p>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1">
            <li><Link to="/editorial-standards" className="link-ink">Editorial Standards</Link></li>
            <li><Link to="/author/osmanjaus" className="link-ink">Our Writer</Link></li>
            <li><Link to="/privacy" className="link-ink">Privacy</Link></li>
            <li><a href="/rss.xml" className="link-ink">RSS</a></li>
            <li><WriterLink /></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
