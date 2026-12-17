import { useId } from "react";
import { prefersReducedMotion } from "./Marquee";

/** The four outlines the mark flows through. Same command structure (M + 4 cubics), so the browser can interpolate between them. */
export const LOGO_SHAPES = [
  "M12 1.5C17.8 1.5 22.5 6.2 22.5 12C22.5 17.8 17.8 22.5 12 22.5C6.2 22.5 1.5 17.8 1.5 12C1.5 6.2 6.2 1.5 12 1.5Z", // circle: the search
  "M12 1.5C20 1.5 22.5 4 22.5 12C22.5 20 20 22.5 12 22.5C4 22.5 1.5 20 1.5 12C1.5 4 4 1.5 12 1.5Z", // squircle: the card
  "M13 1.5C19.5 2.5 22.5 7 22.5 12.5C22.5 18 18 22.5 11.5 22.5C5 22.5 1.5 18.5 1.5 11.5C1.5 5.5 6.5 0.8 13 1.5Z", // leaf: growth
  "M12 1C13.5 1 23 10 23 12C23 14 13.5 23 12 23C10.5 23 1 14 1 12C1 10 10.5 1 12 1Z", // diamond: the offer
] as const;

const EASE = "0.45 0 0.55 1";

/**
 * The JobiFy mark: a soft shape that keeps morphing (search, card, leaf, offer) around a steady "J" (the job).
 * The J draws itself in once. While `loading` the morph runs five times faster. Reduced motion shows the circle, still.
 */
export function Logo({ size = 28, loading = false, title = "JobiFy" }: { size?: number; loading?: boolean; title?: string }) {
  const id = useId();
  const still = prefersReducedMotion();
  const values = [...LOGO_SHAPES, LOGO_SHAPES[0]].join(";");
  return (
    <svg className={`logo${loading ? " loading" : ""}`} width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={title} fill="none">
      <defs>
        <linearGradient id={id} x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: "var(--logo-a)" }} />
          <stop offset="1" style={{ stopColor: "var(--logo-b)" }} />
        </linearGradient>
      </defs>
      <path className="logo-shape" d={LOGO_SHAPES[0]} fill={`url(#${id})`}>
        {!still && (
          <animate
            attributeName="d"
            values={values}
            keyTimes="0;0.25;0.5;0.75;1"
            calcMode="spline"
            keySplines={[EASE, EASE, EASE, EASE].join(";")}
            dur={loading ? "2.4s" : "12s"}
            repeatCount="indefinite"
          />
        )}
      </path>
      <path className="logo-j" d="M14.6 7v6.4a3.2 3.2 0 0 1-3.2 3.2 3.2 3.2 0 0 1-2.9-1.8" stroke="var(--on-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" pathLength="100" />
    </svg>
  );
}
