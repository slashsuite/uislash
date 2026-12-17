// @vitest-environment jsdom
import { afterEach, assert, describe, expect, expectTypeOf, it, vi } from "vitest";
import { shellLayout } from "./dom.harness.js";
import { follows, render, screen, within, user } from "./render.harness.js";
import { EXPANDED_WIDTH, sidebarConstraint, splitConstraint } from "./layoutConstraints.js";
import { stickySplit } from "./stickyColumn.js";
import { ThreeColumnLayout } from "./index.js";
import { threeColumnConstraint } from "./layoutConstraints.js";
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

function observeFold() {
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
  return (width: number) => measure(width);
}

function renderFold(asideWidth: "xs" | "sm" | "md" | "third") {
  const resize = observeFold();
  render(
    <SideColumn asideWidth={asideWidth} fold asideLabel="Notes" aside={<input aria-label="Note" />}>
      <input aria-label="Draft" />
    </SideColumn>,
  );
  return resize;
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

const panels = {
  left: <input aria-label="Filter" />,
  right: <input aria-label="Note" />,
  leftLabel: "Inbox",
  rightLabel: "Details",
};
it.each([
  ["xs", "xs", 856, 1072],
  ["xs", "sm", 856, 1168],
  ["sm", "xs", 952, 1168],
  ["sm", "sm", 952, 1264],
] as const)(
  "reflows %s and %s panels at their container thresholds",
  (leftWidth, rightWidth, two, three) => {
    const resize = observeFold();
    render(
      <ThreeColumnLayout {...panels} leftWidth={leftWidth} rightWidth={rightWidth} sticky>
        Record
      </ThreeColumnLayout>,
    );
    const left = screen.getByRole("complementary", { name: "Inbox" });
    const right = screen.getByRole("complementary", { name: "Details" });
    const grid = shellLayout(left).row;
    assert.isNotNull(grid);
    expect(threeColumnConstraint(leftWidth, rightWidth)).toEqual({
      minContentWidth: three,
      localColumns: 3,
    });
    for (const width of [three, three - 1, two, two - 1]) {
      resize(width);
      expect(screen.getByRole("group")).toHaveProperty("open", width >= two);
    }
    for (const threshold of [two, three])
      expect(shellLayout(grid).utilities).toContain(`@[${threshold}px]:grid-cols-`);
    expect(shellLayout(left).utilities).toContain(`@[${two}px]:row-span-2`);
    expect(shellLayout(left).utilities).toContain(`@[${three}px]:row-span-1`);
    expect(shellLayout(right).utilities).toContain(`@[${two}px]:col-start-2`);
    expect(shellLayout(right).utilities).toContain(`@[${three}px]:col-start-3`);
    expect(shellLayout(left).utilities).toContain(`@[${two}px]:sticky`);
    expect(shellLayout(right).utilities).toContain(`@[${three}px]:sticky`);
  },
);

it("preserves the draft and right focus and moves left focus to the disclosure", async () => {
  const u = user();
  const resize = observeFold();
  render(
    <ThreeColumnLayout {...panels}>
      <input aria-label="Draft" />
    </ThreeColumnLayout>,
  );
  resize(640);
  await u.tab();
  const summary = screen.getByText("Inbox");
  expect(document.activeElement).toBe(summary);
  resize(1072);
  const draft = screen.getByLabelText("Draft");
  await u.type(draft, "Reply");
  const note = screen.getByLabelText("Note");
  await u.click(note);
  resize(640);
  expect(document.activeElement).toBe(note);
  resize(1072);
  expect(document.activeElement).toBe(note);
  expect(screen.getByLabelText("Draft")).toBe(draft);
  expect(draft).toHaveProperty("value", "Reply");
  await u.click(screen.getByLabelText("Filter"));
  resize(640);
  expect(document.activeElement).toBe(summary);
});

it("wraps long words in every slot and gives a nested split its own container", () => {
  const word = "x".repeat(500);
  render(
    <ThreeColumnLayout {...panels} left={word} right={word}>
      <SideColumn aside="Notes" asideLabel="Notes">
        {word}
      </SideColumn>
    </ThreeColumnLayout>,
  );
  expect(screen.getAllByText(word)).toHaveLength(3);
  const outer = shellLayout(screen.getByRole("complementary", { name: "Inbox" })).row;
  const inner = shellLayout(screen.getByRole("complementary", { name: "Notes" })).row;
  assert.isNotNull(outer);
  assert.isNotNull(inner);
  expect(shellLayout(outer).utilities).toContain("wrap-anywhere");
  const container = shellLayout(inner).row;
  assert.isNotNull(container);
  expect(shellLayout(container).utilities).toContain("@container");
  expect(outer.contains(container)).toBe(true);
});

it("requires both landmark names and restricts panel widths", () => {
  type Props = Parameters<typeof ThreeColumnLayout>[0];
  expectTypeOf<Omit<Props, "leftLabel">>().not.toMatchTypeOf<Props>();
  expectTypeOf<Omit<Props, "rightLabel">>().not.toMatchTypeOf<Props>();
  expectTypeOf<Props["leftWidth"]>().toEqualTypeOf<"xs" | "sm" | undefined>();
  expectTypeOf<Props["rightWidth"]>().toEqualTypeOf<"xs" | "sm" | undefined>();
});
