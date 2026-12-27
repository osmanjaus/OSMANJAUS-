import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { NAV, SECTIONS, SITE, type NavItem } from "@/lib/site";
import { Chevron, CloseIcon, MenuIcon, SearchIcon } from "./Icons";
import { SearchDialog } from "./SearchDialog";
import { ThemeToggle } from "./ThemeToggle";

function isActive(pathname: string, to: string) {
  return to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" aria-label={`${SITE.name} — home`} className={`group inline-flex items-center gap-2.5 sm:gap-3 ${className}`}>
      {/* OJ monogram badge: cream O + gold J on burgundy, gold keyline ring */}
      <span aria-hidden className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#FFF5E9] shadow-sm ring-1 ring-[#C9A24B]/70 transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11">
        <svg viewBox="0 0 64 64" className="h-full w-full p-1" role="img" aria-label="OJ">
          <ellipse cx="26" cy="32" rx="11" ry="14" fill="none" stroke="#520B13" strokeWidth="4" />
          <path d="M 36 18 L 48 18 L 48 42 Q 48 50 40 50 Q 34 50 31.5 46" fill="none" stroke="#C9A24B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="font-display uppercase leading-none tracking-[0.06em] text-chrome-foreground">
        Osman<span className="text-[#E8C88A]">jaus</span>
      </span>
    </Link>
  );
}

function DesktopItem({ item, pathname, open, setOpen }: { item: NavItem; pathname: string; open: boolean; setOpen: (v: string | null) => void }) {
  const active = isActive(pathname, item.to);
  const pill = `relative rounded-full px-3.5 py-1.5 text-[1.12rem] font-semibold transition-colors xl:px-4 ${
    active ? "bg-chrome-foreground text-chrome" : "text-chrome-foreground hover:bg-chrome-foreground/10"
  }`;

  if (!item.section) {
    return (
      <li>
        <Link to={item.to} className={pill} aria-current={active ? "page" : undefined}>
          {item.label}
        </Link>
      </li>
    );
  }

  const section = SECTIONS[item.section];
  const menuId = `menu-${item.section}`;
  return (
    <li className="relative" onMouseEnter={() => setOpen(item.label)} onMouseLeave={() => setOpen(null)}>
      <span className={`${pill} inline-flex items-center gap-1 pr-2`}>
        <Link to={item.to} aria-current={active ? "page" : undefined}>{item.label}</Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={`${item.label} menu`}
          onClick={() => setOpen(open ? null : item.label)}
          className="grid h-6 w-6 place-items-center rounded-full"
        >
          <Chevron className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>
      </span>
      <div
        id={menuId}
        className={`absolute left-1/2 top-full z-40 w-72 -translate-x-1/2 pt-3 transition duration-200 ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
        }`}
      >
        <ul className="overflow-hidden rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-soft">
          <li>
            <Link to={item.to} onClick={() => setOpen(null)} className="block rounded-lg px-4 py-2.5 hover:bg-muted">
              <span className="block font-display text-[1.05rem]">All {section.label}</span>
              <span className="block text-[0.95rem] text-muted-foreground">{section.blurb}</span>
            </Link>
          </li>
          {section.categories.map((c) => (
            <li key={c.slug}>
              <Link
                to={section.path}
                search={{ category: c.slug }}
                onClick={() => setOpen(null)}
                className="block rounded-lg px-4 py-2.5 hover:bg-muted"
              >
                <span className="block font-display text-[1.05rem]">{c.label}</span>
                <span className="block text-[0.95rem] text-muted-foreground">{c.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpenMenu(null); setMobileOpen(false); }
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement))) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);

  return (
    <header className={`sticky top-0 z-40 bg-chrome text-chrome-foreground transition-shadow ${scrolled ? "shadow-brand" : ""}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-chrome-foreground focus:px-4 focus:py-2 focus:text-chrome">
        Skip to content
      </a>
      <div className="container-editorial grid h-[4.5rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Logo className="truncate text-[1.6rem] sm:text-[1.9rem]" />

        <nav ref={navRef} aria-label="Primary" className="hidden justify-center lg:flex">
          <ul className="flex items-center gap-0.5 xl:gap-2">
            {NAV.map((item) => (
              <DesktopItem key={item.label} item={item} pathname={pathname} open={openMenu === item.label} setOpen={setOpenMenu} />
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <span aria-hidden className="mx-1 hidden h-8 w-px bg-chrome-foreground/35 sm:block" />
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search (press /)"
            className="grid h-11 w-11 place-items-center rounded-full transition hover:bg-chrome-foreground/10"
          >
            <SearchIcon className="h-6 w-6" />
          </button>
          <span aria-hidden className="mx-1 hidden h-8 w-px bg-chrome-foreground/35 sm:block" />
          <ThemeToggle />
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full transition hover:bg-chrome-foreground/10 lg:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <CloseIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <nav
        id="mobile-nav"
        aria-label="Mobile"
        className={`grid overflow-hidden bg-chrome-deep transition-[grid-template-rows] duration-500 lg:hidden ${mobileOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        inert={!mobileOpen}
      >
        <div className="min-h-0">
          <ul className="container-editorial divide-y divide-chrome-foreground/15 py-3">
            {NAV.map((item) => {
              const active = isActive(pathname, item.to);
              return (
                <li key={item.label} className="py-1">
                  <Link
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    className={`block py-2.5 font-display text-2xl ${active ? "text-chrome-muted italic" : ""}`}
                  >
                    {item.label}
                  </Link>
                  {item.section && (
                    <ul className="flex flex-wrap gap-2 pb-3">
                      {SECTIONS[item.section].categories.map((c) => (
                        <li key={c.slug}>
                          <Link to={SECTIONS[item.section!].path} search={{ category: c.slug }} className="inline-block rounded-full border border-chrome-foreground/30 px-3 py-1 text-base">
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  );
}
