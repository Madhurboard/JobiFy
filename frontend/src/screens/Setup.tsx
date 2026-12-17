import { Check } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { PageSkeleton } from "../components/Skeleton";
import { AiPanel, ApifyPanel, FinishPanel, GmailPanel, NamePanel, ResumePanel, SearchPanel, SitesPanel } from "./setup/panels";
import { buildSteps, useSetupData, type StepId } from "./setup/status";

/** The guided first-run setup: one step at a time, each doing the real work (resume, AI key, Apify, sign-ins) and ticking itself off from live state. */
export default function Setup() {
  const d = useSetupData();
  const [params, setParams] = useSearchParams();
  if (d.loading) return <div className="screen"><PageSkeleton variant="list" /></div>;

  const steps = buildSteps(d);
  const real = steps.filter((s) => s.id !== "finish");
  const doneCount = real.filter((s) => s.done).length;
  const firstTodo = real.find((s) => !s.done && !s.optional) ?? real.find((s) => !s.done);
  const asked = params.get("step");
  const current = steps.find((s) => s.id === asked) ?? steps.find((s) => s.id === (firstTodo?.id ?? "finish"))!;
  const i = steps.indexOf(current);
  const go = (id: StepId) => setParams({ step: id }, { replace: false });
  const prev = steps[i - 1];
  const next = steps[i + 1];

  const panel = {
    name: <NamePanel key="name" d={d} />,
    resume: <ResumePanel d={d} />,
    ai: <AiPanel d={d} />,
    apify: <ApifyPanel d={d} />,
    sites: <SitesPanel d={d} />,
    gmail: <GmailPanel d={d} />,
    search: <SearchPanel d={d} />,
    finish: <FinishPanel steps={steps} go={go} />,
  }[current.id];

  return (
    <div className="screen wide setup">
      <PageHeader title="Set up JobiFy" description="A few quick steps so JobiFy can find jobs and apply for you. You can leave and come back; your progress is saved." />
      <div className="setup-grid">
        <nav className="setup-nav card" aria-label="Setup steps">
          <div className="setup-nav-top">
            <span className="eyebrow">Progress</span>
            <span className="num">{doneCount} of {real.length}</span>
          </div>
          <div className="setup-bar" role="progressbar" aria-valuemin={0} aria-valuemax={real.length} aria-valuenow={doneCount} aria-label="Setup progress">
            <span style={{ width: `${(doneCount / real.length) * 100}%` }} />
          </div>
          <ol className="setup-steps">
            {steps.map((s, n) => (
              <li key={s.id}>
                <button type="button" className={`setup-item${s.id === current.id ? " on" : ""}${s.done ? " done" : ""}`} aria-current={s.id === current.id ? "step" : undefined} onClick={() => go(s.id)}>
                  <span className="setup-mark" aria-hidden="true">{s.done ? <Check size={14} /> : n + 1}</span>
                  <span className="main">
                    <span className="t">{s.title}{s.optional && <em> · optional</em>}</span>
                    <span className="xs muted">{s.done && s.detail ? s.detail : s.blurb}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <section className="setup-main card" aria-label={current.title}>
          <p className="setup-count xs muted">Step {i + 1} of {steps.length}</p>
          {panel}
          {current.id !== "finish" && (
            <div className="setup-foot">
              {prev ? <button type="button" className="btn ter" onClick={() => go(prev.id)}>Back</button> : <span />}
              {current.done
                ? <button type="button" className="btn pri" onClick={() => go(next.id)}>Continue</button>
                : <button type="button" className="btn sec" onClick={() => go(next.id)}>{current.optional ? "Skip for now" : "Do this later"}</button>}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
