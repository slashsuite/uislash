// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { announcedPercent, ProgressBar, sharePercent } from "./ProgressBar.js";
import { render, screen } from "./render.harness.js";

const valueOf = (bar: HTMLElement) => bar.getAttribute("aria-valuenow");

describe("ProgressBar", () => {
  it("is a named progressbar with its percentage as the value", () => {
    render(<ProgressBar value={40} label="Kitchen funded" />);
    const bar = screen.getByRole("progressbar", { name: "Kitchen funded" });
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(valueOf(bar)).toBe("40");
  });

  it("measures against max", () => {
    render(<ProgressBar value={3} max={12} label="x" />);
    expect(valueOf(screen.getByRole("progressbar"))).toBe("25");
  });

  it("holds the value between 0 and 100", () => {
    render(
      <>
        <ProgressBar value={250} label="over" />
        <ProgressBar value={-5} label="under" />
        <ProgressBar value={5} max={0} label="no total" />
      </>,
    );
    expect(valueOf(screen.getByRole("progressbar", { name: "over" }))).toBe("100");
    expect(valueOf(screen.getByRole("progressbar", { name: "under" }))).toBe("0");
    expect(valueOf(screen.getByRole("progressbar", { name: "no total" }))).toBe("0");
  });
});

describe("percentages", () => {
  it("draws the exact share but announces a whole percent", () => {
    expect(sharePercent(1, 3)).toBeCloseTo(33.33, 1);
    expect(announcedPercent(1, 3)).toBe(33);
    expect(announcedPercent(2, 3)).toBe(67);
  });

  it("never rounds to a full or empty bar that is not", () => {
    expect(announcedPercent(995, 1000)).toBe(99);
    expect(announcedPercent(1, 1000)).toBe(1);
    expect(announcedPercent(1000, 1000)).toBe(100);
    expect(announcedPercent(0, 1000)).toBe(0);
    expect(sharePercent(996, 1000)).toBeCloseTo(99.6, 5);
  });

  it("announces the rounded share on the bar", () => {
    render(<ProgressBar value={996} max={1000} label="x" />);
    expect(valueOf(screen.getByRole("progressbar"))).toBe("99");
  });
});

describe("ProgressBar markers", () => {
  const goal = { value: 80, label: "Goal 80%" };
  const baseline = { value: 35, label: "Baseline 35%" };
  it("keeps an unmarked bar as the root without a description", () => {
    render(<ProgressBar id="orders" label="Orders" value={60} />);
    const bar = screen.getByRole("progressbar");
    expect(bar.id).toBe("orders");
    expect(bar.getAttribute("aria-describedby")).toBeNull();
  });
  it("lists baseline before goal and describes the unchanged percentage", () => {
    render(
      <ProgressBar label="Orders" value={60} goal={goal} baseline={baseline} data-testid="row" />,
    );
    const bar = screen.getByRole("progressbar", { description: "Baseline 35% Goal 80%" });
    expect(valueOf(bar)).toBe("60");
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Baseline 35%",
      "Goal 80%",
    ]);
    // The wrapper around the bar and key has no role or accessible name.
    expect(screen.getByTestId("row").contains(bar)).toBe(true);
    expect(screen.getByTestId("row").contains(screen.getByRole("list"))).toBe(true);
  });
  it("reads a caller's description first", () => {
    render(
      <>
        <span id="other">Last week</span>
        <ProgressBar
          aria-describedby="other"
          label="Orders"
          value={60}
          goal={goal}
          baseline={baseline}
        />
      </>,
    );
    expect(
      screen.getByRole("progressbar", { description: "Last week Baseline 35% Goal 80%" }),
    ).toBeTruthy();
  });
  it.each([
    ["goal", 80, 100, "80%"],
    ["baseline", 3, 12, "25%"],
    ["goal", 150, 100, "100%"],
    ["baseline", -10, 100, "0%"],
    ["goal", 80, 0, "0%"],
  ] as const)("places a single %s at %i of %i", (kind, value, max, left) => {
    render(
      <ProgressBar label="Orders" value={60} max={max} {...{ [kind]: { value, label: kind } }} />,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    const ticks = screen.getAllByText("", { selector: "[data-marker]" });
    expect(ticks).toHaveLength(1);
    expect(ticks[0]?.getAttribute("data-marker")).toBe(kind);
    expect(ticks[0]?.style.left).toBe(left);
  });
  it("hides the ticks and key while loading", () => {
    render(<ProgressBar loading label="Orders" value={60} goal={goal} baseline={baseline} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByText("", { selector: "[data-marker]" })).toBeNull();
  });
});
