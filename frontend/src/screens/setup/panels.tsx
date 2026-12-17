import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Check, FileUp } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiSend } from "../../api/client";
import { AI_PROVIDERS, uploadResume, type AiProvider } from "../../api/resume";
import { Segmented } from "../../components/Segmented";
import { SIGN_IN_PORTALS, SignInButton } from "../../components/SignInButton";
import { useToast } from "../../components/ToastHost";
import { portalName, type SetupData, type StepInfo } from "./status";

const errText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

/** Every panel's frame: what this is, why it matters, then the work. */
export function Panel({ title, why, children }: { title: string; why: ReactNode; children: ReactNode }) {
  return (
    <div className="setup-panel">
      <h3 className="setup-h">{title}</h3>
      <p className="setup-why">{why}</p>
      {children}
    </div>
  );
}

function Status({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <p className={`setup-status${ok ? " ok" : ""}`} role="status">{ok && <Check size={14} aria-hidden="true" />}{children}</p>;
}

export function NamePanel({ d }: { d: SetupData }) {
  const qc = useQueryClient();
  const { show } = useToast();
  const [name, setName] = useState(d.app.data?.owner_name ?? "");
  const save = useMutation({
    mutationFn: () => apiSend<void>("PUT", "/api/settings/app", { owner_name: name.trim() }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["app-settings"] }); show({ text: "Name saved" }); },
    onError: (e) => show({ text: errText(e) }),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); if (name.trim()) save.mutate(); };
  return (
    <Panel title="What should we call you?" why="Your name signs recruiter emails and fills the name field on applications.">
      <form className="setup-form" onSubmit={submit}>
        <label className="field"><span className="k">Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Jane Doe" />
        </label>
        <button type="submit" className="btn pri" disabled={!name.trim() || save.isPending}>Save name</button>
      </form>
    </Panel>
  );
}

export function ResumePanel({ d }: { d: SetupData }) {
  const qc = useQueryClient();
  const { show } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const up = useMutation({
    mutationFn: (f: File) => uploadResume(f),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["resume"] }); void qc.invalidateQueries({ queryKey: ["resume-versions"] }); show({ text: "Resume uploaded" }); },
    onError: (e) => show({ text: errText(e) }),
  });
  const pick = (f?: File | null) => {
    if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") return show({ text: "Choose a PDF file" });
    up.mutate(f);
  };
  const r = d.resume.data;
  return (
    <Panel title="Add your resume" why="JobiFy attaches this PDF to every application, and tailors copies of it for each job. Tailoring only reuses facts already in it.">
      <button
        type="button"
        className={`setup-drop${over ? " over" : ""}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
        disabled={up.isPending}
      >
        <FileUp size={22} aria-hidden="true" />
        <b>{up.isPending ? "Uploading…" : r ? "Replace resume" : "Choose a PDF or drop it here"}</b>
        <span className="xs muted">PDF, up to 10 MB</span>
      </button>
      <input ref={input} type="file" accept="application/pdf,.pdf" hidden aria-label="Resume PDF" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      {r && <Status ok>{r.name} · {(r.size_bytes / 1024).toFixed(0)} KB</Status>}
    </Panel>
  );
}

export function AiPanel({ d }: { d: SetupData }) {
  const qc = useQueryClient();
  const { show } = useToast();
  const ai = d.conns.data?.ai;
  const [mode, setMode] = useState<"online" | "local">(ai?.local?.use ? "local" : "online");
  const [provider, setProvider] = useState<AiProvider>(ai?.provider ?? "openai");
  const [key, setKey] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["connections"] });
  const connectedOnline = !!ai?.connected && ai.provider === provider;

  const models = useQuery({
    queryKey: ["ai-models", provider, connectedOnline],
    queryFn: () => apiGet<{ models: string[] }>(`/api/connections/ai/models?provider=${provider}`),
    enabled: mode === "online" && connectedOnline,
    retry: false,
  });
  const local = useQuery({
    queryKey: ["ai-local-models"],
    queryFn: () => apiGet<{ models: string[] }>("/api/connections/ai/local/models"),
    enabled: mode === "local",
    retry: false,
  });

  const saveKey = useMutation({
    mutationFn: async () => {
      await apiSend<void>("PUT", "/api/connections/ai", { provider, key: key.trim() });
      if (ai?.local?.use) await apiSend<void>("PUT", "/api/connections/ai/local", { use: false });
    },
    onSuccess: () => { setKey(""); setResult(null); void refresh(); show({ text: "Key saved" }); },
    onError: (e) => show({ text: errText(e) }),
  });
  const pickModel = useMutation({
    mutationFn: (model: string) => apiSend<void>("PUT", "/api/connections/ai", { provider, model }),
    onSuccess: () => void refresh(),
    onError: (e) => show({ text: errText(e) }),
  });
  const test = useMutation({
    mutationFn: () => apiSend<{ ok: boolean; message: string }>("POST", "/api/connections/ai/test"),
    onSuccess: setResult,
    onError: (e) => setResult({ ok: false, message: errText(e) }),
  });
  const useLocal = useMutation({
    mutationFn: (model: string) => apiSend<void>("PUT", "/api/connections/ai/local", { use: true, model }),
    onSuccess: () => { void refresh(); show({ text: "Using the local model" }); },
    onError: (e) => show({ text: errText(e) }),
  });

  return (
    <Panel title="Connect an AI" why="It writes recruiter emails and tailors your resume. Use an online provider with your own key, or a free local model on this Mac. Keys stay in the Mac's keychain and are never sent back to this page.">
      <Segmented<"online" | "local"> label="AI source" value={mode} onChange={setMode} options={[{ value: "online", label: "Online provider" }, { value: "local", label: "Local (this Mac)" }]} />
      {mode === "online" ? (
        <div className="setup-form">
          <label className="field"><span className="k">Provider</span>
            <select value={provider} onChange={(e) => { setProvider(e.target.value as AiProvider); setResult(null); }}>
              {AI_PROVIDERS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </label>
          <label className="field"><span className="k">API key</span>
            <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={connectedOnline ? "Paste a new key to replace" : "Paste your API key"} />
          </label>
          <div className="btns">
            <button type="button" className="btn pri" disabled={!key.trim() || saveKey.isPending} onClick={() => saveKey.mutate()}>{connectedOnline ? "Replace key" : "Save key"}</button>
          </div>
          {connectedOnline && (
            <>
              <label className="field"><span className="k">Model</span>
                <select value={ai?.model ?? ""} onChange={(e) => pickModel.mutate(e.target.value)} disabled={!models.data}>
                  <option value="">{models.isPending ? "Loading models…" : "Choose a model"}</option>
                  {models.data?.models.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
              {models.isError && <p className="xs muted">{errText(models.error)}</p>}
              <div className="btns">
                <button type="button" className="btn sec" disabled={test.isPending} onClick={() => test.mutate()}>{test.isPending ? "Testing…" : "Test connection"}</button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="setup-form">
          {local.isError && <p className="setup-note">{errText(local.error)}. Install Ollama from ollama.com, start it, pull a model, then retry.</p>}
          {local.isError && <div className="btns"><button type="button" className="btn sec" onClick={() => void local.refetch()}>Retry</button></div>}
          {local.data && (
            <label className="field"><span className="k">Local model</span>
              <select value={ai?.local?.model ?? ""} onChange={(e) => e.target.value && useLocal.mutate(e.target.value)}>
                <option value="">Choose a model</option>
                {local.data.models.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
          )}
          <p className="xs muted">Free and private, but slower: about 6 to 12 seconds per email instead of 2 to 4.</p>
        </div>
      )}
      {result && <Status ok={result.ok}>{result.message}</Status>}
      {!result && d.conns.data?.ai?.local?.use && mode === "local" && <Status ok>Using {d.conns.data.ai.local.model ?? "the local model"}</Status>}
    </Panel>
  );
}

export function ApifyPanel({ d }: { d: SetupData }) {
  const qc = useQueryClient();
  const { show } = useToast();
  const apify = d.conns.data?.apify;
  const [token, setToken] = useState("");
  const [cap, setCap] = useState(String(apify?.cap_usd ?? ""));
  const refresh = () => qc.invalidateQueries({ queryKey: ["connections"] });
  const save = useMutation({
    mutationFn: () => apiSend<void>("PUT", "/api/connections/apify", { token: token.trim() }),
    onSuccess: () => { setToken(""); void refresh(); show({ text: "Apify connected" }); },
    onError: (e) => show({ text: errText(e) }),
  });
  const saveCap = useMutation({
    mutationFn: (v: number) => apiSend<void>("PUT", "/api/connections/apify/cap", { cap_usd: v }),
    onSuccess: () => { void refresh(); show({ text: "Monthly limit saved" }); },
    onError: (e) => show({ text: errText(e) }),
  });
  if (!apify) return <Panel title="Apify" why="Finds jobs on LinkedIn, Indeed and company careers pages.">
    <p className="setup-note">This version of the app doesn't support Apify yet. You can skip this step.</p>
  </Panel>;
  const capNum = Number(cap);
  return (
    <Panel title="Connect Apify" why={<>Apify runs the scrapers that find jobs on LinkedIn, Indeed and careers pages. You pay Apify only for what runs, and the monthly limit below stops JobiFy before it spends more.</>}>
      <ol className="setup-how">
        <li>Create or open your Apify account.</li>
        <li>Go to <b>Settings › API &amp; Integrations</b> and copy your personal API token.</li>
        <li>Paste it here.</li>
      </ol>
      <a className="btn sec setup-ext" href="https://console.apify.com/settings/integrations" target="_blank" rel="noopener noreferrer">Open Apify console <ArrowUpRight size={14} aria-hidden="true" /></a>
      <form className="setup-form" onSubmit={(e) => { e.preventDefault(); if (token.trim()) save.mutate(); }}>
        <label className="field"><span className="k">API token</span>
          <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder={apify.connected ? "Paste a new token to replace" : "apify_api_…"} />
        </label>
        <button type="submit" className="btn pri" disabled={!token.trim() || save.isPending}>{apify.connected ? "Replace token" : "Save token"}</button>
      </form>
      {apify.connected && (
        <>
          <Status ok>Connected · ${apify.used_usd.toFixed(2)} used of ${apify.cap_usd} this month</Status>
          <div className="setup-form inline">
            <label className="field"><span className="k">Monthly limit (USD)</span>
              <input inputMode="decimal" value={cap} onChange={(e) => setCap(e.target.value)} />
            </label>
            <button type="button" className="btn sec" disabled={!(capNum >= 0) || cap.trim() === "" || capNum === apify.cap_usd || saveCap.isPending} onClick={() => saveCap.mutate(capNum)}>Save limit</button>
          </div>
          {apify.sources.length > 0 && <p className="xs muted">Sources: {apify.sources.map((s) => s.label).join(", ")}.</p>}
        </>
      )}
    </Panel>
  );
}

export function SitesPanel({ d }: { d: SetupData }) {
  const sites = (d.home.data?.worker.portals ?? []).filter((p) => SIGN_IN_PORTALS.includes(p.portal));
  return (
    <Panel title="Sign in to job sites" why="JobiFy applies from the app's own browser window on the Mac, so each site needs you signed in once. The sign-in opens a live view of that window here. Come back to this guide when you're done.">
      {sites.length === 0 ? <p className="setup-note">No sign-in sites are enabled.</p> : (
        <ul className="setup-sites">
          {sites.map((p) => (
            <li key={p.portal}>
              <span className="t">{portalName(p.portal)}</span>
              {p.health === "ok" ? <span className="sbadge ok">Signed in</span> : <><span className="sbadge warn">Needs sign-in</span><SignInButton portal={p.portal} className="btn pri" /></>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function GmailPanel({ d }: { d: SetupData }) {
  const g = d.conns.data?.gmail;
  return (
    <Panel title="Connect Gmail" why="Lets JobiFy send recruiter emails from your address, read replies, and pick up verification codes sites email you. Nothing is sent without your Review approval.">
      {g?.connected ? <Status ok>{g.can_send ? "Connected, can send" : "Connected, read only"}</Status> : null}
      <div className="btns">
        <button type="button" className="btn pri" onClick={() => window.location.assign("/auth/gmail/connect")}>{g?.connected ? "Reconnect Gmail" : "Connect Gmail"}</button>
      </div>
      <p className="xs muted">You'll be sent to Google to allow access, then brought back to the app.</p>
    </Panel>
  );
}

export function SearchPanel({ d }: { d: SetupData }) {
  const n = d.profiles.data?.length ?? 0;
  const answers = d.answers.data?.length ?? 0;
  return (
    <Panel title="Tell JobiFy what to look for" why="A search profile holds the roles, locations and keywords to scan for. Make one now; you can add more later.">
      {n > 0 && <Status ok>{n} search profile{n === 1 ? "" : "s"} saved</Status>}
      <div className="btns">
        <Link to="/profile/search/new" className={n > 0 ? "btn sec" : "btn pri"}>{n > 0 ? "Add another profile" : "Create a search profile"}</Link>
        <Link to="/profile/answers" className="btn sec">Answer bank{answers ? ` (${answers})` : ""}</Link>
      </div>
      <p className="xs muted">The answer bank holds saved replies to common application questions (notice period, expected pay), so forms fill themselves.</p>
    </Panel>
  );
}

export function FinishPanel({ steps, go }: { steps: StepInfo[]; go: (id: StepInfo["id"]) => void }) {
  const todo = steps.filter((s) => s.id !== "finish" && !s.done);
  const required = todo.filter((s) => !s.optional);
  return (
    <Panel title={required.length ? "Almost there" : "You're set"} why="JobiFy starts in Review mode: it finds and prepares jobs, and nothing is sent until you approve it.">
      <ul className="setup-sum-list">
        {steps.filter((s) => s.id !== "finish").map((s) => (
          <li key={s.id} className={s.done ? "done" : ""}>
            <span className="setup-mark" aria-hidden="true">{s.done ? <Check size={14} /> : "–"}</span>
            <span className="t">{s.title}</span>
            <span className="xs muted">{s.done ? s.detail ?? "Done" : s.optional ? "Skipped" : "Still needed"}</span>
            {!s.done && <button type="button" className="btn ter" onClick={() => go(s.id)}>{s.optional ? "Set up" : "Finish"}</button>}
          </li>
        ))}
      </ul>
      <div className="btns">
        <Link to="/review" className="btn pri">Go to Review</Link>
      </div>
    </Panel>
  );
}
