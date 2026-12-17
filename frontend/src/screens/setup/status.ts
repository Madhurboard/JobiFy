import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../../api/client";
import type { AnswerEntry, AppSettings, Connections, Home, Profile } from "../../api/types";
import { SIGN_IN_PORTALS } from "../../components/SignInButton";

export type StepId = "name" | "resume" | "ai" | "apify" | "sites" | "gmail" | "search" | "finish";

export interface StepInfo {
  id: StepId;
  title: string;
  /** One line for the step list. */
  blurb: string;
  /** Skipping it leaves the app working. */
  optional: boolean;
  done: boolean;
  detail?: string;
}

export interface ResumeInfo { name: string; size_bytes: number; modified_at: string }

/** Live state behind every step; each query refetches when its step saves, so the list ticks itself off. */
export function useSetupData() {
  const app = useQuery({ queryKey: ["app-settings"], queryFn: () => apiGet<AppSettings>("/api/settings/app") });
  const resume = useQuery({ queryKey: ["resume"], queryFn: () => apiGet<ResumeInfo>("/api/resume"), retry: false });
  const profiles = useQuery({ queryKey: ["profiles"], queryFn: () => apiGet<Profile[]>("/api/profiles") });
  const answers = useQuery({ queryKey: ["answers"], queryFn: () => apiGet<AnswerEntry[]>("/api/answers") });
  const home = useQuery({ queryKey: ["home"], queryFn: () => apiGet<Home>("/api/home") });
  const conns = useQuery({ queryKey: ["connections"], queryFn: () => apiGet<Connections>("/api/connections") });
  return { app, resume, profiles, answers, home, conns, loading: app.isPending || profiles.isPending || home.isPending || conns.isPending };
}
export type SetupData = ReturnType<typeof useSetupData>;

export function portalName(p: string): string {
  return p === "linkedin" ? "LinkedIn" : p.charAt(0).toUpperCase() + p.slice(1);
}

export function buildSteps(d: SetupData): StepInfo[] {
  const sites = (d.home.data?.worker.portals ?? []).filter((p) => SIGN_IN_PORTALS.includes(p.portal));
  const signedIn = sites.filter((p) => p.health === "ok");
  const ai = d.conns.data?.ai;
  const aiOk = !!ai && (ai.connected || !!ai.local?.use);
  const apify = d.conns.data?.apify;
  const gmail = d.conns.data?.gmail;
  const nProfiles = d.profiles.data?.length ?? 0;
  return [
    { id: "name", title: "About you", blurb: "The name on your emails", optional: true, done: !!d.app.data?.owner_name, detail: d.app.data?.owner_name || undefined },
    { id: "resume", title: "Resume", blurb: "The PDF every application starts from", optional: false, done: !!d.resume.data, detail: d.resume.data?.name },
    { id: "ai", title: "AI writing", blurb: "Drafts emails and tailors your resume", optional: false, done: aiOk, detail: aiOk ? (ai?.local?.use ? `Local · ${ai.local.model ?? "model"}` : ai?.provider ?? undefined) : undefined },
    { id: "apify", title: "Apify", blurb: "Finds jobs on LinkedIn, Indeed and careers pages", optional: true, done: !!apify?.connected, detail: apify?.connected ? `Cap $${apify.cap_usd} a month` : undefined },
    { id: "sites", title: "Job sites", blurb: "Sign in where JobiFy applies", optional: false, done: signedIn.length > 0, detail: signedIn.length ? `${signedIn.length} of ${sites.length} signed in` : undefined },
    { id: "gmail", title: "Gmail", blurb: "Sends emails, reads replies and codes", optional: true, done: !!gmail?.connected, detail: gmail?.connected ? (gmail.can_send ? "Connected" : "Read only") : undefined },
    { id: "search", title: "Search profile", blurb: "What to look for, and where", optional: false, done: nProfiles > 0, detail: nProfiles ? `${nProfiles} profile${nProfiles === 1 ? "" : "s"}` : undefined },
    { id: "finish", title: "Ready", blurb: "Start in Review mode", optional: false, done: false },
  ];
}
