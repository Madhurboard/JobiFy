import { Pin, PinOff } from "lucide-react";
import { Logo } from "./Logo";
import { Link } from "react-router-dom";
import { ThemeToggle } from "./ThemeToggle";
import { usePinned } from "./Sidebar";

/** The 52px top bar of the wide-screen frame: logo and wordmark, the sidebar pin, and the theme toggle. It shares the sidebar's shell tint. */
export function TopBar({ compact = false }: { compact?: boolean }) {
  const [pinned, toggle] = usePinned();
  const Root = compact ? "div" : "header"; // phones: the page header (Home's) stays the one banner
  return (
    <Root className={compact ? "topbar compact" : "topbar"}>
      <Link to="/" className="home-link" aria-label="JobiFy home">
        <Logo size={28} title="JobiFy" />
        <span className="wordmark">Jobi<b>Fy</b></span>
      </Link>
      {!compact && <button type="button" className="pin-btn" onClick={toggle} aria-pressed={pinned} aria-label={pinned ? "Unpin sidebar" : "Pin sidebar"} title={pinned ? "Unpin sidebar" : "Pin sidebar"}>
        {pinned ? <PinOff size={16} aria-hidden="true" /> : <Pin size={16} aria-hidden="true" />}
      </button>}
      <ThemeToggle className="push-right" />
    </Root>
  );
}
