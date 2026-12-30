// @vitest-environment jsdom
import { useContext } from "react";
import { FixedGroupControl, SegmentedControl } from "./SegmentedControl.js";
import { beforeEach, afterEach, expect, it } from "vitest";
import { render, screen, within, user, follows } from "./render.harness.js";
import { stubPopover, unstubPopover } from "./dom.harness.js";
import { AppShell } from "./AppShell.js";
import { observeSidebar, measure, tools, button, rail, checkWidth } from "./sidebar.harness.js";
import { useLayoutConstraint } from "./layoutConstraints.js";
observeSidebar();
beforeEach(stubPopover);
afterEach(unstubPopover);
function Limit() {
  useLayoutConstraint({ minContentWidth: 640 });
  return null;
}
function check(scope: HTMLElement) {
  const content = within(scope);
  expect(follows(content.getByText("Workspace"), content.getByText("People"))).toBe(true);
  expect(follows(content.getByText("People"), content.getByText("Settings"))).toBe(true);
}
const shell = (title: string, footer?: string) => (
  <AppShell sidenav={tools} sidenavOpen="all" sidenavFooter={footer}>
    {title}
  </AppShell>
);
it("starts all desktop groups open and respects a close across renders", async () => {
  const u = user();
  const { rerender } = render(shell("Home"));
  measure(1000);
  const site = within(rail());
  expect(site.getAllByRole("group")[0]).toHaveProperty("open", true);
  expect(site.getAllByRole("group")[1]).toHaveProperty("open", true);
  await u.click(site.getByText("Work"));
  rerender(shell("Next", "Settings"));
  expect(site.getByText("Settings")).toBeTruthy();
  expect(site.getAllByRole("group")[0]).toHaveProperty("open", false);
});

it("puts shared slots around groups in the rail, Menu and overlay but leaves slim buttons alone", async () => {
  const u = user();
  render(
    <AppShell
      sidenav={tools}
      sidenavHeader={<strong>Workspace</strong>}
      sidenavFooter={<span>Settings</span>}
      sidenavOpen="all"
      menuControls="Account"
    >
      Home
    </AppShell>,
  );
  measure(1000);
  check(rail());
  const banner = screen.getByRole("banner");
  check(banner);
  expect(follows(within(banner).getByText("Settings"), within(banner).getByText("Account"))).toBe(
    true,
  );
  await u.click(button("Collapse navigation"));
  expect(within(rail()).queryByText("Workspace")).toBeNull();
  expect(within(rail()).queryByText("Settings")).toBeNull();
  await u.click(button("People"));
  const overlay = screen.getByRole("dialog");
  check(overlay);
  expect(within(overlay).getAllByRole("group")[0]).toHaveProperty("open", false);
});

it.each([40, 49])("fits the expanded and slim rail with a %ipx gap before overlay", (gap) => {
  render(
    <AppShell sidenav={tools} sidenavDivider={gap === 49}>
      <Limit />
    </AppShell>,
  );
  measure(640 + 224 + gap);
  checkWidth(224);
  measure(640 + 224 + gap - 1);
  checkWidth(64);
  measure(640 + 64 + gap);
  checkWidth(64);
  measure(640 + 64 + gap - 1);
  expect(screen.queryByRole("complementary")).toBeNull();
});

it("keeps fixed sections open even when the page asks for more room", () => {
  render(
    <AppShell
      sidenavMode="fixed"
      sidenav={[
        ...tools,
        {
          label: "Settings",
          control: "Scope",
          placement: "end",
          items: [{ label: "Tokens", href: "#tokens", icon: <span>Key</span>, count: 2 }],
        },
      ]}
      sidenavFooter="Account"
    >
      <Limit />
    </AppShell>,
  );
  const site = within(rail());
  expect(site.getAllByRole("link")).toHaveLength(4);
  expect(site.queryByRole("button")).toBeNull();
  const token = site.getByRole("link", { name: "Tokens 2" });
  expect(within(token).getByText("Key")).toBeTruthy();
  expect(site.queryByRole("group")).toBeNull();
  expect(follows(site.getByText("Scope"), token)).toBe(true);
  expect(follows(token, site.getByText("Account"))).toBe(true);
  expect(site.getByRole("link", { name: "Profile" }).getAttribute("aria-current")).toBe("page");
});

function Environment({ choose }: { choose: (value: string) => void }) {
  const fixed = useContext(FixedGroupControl);
  return (
    <SegmentedControl
      label={fixed ? "Group environment" : "Page environment"}
      items={[
        { label: "Live", value: "live" },
        { label: "Test", value: "test" },
      ]}
      value="live"
      onChange={choose}
    />
  );
}

it("limits the quiet environment switch to the fixed control slot", async () => {
  const selections: string[] = [];
  const environment = <Environment choose={(value) => selections.push(value)} />;
  render(
    <AppShell
      sidenavMode="fixed"
      sidenav={[
        { label: "Projects", control: environment, items: [{ label: "List", href: "#list" }] },
      ]}
    >
      {environment}
    </AppShell>,
  );
  const group = within(rail()).getByRole("radiogroup", { name: "Group environment" });
  const page = within(screen.getByRole("main")).getByRole("radiogroup", {
    name: "Page environment",
  });
  const u = user();
  await u.click(within(group).getByRole("radio", { name: "Test" }));
  await u.click(within(page).getByRole("radio", { name: "Test" }));
  expect(selections).toEqual(["test", "test"]);
});
