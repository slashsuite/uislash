// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen, within } from "./render.harness.js";
import { Tabs } from "./Tabs.js";

// The quiet look itself (grey and faded, back to colour on hover and focus) is CSS, which jsdom does
// not apply and the testing lint keeps out of these tests; the visual check shoots it
// (Layout/AppShell, SubnavInRow). This holds what `quietMarks` must not change.
describe("Tabs quietMarks", () => {
  const items = ["Builds", "Shots"].map((label, i) => ({
    label: (
      <>
        <img alt="" src="data:," />
        {label}
      </>
    ),
    href: `#${label}`,
    selected: i === 1,
  }));

  it("keeps each tab named by its label and the current tab marked", () => {
    render(<Tabs label="Main" items={items} quietMarks />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    const builds = within(nav).getByRole("link", { name: "Builds" });
    const shots = within(nav).getByRole("link", { name: "Shots" });
    expect(shots.getAttribute("aria-current")).toBe("page");
    expect(builds.getAttribute("aria-current")).toBeNull();
  });
});
