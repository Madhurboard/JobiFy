import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { uploadResume } from "../api/resume";
import { HOME_FIXTURE, NAUKRI_PORTAL } from "../test/fixtures";
import { mockFetch, renderAt } from "../test/setup";

const conns = (over: object = {}) => ({
  google: true,
  gmail: { connected: false },
  workday_tenants: [],
  ai: { provider: null, model: null, connected: false, local: { use: false, model: null } },
  apify: { connected: false, cap_usd: 5, used_usd: 0, sources: [] },
  ...over,
});
const base = (over: Record<string, unknown> = {}) => ({
  "/api/me": { email: "a@b.c", name: "" },
  "/api/settings/app": { owner_name: "" },
  "/api/resume": 404,
  "/api/profiles": [],
  "/api/answers": [],
  "/api/home": { ...HOME_FIXTURE, worker: { paused: false, portals: [{ ...NAUKRI_PORTAL, health: "login" }] } },
  "/api/connections": conns(),
  ...over,
});

describe("Setup guide", () => {
  test("opens on the first required step that is not done, and shows progress", async () => {
    mockFetch(base());
    renderAt("/setup");
    expect(await screen.findByRole("heading", { name: "Add your resume" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Setup progress" })).toHaveAttribute("aria-valuenow", "0");
    expect(within(screen.getByRole("navigation", { name: "Setup steps" })).getByRole("button", { name: /Resume/ })).toHaveAttribute("aria-current", "step");
  });

  test("a finished step ticks off from live state and offers Continue", async () => {
    mockFetch(base({ "/api/resume": { name: "cv.pdf", size_bytes: 2048, modified_at: "2026-12-01T00:00:00Z" } }));
    renderAt("/setup?step=resume");
    expect(await screen.findByRole("status")).toHaveTextContent("cv.pdf");
    expect(screen.getByRole("progressbar", { name: "Setup progress" })).toHaveAttribute("aria-valuenow", "1");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("heading", { name: "Connect an AI" })).toBeInTheDocument();
  });

  test("an optional step can be skipped", async () => {
    mockFetch(base());
    renderAt("/setup?step=apify");
    expect(await screen.findByRole("heading", { name: "Connect Apify" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(await screen.findByRole("heading", { name: "Sign in to job sites" })).toBeInTheDocument();
  });

  test("the Apify step saves the token", async () => {
    const calls = mockFetch(base({ "PUT /api/connections/apify": 204 }));
    renderAt("/setup?step=apify");
    await userEvent.type(await screen.findByLabelText("API token"), "  apify_api_abc ");
    await userEvent.click(screen.getByRole("button", { name: "Save token" }));
    await waitFor(() => expect(calls).toContainEqual(["PUT", "/api/connections/apify", { token: "apify_api_abc" }]));
  });

  test("the AI step saves a provider key, and local mode explains a missing Ollama", async () => {
    const calls = mockFetch(base({ "PUT /api/connections/ai": 204, "/api/connections/ai/local/models": [503, { detail: "The local AI (Ollama) isn't running on this Mac" }] }));
    renderAt("/setup?step=ai");
    await userEvent.selectOptions(await screen.findByLabelText("Provider"), "gemini");
    await userEvent.type(screen.getByLabelText("API key"), "k-123");
    await userEvent.click(screen.getByRole("button", { name: "Save key" }));
    await waitFor(() => expect(calls).toContainEqual(["PUT", "/api/connections/ai", { provider: "gemini", key: "k-123" }]));
    await userEvent.click(screen.getByRole("button", { name: "Local (this Mac)" }));
    expect(await screen.findByText(/Ollama/)).toBeInTheDocument();
  });

  test("the last step lists what is still needed and links to Review", async () => {
    mockFetch(base());
    renderAt("/setup?step=finish");
    expect(await screen.findByRole("heading", { name: "Almost there" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Review" })).toHaveAttribute("href", "/review");
    await userEvent.click(screen.getAllByRole("button", { name: "Finish" })[0]);
    expect(await screen.findByRole("heading", { name: "Add your resume" })).toBeInTheDocument();
  });

  test("uploadResume sends the PDF as the raw body and surfaces the server's reason", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ name: "resume.pdf", size_bytes: 9, modified_at: "x" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["%PDF-1.4"], "cv.pdf", { type: "application/pdf" });
    await expect(uploadResume(file)).resolves.toMatchObject({ name: "resume.pdf" });
    expect(fetchMock).toHaveBeenCalledWith("/api/resume", expect.objectContaining({ method: "PUT", body: file }));
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ detail: "The resume must be a PDF file" }), { status: 415 })));
    await expect(uploadResume(file)).rejects.toThrow("The resume must be a PDF file");
  });
});
