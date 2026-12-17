import { useQuery } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { apiGet } from "../api/client";
import { NavLink } from "react-router-dom";
import { Avatar } from "./Avatar";
import { Marquee } from "./Marquee";
import { NAV, useNavHome } from "./nav";

const byPath = (to: string) => NAV.find((n) => n.to === to)!;
/** The rail's sections, DataNexus style: an eyebrow heading per group (a short rule when the rail is collapsed). */
const GROUPS = [
  { title: "Workspace", items: [byPath("/"), byPath("/review"), byPath("/tracker")] },
  { title: "Insights", items: [byPath("/analytics")] },
];

export const SIDEBAR_KEY = "sidebar-pinned";

const pinListeners = new Set<() => void>();
const readPinned = () => {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
};

/** Whether the wide-screen sidebar is pinned open (remembered). Unpinned, it is a 64px rail that opens on hover or focus. */
export function usePinned(): [boolean, () => void] {
  const pinned = useSyncExternalStore(
    (cb) => {
      pinListeners.add(cb);
      return () => pinListeners.delete(cb);
    },
    readPinned,
    () => false,
  );
  const toggle = () => {
    try {
      localStorage.setItem(SIDEBAR_KEY, pinned ? "0" : "1");
    } catch {
      /* not remembered in private mode */
    }
    pinListeners.forEach((l) => l());
  };
  return [pinned, toggle];
}

/**
 * Wide-screen navigation (900px and wider), DataNexus style: a 64px icon rail that opens to 256px on hover or keyboard
 * focus (floating over the page), or stays open when pinned from the top bar. Same 5 items and badges, plus the owner block.
 */
export function Sidebar() {
  const home = useNavHome();
  const [pinned] = usePinned();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const open = pinned || hover || focus;
  const pending = home?.today.needs_review ?? 0;
  const me = useQuery({ queryKey: ["me"], queryFn: () => apiGet<{ email: string; name?: string; picture?: string }>("/api/me"), retry: false });
  const name = home?.owner_name?.trim() || me.data?.name?.trim() || "";
  const email = me.data?.email ?? "";
  const picture = me.data?.picture ?? "";
  const paused = !!home?.worker.paused;
  return (
    <div className={`sb-slot${open ? " open" : ""}`}>
      <aside
        className={`sidebar${open ? " open" : ""}${pinned ? " pinned" : ""}`}
        aria-label="Sidebar"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
        }}
      >
        <nav aria-label="Main">
          {GROUPS.map((g) => (
            <div className="grp" key={g.title}>
              <div className="gh" aria-hidden="true"><span>{g.title}</span></div>
              {g.items.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} end={to === "/"} aria-label={open ? undefined : label} title={open ? undefined : label} className={({ isActive }) => `tab${isActive ? " on" : ""}`}>
                  <Icon size={18} aria-hidden="true" />
                  <span className="lbl">{label}</span>
                  {to === "/review" && pending > 0 && <span className="badge" aria-label={`${pending} to review`}>{pending}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="foot">
          <NavLink to="/profile" aria-label="Profile" title={open ? undefined : "Profile"} className={({ isActive }) => `owner${isActive ? " on" : ""}`}>
            <Avatar picture={picture} name={name || email} />
            <div className="who">
              <div className="nm"><Marquee>{name || "Profile"}</Marquee></div>
              {paused && <div className="stt" role="status">Automation paused</div>}
            </div>
          </NavLink>
        </div>
      </aside>
    </div>
  );
}
