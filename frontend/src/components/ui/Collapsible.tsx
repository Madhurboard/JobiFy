import * as RC from "@radix-ui/react-collapsible";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/** A settings row whose editor folds away (Radix Collapsible): the row shows a title and a one-line summary, tap to edit. */
export function Fold({ title, meta, open, children }: { title: string; meta: ReactNode; open?: boolean; children: ReactNode }) {
  return (
    <RC.Root className="fold" defaultOpen={open}>
      <RC.Trigger className="set fold-trigger">
        <div className="main">
          <div className="t">{title}</div>
          <div className="xs muted">{meta}</div>
        </div>
        <ChevronDown className="fold-chev" size={16} aria-hidden="true" />
      </RC.Trigger>
      <RC.Content className="fold-body" forceMount>{children}</RC.Content>
    </RC.Root>
  );
}
