// @vitest-environment jsdom
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { shellLayout } from "./dom.harness.js";
import { assert, afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  AppShell,
  SideColumn,
  SidebarLayout,
  DetailLayout,
  ThreeColumnLayout,
  FullBleedLayout,
  useSidebarMode,
  type LayoutConstraint,
} from "./index.js";
import { useLayoutConstraint } from "./layoutConstraints.js";
import * as policy from "./sidebarPolicy.js";
import { act, render, screen } from "./render.harness.js";

const groups = [{ label: "Tools", items: [{ label: "Home", href: "/" }] }];
const rows = new Map<Element, (width: number) => void>();
let fixedWidth: number | undefined;
let callbacks = 0;
beforeEach(() => {
  fixedWidth = undefined;
  callbacks = 0;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: (entries: { contentRect: { width: number } }[]) => void) {}
      observe(target: Element) {
        if (!target.matches(":has(> main)")) return;
        const report = (width: number) => {
          callbacks++;
          this.callback([{ contentRect: { width } }]);
        };
        rows.set(target, report);
        if (fixedWidth !== undefined) report(fixedWidth);
      }
      disconnect() {}
    },
  );
});
afterEach(() => {
  rows.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function measure(width: number) {
  expect(rows.size).toBeGreaterThan(0);
  act(() => {
    for (const report of rows.values()) report(width);
  });
}
function Mode() {
  const { measured, mode } = useSidebarMode();
  return (
    <output>
      {mode} {String(measured)}
    </output>
  );
}
function Limit(props: LayoutConstraint) {
  useLayoutConstraint(props);
  return null;
}
const wide = <SideColumn aside="Facts">Record</SideColumn>;
const narrow = (
  <SideColumn aside="Facts" asideWidth="xs">
    Record
  </SideColumn>
);

const cappedPage = (extra: boolean) => (
  <AppShell bleed="full" sidenav={groups}>
    <Mode />
    {wide}
    {extra && <Limit minContentWidth={100} maxMode="rail" />}
  </AppShell>
);
it("combines the larger minimum with the lower cap and restores the prior mode on unmount", () => {
  const view = render(cappedPage(false));
  measure(1400);
  expect(screen.getByText("expanded true")).toBeTruthy();
  view.rerender(cappedPage(true));
  expect(screen.getByText("rail true")).toBeTruthy();
  measure(1151);
  expect(screen.getByText("overlay true")).toBeTruthy();
  measure(1400);
  view.rerender(cappedPage(false));
  expect(screen.getByText("expanded true")).toBeTruthy();
});
it("keeps one entry per layout through StrictMode effect replay", () => {
  const resolve = vi.spyOn(policy, "resolveSidebarPolicy");
  render(
    <StrictMode>
      <AppShell bleed="full" sidenav={groups}>
        {wide}
        <SidebarLayout aside="Links">Page</SidebarLayout>
      </AppShell>
    </StrictMode>,
  );
  measure(1200);
  expect(resolve.mock.lastCall?.[0].constraints).toEqual([
    { minContentWidth: 1048, localColumns: 2 },
    { minContentWidth: 904, localColumns: 2 },
  ]);
});
it("drops the old route and updates a mounted split when its width changes", () => {
  const view = render(
    <AppShell bleed="full" sidenav={groups}>
      <Mode />
      <DetailLayout title="Detail" aside="Facts">
        Record
      </DetailLayout>
    </AppShell>,
  );
  measure(1168);
  expect(screen.getByText("rail true")).toBeTruthy();
  view.rerender(
    <AppShell bleed="full" sidenav={groups}>
      <Mode />
      <SidebarLayout aside="Links">Page</SidebarLayout>
    </AppShell>,
  );
  expect(screen.getByText("expanded true")).toBeTruthy();
  view.rerender(
    <AppShell bleed="full" sidenav={groups}>
      <Mode />
      {wide}
    </AppShell>,
  );
  expect(screen.getByText("rail true")).toBeTruthy();
  view.rerender(
    <AppShell bleed="full" sidenav={groups}>
      <Mode />
      {narrow}
    </AppShell>,
  );
  expect(screen.getByText("expanded true")).toBeTruthy();
});
it("isolates two shells at the same width", () => {
  render(
    <>
      <AppShell sidenav={groups}>
        <Mode />
        {wide}
      </AppShell>
      <AppShell sidenav={groups}>
        <Mode />
        {narrow}
      </AppShell>
    </>,
  );
  // max-w-6xl less the two sm:px-6 gutters.
  measure(1104);
  expect(screen.getByText("overlay true")).toBeTruthy();
  expect(screen.getByText("rail true")).toBeTruthy();
});
it("stays unmeasured outside a shell and without a sidenav", () => {
  render(
    <>
      <Mode />
      {wide}
      <AppShell>
        <Mode />
        {narrow}
      </AppShell>
    </>,
  );
  expect(screen.getAllByText("overlay false")).toHaveLength(2);
  expect(rows.size).toBe(0);
});
it("hydrates the unmeasured server markup before publishing the mode", async () => {
  const errors = vi.spyOn(console, "error");
  const page = (
    <AppShell bleed="full" sidenav={groups}>
      <Mode />
      {wide}
    </AppShell>
  );
  const host = document.createElement("div");
  host.innerHTML = renderToString(page);
  expect(host.innerHTML).not.toContain("data-sidebar-mode");
  const root = await act(async () => hydrateRoot(host, page));
  expect(host.textContent).toContain("overlay false");
  measure(1200);
  expect(host.innerHTML).toContain('data-sidebar-mode="rail"');
  expect(errors).not.toHaveBeenCalled();
  act(() => root.unmount());
});
it("reports the shared row once and reuses its width when the preference flips the mode", () => {
  const resolve = vi.spyOn(policy, "resolveSidebarPolicy");
  fixedWidth = 1400;
  const view = render(
    <AppShell bleed="full" sidenav={groups}>
      <Mode />
    </AppShell>,
  );
  expect(screen.getByText("expanded true")).toBeTruthy();
  view.rerender(
    <AppShell bleed="full" sidenav={groups} sidebarPreference="rail">
      <Mode />
    </AppShell>,
  );
  expect(screen.getByText("rail true")).toBeTruthy();
  expect(resolve.mock.lastCall?.[0].width).toBe(1400);
  expect(callbacks).toBe(1);
});

const page = (aside?: string) => (
  <AppShell bleed="full" sidenav={groups}>
    <FullBleedLayout aside={aside}>Canvas</FullBleedLayout>
  </AppShell>
);
it("reserves 928px only while FullBleedLayout has an aside", () => {
  const resolve = vi.spyOn(policy, "resolveSidebarPolicy");
  const view = render(page("Facts"));
  measure(1200);
  expect(resolve.mock.lastCall?.[0].constraints).toEqual([
    { minContentWidth: 928, localColumns: 2 },
  ]);
  const panel = shellLayout(screen.getByText("Facts"));
  assert.isNotNull(panel.row);
  expect(panel.utilities).toContain("@[928px]:w-72");
  expect(shellLayout(panel.row).utilities).toContain("@[928px]:flex-row");
  view.rerender(page());
  expect(resolve.mock.lastCall?.[0].constraints).toEqual([]);
});

const workspace = (show: boolean) => (
  <AppShell aria-label="Workspace" bleed="full" sidenav={groups}>
    {show ? (
      <ThreeColumnLayout left="List" leftLabel="Inbox" right="Notes" rightLabel="Details">
        Record
      </ThreeColumnLayout>
    ) : (
      "Home"
    )}
  </AppShell>
);
it("keeps global navigation in overlay only while the three-column page is mounted", () => {
  const view = render(workspace(true));
  measure(1600);
  const shell = screen.getByLabelText("Workspace");
  expect(shell.getAttribute("data-sidebar-mode")).toBe("overlay");
  view.rerender(workspace(false));
  expect(shell.getAttribute("data-sidebar-mode")).toBe("expanded");
});

it("fits the rail on viewport resize before the next container observation", () => {
  render(cappedPage(false));
  measure(1400);
  const { row } = shellLayout(screen.getByRole("main"));
  assert.isNotNull(row);
  // 1311.5px of content is half a pixel short of the expanded threshold.
  row.style.width = "1359.5px";
  Object.defineProperty(row, "clientWidth", { value: 1360 });
  row.style.paddingLeft = "24px";
  row.style.paddingRight = "24px";
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
  expect(screen.getByText("rail true")).toBeTruthy();
  expect(callbacks).toBe(1);
});
