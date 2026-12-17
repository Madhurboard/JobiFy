import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { buildSteps, useSetupData } from "../screens/setup/status";
import { uiLayer } from "./ui/layer";

export const SETUP_PROMPT_KEY = "setup-prompt-dismissed";

/** Right after sign-in: if a job site or Gmail is not connected yet, offer to finish setup. Asked once per sign-in. */
export function SetupPrompt() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(SETUP_PROMPT_KEY) === "1");
  const data = useSetupData();
  if (dismissed || data.loading || pathname.startsWith("/setup") || pathname.startsWith("/takeover")) return null;

  // What still blocks a useful run: the required steps (resume, AI, job sites, search profile).
  const missing = buildSteps(data).filter((s) => !s.done && !s.optional && s.id !== "finish").map((s) => s.title);
  if (missing.length === 0) return null;

  const close = () => {
    sessionStorage.setItem(SETUP_PROMPT_KEY, "1");
    setDismissed(true);
  };
  return (
    <Dialog.Root open modal={false} onOpenChange={(o) => { if (!o) close(); }}>
      <Dialog.Portal container={uiLayer()}>
        <Dialog.Content className="dlg" aria-describedby="setup-prompt-desc">
          <Dialog.Title className="dlg-title">Finish setting up JobiFy</Dialog.Title>
          <p id="setup-prompt-desc" className="muted sm">
            A short guided setup gets JobiFy finding jobs and applying for you. Still needed:
          </p>
          <ul className="dlg-list">
            {missing.map((m) => <li key={m}>{m}</li>)}
          </ul>
          <div className="dlg-actions">
            <button type="button" className="btn sec" onClick={close}>Later</button>
            <button type="button" className="btn pri" onClick={() => { close(); navigate("/setup"); }}>Start guided setup</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
