import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "./Icons";

export const THEME_KEY = "jw-theme";

// Runs before paint (via ScriptOnce in the root) so a saved theme never flashes.
export const themeBootScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light"}catch(e){}})()`;

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.style.colorScheme = next ? "dark" : "light";
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      /* storage unavailable */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      className={`grid h-11 w-11 place-items-center rounded-full text-chrome-foreground transition hover:bg-chrome-foreground/10 ${className}`}
    >
      <span className="relative block h-6 w-6">
        <MoonIcon className={`absolute inset-0 h-6 w-6 transition duration-500 ${dark ? "rotate-90 scale-50 opacity-0" : "rotate-0 opacity-100"}`} />
        <SunIcon className={`absolute inset-0 h-6 w-6 transition duration-500 ${dark ? "rotate-0 opacity-100" : "-rotate-90 scale-50 opacity-0"}`} />
      </span>
    </button>
  );
}
