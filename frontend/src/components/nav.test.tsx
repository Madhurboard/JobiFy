import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { HOME_FIXTURE } from "../test/fixtures";
import { mockFetch, renderAt } from "../test/setup";
import { Skeleton } from "./Skeleton";
import { SIDEBAR_KEY } from "./Sidebar";

const ROUTES = { "/api/me": { email: "o@example.com" }, "/api/home": { ...HOME_FIXTURE, owner_name: "Asha" } };

function viewport(wide: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: wide && q.includes("900px"),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

test("below 900px the tab bar renders and the sidebar does not", async () => {
  viewport(false);
  mockFetch(ROUTES);
  renderAt("/");
  const nav = await screen.findByRole("navigation", { name: "Main" });
  expect(nav).toHaveClass("tabs");
  expect(screen.queryByRole("complementary", { name: "Sidebar" })).toBeNull();
});

test("the tab bar has 5 items with accessible names", async () => {
  viewport(false);
  mockFetch(ROUTES);
  renderAt("/");
  const nav = await screen.findByRole("navigation", { name: "Main" });
  for (const name of ["Home", "Review", "Tracker", "Analytics", "Profile"]) {
    expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
  }
  expect(within(nav).getAllByRole("link")).toHaveLength(5);
});

test("at 900px and wider the sidebar renders with the owner block, and no tab bar", async () => {
  viewport(true);
  mockFetch(ROUTES);
  renderAt("/");
  const side = await screen.findByRole("complementary", { name: "Sidebar" });
  expect(within(side).getAllByRole("link")).toHaveLength(5);
  expect(await within(side).findByText("Asha")).toBeInTheDocument();
  expect(within(side).queryByRole("status")).toBeNull(); // no running indicator
  await waitFor(() => expect(side.querySelector(".badge")).toHaveTextContent("3"));
  expect(document.querySelector("nav.tabs")).toBeNull();
});

test("the sidebar owner block shows Paused when the worker is paused", async () => {
  viewport(true);
  mockFetch({ ...ROUTES, "/api/home": { ...HOME_FIXTURE, owner_name: "", worker: { ...HOME_FIXTURE.worker, paused: true } } });
  renderAt("/");
  const side = await screen.findByRole("complementary", { name: "Sidebar" });
  expect(await within(side).findByText("Automation paused")).toBeInTheDocument();
});

test("the sidebar is a hover rail, and pinning it open is remembered", async () => {
  viewport(true);
  mockFetch(ROUTES);
  const { unmount } = renderAt("/");
  const side = await screen.findByRole("complementary", { name: "Sidebar" });
  expect(side).not.toHaveClass("open");
  expect(within(side).getByRole("link", { name: "Review" })).toBeInTheDocument(); // still named when it is a rail
  await userEvent.hover(side);
  expect(side).toHaveClass("open");
  await userEvent.unhover(side);
  expect(side).not.toHaveClass("open");
  await userEvent.click(screen.getByRole("button", { name: "Pin sidebar" }));
  expect(side).toHaveClass("pinned");
  expect(localStorage.getItem(SIDEBAR_KEY)).toBe("1");
  unmount();
  mockFetch(ROUTES);
  renderAt("/");
  const again = await screen.findByRole("complementary", { name: "Sidebar" });
  expect(again).toHaveClass("pinned");
  await userEvent.click(screen.getByRole("button", { name: "Unpin sidebar" }));
  expect(again).not.toHaveClass("pinned");
  expect(localStorage.getItem(SIDEBAR_KEY)).toBe("0");
});

test("the top bar carries the home link, the sidebar pin and no section crumb", async () => {
  viewport(true);
  mockFetch(ROUTES);
  renderAt("/tracker");
  const bar = await screen.findByRole("banner");
  expect(within(bar).getByRole("link", { name: "JobiFy home" })).toBeInTheDocument();
  expect(within(bar).getByRole("button", { name: "Pin sidebar" })).toBeInTheDocument();
  expect(within(bar).queryByLabelText("Current section")).toBeNull();
});

test("the Analytics route renders the page", async () => {
  viewport(false);
  mockFetch(ROUTES);
  renderAt("/analytics");
  expect(await screen.findByRole("heading", { level: 2, name: "Analytics" })).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Range" })).toBeInTheDocument();
});

test("Skeleton is announced as busy", () => {
  render(<Skeleton />);
  const s = screen.getByRole("status", { name: "Loading" });
  expect(s).toHaveAttribute("aria-busy", "true");
});

test("EmptyState shows its action and ErrorState retries", async () => {
  const { EmptyState } = await import("./EmptyState");
  const { ErrorState } = await import("./ErrorState");
  const { Inbox } = await import("lucide-react");
  const act = vi.fn();
  const retry = vi.fn();
  render(<><EmptyState icon={Inbox} title="Nothing here" hint="Come back later" action={{ label: "Do it", onClick: act }} /><ErrorState message="boom" onRetry={retry} /></>);
  await userEvent.click(screen.getByRole("button", { name: "Do it" }));
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(act).toHaveBeenCalledOnce();
  expect(retry).toHaveBeenCalledOnce();
  expect(screen.getByRole("alert")).toHaveTextContent("boom");
});
