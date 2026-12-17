// @vitest-environment jsdom
import { afterEach, assert, describe, expect, it, vi } from "vitest";
import { shellLayout } from "./dom.harness.js";
import { follows, render, screen, within, user } from "./render.harness.js";
import { EXPANDED_WIDTH, sidebarConstraint, splitConstraint } from "./layoutConstraints.js";
import { stickySplit } from "./stickyColumn.js";
import { SideColumn } from "./SideColumn.js";

describe("SideColumn", () => {
  it("reads the main area, then the aside in its own landmark", () => {
    render(
      <SideColumn aside={<p>ASIDE</p>}>
        <p>MAIN</p>
      </SideColumn>,
    );
    const aside = screen.getByRole("complementary");
    expect(within(aside).getByText("ASIDE")).not.toBeNull();
    expect(within(aside).queryByText("MAIN")).toBeNull();
    expect(follows(screen.getByText("MAIN"), screen.getByText("ASIDE"))).toBeTruthy();
  });

  it("shows the aside with no disclosure and leaves it unnamed without asideLabel", () => {
    render(
      <SideColumn aside={<p>ASIDE</p>}>
        <p>MAIN</p>
      </SideColumn>,
    );
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.getByRole("complementary").hasAttribute("aria-label")).toBe(false);
  });

  it("folds the aside behind a closed disclosure named by asideLabel with fold, summary first", () => {
    render(
      <SideColumn aside={<p>ASIDE</p>} asideLabel="Ask the reply agent" fold>
        <p>MAIN</p>
      </SideColumn>,
    );
    const fold = within(screen.getByRole("complementary")).getByRole("group");
    expect(fold.hasAttribute("open")).toBe(false);
    const summary = within(fold).getByText("Ask the reply agent");
    expect(follows(screen.getByText("MAIN"), summary)).toBeTruthy();
    expect(follows(summary, screen.getByText("ASIDE"))).toBeTruthy();
  });

  it("names the aside's landmark with asideLabel", () => {
    render(
      <SideColumn aside={<p>ASIDE</p>} asideLabel="Ask the reply agent">
        <p>MAIN</p>
      </SideColumn>,
    );
    expect(screen.getByRole("complementary", { name: "Ask the reply agent" })).not.toBeNull();
  });

  it("names the landmark with asideLabel alone and does not fold it", () => {
    render(
      <SideColumn aside={<p>ASIDE</p>} asideLabel="Filters">
        <p>MAIN</p>
      </SideColumn>,
    );
    const aside = screen.getByRole("complementary", { name: "Filters" });
    expect(within(aside).queryByRole("group")).toBeNull();
    expect(within(aside).getByText("ASIDE")).not.toBeNull();
  });

  it("reads the aside first with side start", () => {
    render(
      <SideColumn aside={<p>ASIDE</p>} side="start">
        <p>MAIN</p>
      </SideColumn>,
    );
    expect(follows(screen.getByText("ASIDE"), screen.getByText("MAIN"))).toBeTruthy();
  });

  it("asks for asideLabel when it folds", () => {
    const view = (
      // @ts-expect-error fold needs asideLabel to name the disclosure
      <SideColumn aside="ASIDE" fold>
        MAIN
      </SideColumn>
    );
    expect(view).not.toBeNull();
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderFold(asideWidth: "xs" | "sm" | "md" | "third") {
  let measure: (width: number) => void;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private report: (entries: { contentRect: { width: number } }[]) => void) {}
      observe(target: Element) {
        if (
          target instanceof HTMLElement &&
          shellLayout(target).utilities.split(" ").includes("@container")
        )
          measure = (width) => this.report([{ contentRect: { width } }]);
      }
      disconnect() {}
    },
  );
  render(
    <SideColumn asideWidth={asideWidth} fold asideLabel="Notes" aside={<input aria-label="Note" />}>
      <input aria-label="Draft" />
    </SideColumn>,
  );
  return (width: number) => measure(width);
}

it.each([
  ["xs", 856, 192],
  ["sm", 952, 288],
  ["third", 984, 320],
  ["md", 1048, 384],
] as const)(
  "opens the %s disclosure exactly when the grid fits",
  (width, threshold, asideWidth) => {
    // Every inline layout must leave the same minimum as the sidebar layout.
    const mainMinimum = sidebarConstraint.minContentWidth - EXPANDED_WIDTH;
    expect(splitConstraint(width).minContentWidth).toBe(mainMinimum + asideWidth + 24);
    for (const utility of Object.values(stickySplit[threshold]).join(" ").split(" ")) {
      expect(utility.startsWith(`@[${threshold}px]:`)).toBe(true);
    }
    const resize = renderFold(width);
    const details = screen.getByRole("group");
    const grid = shellLayout(screen.getByRole("complementary")).row;
    assert.isNotNull(grid);
    expect(shellLayout(grid).utilities).toContain(`@[${threshold}px]:grid-cols-`);
    expect(shellLayout(screen.getByText("Notes")).utilities).toContain(`@[${threshold}px]:hidden`);
    resize(threshold);
    expect(details).toHaveProperty("open", true);
    resize(threshold - 1);
    expect(details).toHaveProperty("open", false);
  },
);

it("returns focus to the summary and retains both drafts across a fold", async () => {
  const u = user();
  const resize = renderFold("xs");
  resize(856);
  const draft = screen.getByLabelText("Draft");
  const note = screen.getByLabelText("Note");
  await u.type(draft, "Reply");
  await u.type(note, "Private");
  resize(855);
  const summary = screen.getByText("Notes");
  expect(document.activeElement).toBe(summary);
  await u.click(summary);
  resize(854);
  expect(screen.getByRole("group")).toHaveProperty("open", true);
  resize(856);
  expect(screen.getByLabelText("Draft")).toBe(draft);
  expect(screen.getByLabelText("Note")).toBe(note);
  expect(draft).toHaveProperty("value", "Reply");
  expect(note).toHaveProperty("value", "Private");
});
