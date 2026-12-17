/** A loading placeholder. Announced to screen readers as busy; `block` draws card-shaped rows (avatar, two lines) instead of text lines. */
export function Skeleton({ lines = 3, block = false, label = "Loading" }: { lines?: number; block?: boolean; label?: string }) {
  return (
    <div className={`skel${block ? " block" : ""}`} role="status" aria-busy="true" aria-label={label}>
      {Array.from({ length: lines }, (_, i) =>
        block ? (
          <div className="skel-row" key={i} aria-hidden="true">
            <i className="skel-av" />
            <div className="skel-txt"><i /><i /></div>
          </div>
        ) : (
          <i key={i} aria-hidden="true" />
        ),
      )}
    </div>
  );
}

/**
 * A whole-page placeholder that mirrors the real layout, so the page doesn't jump when data arrives:
 * a title, then metric tiles ("dashboard"), job-card rows ("list") or form fields ("form").
 */
export function PageSkeleton({ variant = "list", label = "Loading" }: { variant?: "dashboard" | "list" | "form"; label?: string }) {
  return (
    <div className="screen">
      <div className="pskel" role="status" aria-busy="true" aria-label={label}>
        <div className="pskel-title" aria-hidden="true"><i /><i /></div>
        {variant === "dashboard" && (
          <>
            <div className="pskel-tiles" aria-hidden="true">{[0, 1, 2, 3].map((k) => <div key={k}><i /><i /><i /></div>)}</div>
            <div className="pskel-card" aria-hidden="true"><i /><i /><i /></div>
            <div className="pskel-card" aria-hidden="true"><i /><i /></div>
          </>
        )}
        {variant === "list" && (
          <>
            <div className="pskel-bar" aria-hidden="true"><i /></div>
            <div className="pskel-cards" aria-hidden="true">
              {[0, 1, 2, 3].map((k) => (
                <div className="pskel-job" key={k}><i className="skel-av" /><div><i /><i /><i /></div></div>
              ))}
            </div>
          </>
        )}
        {variant === "form" && (
          <div className="pskel-card" aria-hidden="true">{[0, 1, 2, 3, 4].map((k) => <div className="pskel-field" key={k}><i /><i /></div>)}</div>
        )}
      </div>
    </div>
  );
}
