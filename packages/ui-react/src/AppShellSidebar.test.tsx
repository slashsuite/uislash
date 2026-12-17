// @vitest-environment jsdom
import { renderToString } from "react-dom/server";
import { assert, afterEach, beforeEach, expect, it, vi } from "vitest";
import { NavGroups } from "./navGroups.js";
import {
  STICKY_ASIDE_LG,
  STICKY_SCROLL_LG,
  STICKY_BAR_LG,
  STICKY_FADE_LG,
  STICKY_INK_LG,
} from "./stickyColumn.js";
import { AppShell } from "./AppShell.js";
import type { LayoutConstraint } from "./sidebarPolicy.js";
import { SLIM_RAIL_PX, EXPANDED_RAIL_PX, useLayoutConstraint } from "./layoutConstraints.js";
import { shellLayout, stubPopover, unstubPopover, popoverOpen } from "./dom.harness.js";
import { act, render, screen, within, user, fireEvent, follows } from "./render.harness.js";

let reportWidth: (width: number) => void;
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: (entries: { contentRect: { width: number } }[]) => void) {}
      observe(target: Element) {
        if (target.matches(":has(> main)"))
          reportWidth = (width) => this.callback([{ contentRect: { width } }]);
      }
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});
function measure(width: number) {
  act(() => reportWidth(width));
}
function Limit(props: LayoutConstraint) {
  useLayoutConstraint(props);
  return null;
}
const tips = () =>
  screen
    .queryAllByRole("tooltip", { hidden: true })
    .filter(popoverOpen)
    .map((t) => t.textContent);
const withoutIds = (html: string) => html.replaceAll(/ id="[^"]+"/g, "");
const tools = [
  { label: "Work", mark: <svg aria-label="Logo" />, items: [{ label: "Inbox", href: "#inbox" }] },
  {
    label: "People",
    current: true,
    items: [
      { label: "Team", href: "#team" },
      { label: "Profile", href: "#profile", selected: true },
    ],
  },
];
const button = (name: string) => screen.getByRole("button", { name });
const rail = () => screen.getByRole("complementary");
function checkWidth(px: number) {
  expect(shellLayout(rail()).utilities).toContain("hidden shrink-0 lg:block");
  expect(shellLayout(rail()).utilities).toContain(`lg:w-${px / 4}`);
  expect(shellLayout(rail()).utilities).not.toMatch(/(?<!motion-safe:)transition/);
}
function pageLinks(count: number) {
  const links = screen.queryAllByRole("link").filter((link) => link.tabIndex >= 0);
  for (const { items } of tools)
    for (const { href } of items) {
      expect(links.filter((link) => link.getAttribute("href") === href)).toHaveLength(count);
    }
}
beforeEach(stubPopover);
afterEach(unstubPopover);

it("keeps the server rail and phone Menu identical with sidebar controls configured", () => {
  const plain = renderToString(<AppShell sidenav={tools}>Page</AppShell>);
  expect(
    renderToString(
      <AppShell
        sidenav={tools}
        sidebarPreference="rail"
        sidebarExpandLabel="More"
        sidebarCollapseLabel="Less"
        sidebarCloseLabel="Done"
      >
        Page
      </AppShell>,
    ),
  ).toBe(plain);
  // The original CSS-only rail, independent of measurement and preference.
  const original = renderToString(
    <aside aria-label="Site" className={`hidden shrink-0 lg:block lg:w-56 ${STICKY_ASIDE_LG}`}>
      <div className={`${STICKY_SCROLL_LG} ${STICKY_BAR_LG} ${STICKY_FADE_LG}`}>
        <div className={`py-8 ${STICKY_INK_LG}`}>
          <NavGroups
            collapsible
            label="Site"
            groups={tools.map(({ label, ...group }) => ({ ...group, title: label }))}
          />
        </div>
      </div>
    </aside>,
  );

  expect(withoutIds(plain)).toContain(withoutIds(original));
  expect(plain).toContain("hidden shrink-0 lg:block lg:w-56");
  expect(plain).not.toContain("Collapse navigation");
  vi.stubGlobal("ResizeObserver", undefined);
  render(
    <AppShell sidenav={tools} sidebarPreference="rail">
      Page
    </AppShell>,
  );
  checkWidth(224);
  expect(shellLayout(button("Menu")).utilities).toContain("lg:hidden");
  expect(within(rail()).queryByRole("button")).toBeNull();
});

it("keeps the form and preference across automatic mode changes and reports only user changes", async () => {
  const u = user();
  const changed = vi.fn();
  const page = (preference: "expanded" | "rail") => (
    <AppShell sidenav={tools} sidebarPreference={preference} onSidebarPreferenceChange={changed}>
      <Limit minContentWidth={640} />
      <input aria-label="Draft" />
    </AppShell>
  );
  const view = render(page("expanded"));
  const work = within(rail()).getAllByRole("group")[0];
  await u.click(within(rail()).getByText("Work"));
  measure(1000);
  checkWidth(EXPANDED_RAIL_PX);
  expect(within(rail()).getAllByRole("group")[0]).toBe(work);
  expect(work).toHaveProperty("open", true);
  const input = screen.getByRole("textbox");
  await u.type(input, "Hello");
  measure(700);
  expect(screen.queryByRole("complementary")).toBeNull();
  measure(1000);
  const collapse = button("Collapse navigation");
  expect(shellLayout(collapse).utilities).toContain("hidden lg:flex");
  expect(follows(collapse, screen.getByText("People", { selector: "aside span" }))).toBe(true);
  await u.click(collapse);
  expect(document.activeElement).toBe(button("Expand navigation"));
  checkWidth(SLIM_RAIL_PX);
  measure(700);
  expect(screen.queryByRole("complementary")).toBeNull();
  measure(1000);
  checkWidth(64);
  await u.click(button("Expand navigation"));
  expect(document.activeElement).toBe(button("Collapse navigation"));
  checkWidth(224);
  expect(screen.getByRole("textbox")).toBe(input);
  expect(input).toHaveProperty("value", "Hello");
  view.rerender(page("rail"));
  checkWidth(64);
  expect(changed.mock.calls).toEqual([["rail"], ["expanded"]]);
});

it("opens the requested tool, focuses its selected or first link and restores focus on dismiss", async () => {
  const u = user();
  render(
    <AppShell sidenav={tools} sidebarPreference="rail">
      Page
    </AppShell>,
  );
  measure(1000);
  const work = button("Work");
  expect(within(work).getByLabelText("Logo")).toBeTruthy();
  const people = button("People");
  expect(people.textContent).toBe("P");
  expect(people.getAttribute("aria-current")).toBe("true");
  expect(shellLayout(people).utilities).toContain("ring-2");
  expect(work.hasAttribute("aria-current")).toBe(false);
  await u.hover(work);
  expect(tips()).toEqual(["Work"]);
  await u.unhover(work);
  await u.click(button("Work"));
  expect(screen.getByRole("link", { name: "Inbox" })).toBe(document.activeElement);
  const panel = screen.getByRole("dialog", { name: "Site" });
  const [first, second] = within(panel).getAllByRole("group");
  expect(first).toHaveProperty("open", true);
  const summary = shellLayout(within(panel).getByText("Work")).row;
  assert.isNotNull(summary);
  expect(shellLayout(summary).utilities).toContain("grayscale");
  expect(second).toHaveProperty("open", false);

  await u.click(button("Close navigation"));
  expect(document.activeElement).toBe(work);
  await u.tab();
  expect(document.activeElement).toBe(people);
  expect(tips()).toEqual(["People"]);
  await u.keyboard("{Enter}");
  const profile = screen.getByRole("link", { name: "Profile" });
  expect(document.activeElement).toBe(profile);
  await u.click(profile);
  expect(screen.queryByRole("button", { name: "Close navigation" })).toBeNull();
  expect(document.activeElement).toBe(people);
});

it("opens temporarily when expansion cannot fit and forgets the panel once expanded", async () => {
  const u = user();
  const changed = vi.fn();
  render(
    <AppShell
      sidenav={tools}
      sidebarPreference="rail"
      onSidebarPreferenceChange={changed}
      sidebarExpandLabel="Show"
      sidebarCollapseLabel="Shrink"
      sidebarCloseLabel="Done"
    >
      <Limit minContentWidth={640} />
    </AppShell>,
  );
  measure(800);
  await u.click(button("Show"));
  await u.click(button("Done"));
  await u.click(button("Show"));
  expect(changed.mock.calls).toEqual([["expanded"]]);
  expect(button("Done")).toBeTruthy();
  measure(1000);
  expect(document.activeElement).toBe(button("Shrink"));
  measure(800);
  expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
});

it("keeps one set of destinations and a stable main as the header opens a native panel", async () => {
  const u = user();
  render(
    <AppShell brand={<a href="/">Brand</a>} sidenav={tools}>
      <Limit minContentWidth={640} />
    </AppShell>,
  );
  measure(1000);
  await u.click(within(rail()).getByText("Work"));
  pageLinks(1);
  measure(800);
  pageLinks(0);
  measure(700);
  pageLinks(0);
  const opener = within(screen.getByRole("banner")).getByRole("button", {
    name: "Expand navigation",
  });
  expect(shellLayout(opener).utilities).toContain("hidden lg:flex");
  expect(follows(opener, screen.getByRole("link", { name: "Brand" }))).toBe(true);
  expect(shellLayout(button("Menu")).utilities).toContain("lg:hidden");
  const main = screen.getByRole("main");
  const parent = shellLayout(main).row;
  const classes = shellLayout(main).utilities;
  await u.click(opener);
  const panel = screen.getByRole("dialog", { name: "Site" });
  expect(panel.getAttribute("popover")).toBe("auto");
  expect(popoverOpen(panel)).toBe(true);
  expect(shellLayout(panel).utilities).not.toMatch(/(?<!motion-safe:)transition/);
  await u.click(within(panel).getByText("Work"));
  pageLinks(1);
  expect(screen.getByRole("main")).toBe(main);
  expect(shellLayout(main).row).toBe(parent);
  expect(shellLayout(main).utilities).toBe(classes);
  // jsdom does not dispatch the browser's toggle after light dismiss.
  panel.hidePopover();
  fireEvent(panel, Object.assign(new Event("toggle"), { newState: "closed", oldState: "open" }));
  expect(document.activeElement).toBe(opener);
  expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
  pageLinks(0);
});

it("leaves focus on a field clicked outside the panel", async () => {
  const u = user();
  render(
    <AppShell sidenav={tools}>
      <Limit minContentWidth={640} />
      <input aria-label="Draft" />
    </AppShell>,
  );
  measure(700);
  await u.click(button("Expand navigation"));
  const panel = screen.getByRole("dialog", { name: "Site" });
  const field = screen.getByRole("textbox");
  await u.click(field);
  // jsdom does not fire the browser's light-dismiss toggle.
  panel.hidePopover();
  fireEvent(panel, Object.assign(new Event("toggle"), { newState: "closed", oldState: "open" }));
  expect(document.activeElement).toBe(field);
});

it("returns to the available control when the overlay outlives its opener", async () => {
  const u = user();
  render(
    <AppShell sidenav={tools}>
      <Limit minContentWidth={640} />
    </AppShell>,
  );
  measure(800);
  await u.click(button("Work"));
  const panel = screen.getByRole("dialog");
  measure(700);
  expect(screen.getByRole("dialog")).toBe(panel);
  await u.click(button("Close navigation"));
  expect(document.activeElement).toBe(button("Expand navigation"));
  await u.click(button("Expand navigation"));
  measure(800);
  await u.click(button("Close navigation"));
  expect(document.activeElement).toBe(button("Expand navigation"));
});
