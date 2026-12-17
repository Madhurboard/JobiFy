import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** The title block every page starts with: an optional back link, the one H1-level title, a short description and actions on the right. */
export function PageHeader({ title, back, description, actions }: {
  title: string;
  back?: { to: string; label: string };
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-head">
      {back && <Link to={back.to} className="back">‹ {back.label}</Link>}
      <div className="page-head-row">
        <div className="page-head-main">
          <h2>{title}</h2>
          {description && <p className="muted sm">{description}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </div>
  );
}
