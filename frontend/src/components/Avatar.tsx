import { useState } from "react";

/** The Google account photo, or the first letter of the name when there is none (or it fails to load). */
export function Avatar({ picture, name, size = 32 }: { picture?: string; name: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (picture && !broken) {
    return <img className="av img" src={picture} alt="" aria-hidden="true" referrerPolicy="no-referrer" style={style} onError={() => setBroken(true)} />;
  }
  return <span className="av" aria-hidden="true" style={style}>{(name.trim()[0] ?? "J").toUpperCase()}</span>;
}
