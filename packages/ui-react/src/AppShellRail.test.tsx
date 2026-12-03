// @vitest-environment jsdom
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AppShell } from "./AppShell.js";
import type { AppShellNavGroup } from "./AppShellRail.js";
import { follows, render, screen, within } from "./render.harness.js";

const groups: AppShellNavGroup[] = [
  {
    label: "Alpha",
    mark: <svg role="img" aria-label="Alpha logo" />,
    items: [{ label: "Home", href: "/a" }],
  },
  {
    label: "Beta",
    current: true,
    items: [
      { label: "Overview", href: "/b", selected: true },
      { label: "Docs", href: "/b/docs" },
    ],
  },
];

function shell(extra: Partial<{ sidenavLabel: string }> = {}) {
  return (
    <AppShell brand={<a href="/">Brand</a>} sidenav={groups} {...extra}>
      page
    </AppShell>
  );
}

/** The rail's `n`th group, a `<details>`, in markup order. */
function railGroup(n: number): HTMLDetailsElement {
  const rail = screen.getByRole("complementary", { name: "Site" });
  const found = within(rail).getAllByRole("group")[n];
  if (!(found instanceof HTMLDetailsElement)) throw new Error(`no group ${n}`);
  return found;
}

describe("AppShell sidenav", () => {
  it("draws the groups in a rail named Site and again in the Menu", () => {
    render(shell());
    const rail = screen.getByRole("complementary", { name: "Site" });
    expect(within(rail).getAllByRole("group")).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Docs", hidden: true })).toHaveLength(2);
    expect(screen.getAllByRole("group", { hidden: true })).toHaveLength(4);
  });

  it("names the rail with sidenavLabel", () => {
    render(shell({ sidenavLabel: "Tools" }));
    expect(screen.getByRole("complementary", { name: "Tools" })).not.toBeNull();
  });

  it("marks the selected page current and hides the mark from assistive tech", () => {
    render(shell());
    const rail = screen.getByRole("complementary", { name: "Site" });
    expect(within(rail).getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(
      within(rail).getByRole("link", { name: "Docs" }).getAttribute("aria-current"),
    ).toBeNull();
    expect(within(rail).queryByRole("img", { name: "Alpha logo" })).toBeNull();
  });

  it("opens only the current group in the server's markup", () => {
    const html = renderToString(shell());
    // Two copies of two groups (the rail's and the Menu's); only Beta's are open.
    expect(html.match(/<details/g)).toHaveLength(4);
    expect(html.match(/<details open=""/g)).toHaveLength(2);
    expect(html).toMatch(/<details open=""[^>]*><summary[^>]*>(?:(?!<\/summary>).)*Beta/);
  });

  it("has no duplicate ids in the server's markup", () => {
    const ids = [...renderToString(shell()).matchAll(/ id="([^"]+)"/g)].map((found) => found[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps a group the user opened open across a re-render", () => {
    const { rerender } = render(shell());
    expect(railGroup(0).open).toBe(false);
    railGroup(0).open = true;
    rerender(shell({ sidenavLabel: "Site" }));
    expect(railGroup(0).open).toBe(true);
    expect(railGroup(1).open).toBe(true);
  });

  it("has a Menu button with only a sidenav", () => {
    render(shell());
    expect(within(screen.getByRole("banner")).getByRole("button", { name: "Menu" })).not.toBeNull();
  });

  it("orders the brand, the rail and main", () => {
    render(shell());
    const brand = screen.getByRole("link", { name: "Brand" });
    const rail = screen.getByRole("complementary", { name: "Site" });
    const main = screen.getByRole("main");
    expect(follows(brand, rail)).toBeTruthy();
    expect(follows(rail, main)).toBeTruthy();
    expect(within(main).getByText("page")).not.toBeNull();
  });

  it("takes no nav, subnav or subnavPlacement beside a sidenav", () => {
    const misuse = [
      // @ts-expect-error a sidenav is the whole navigation
      <AppShell key="nav" sidenav={groups} nav={<nav />}>
        x
      </AppShell>,
      // @ts-expect-error a sidenav is the whole navigation
      <AppShell key="subnav" sidenav={groups} subnav={<nav />}>
        x
      </AppShell>,
      // @ts-expect-error a sidenav is the whole navigation
      <AppShell key="placement" sidenav={groups} subnavPlacement="row">
        x
      </AppShell>,
      // @ts-expect-error sidenavLabel names a sidenav, so it needs one
      <AppShell key="label" sidenavLabel="Site">
        x
      </AppShell>,
    ];
    expect(misuse).toHaveLength(4);
  });
});
