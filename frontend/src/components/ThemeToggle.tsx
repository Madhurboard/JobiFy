import { Moon, Sun } from "lucide-react";
import { applyTheme, setTheme, useThemePref } from "../theme";

/** One-tap light / dark switch. From System it flips to the opposite of what is showing now. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const pref = useThemePref();
  const dark = applyTheme(pref) === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button type="button" className={`pin-btn theme-toggle ${className}`} onClick={() => setTheme(dark ? "light" : "dark")} aria-label={label} title={label}>
      {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
}
