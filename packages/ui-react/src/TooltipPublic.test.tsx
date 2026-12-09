// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubPopover, unstubPopover } from "./dom.harness.js";
import { render, screen, user } from "./render.harness.js";
import { Tooltip } from "./Tooltip.js";

// The public Tooltip on inline content. `stubPopover` gives jsdom the popover API and anchor
// positioning, so the tooltip takes its enhanced path.

/** The accessible description: the text of the elements `aria-describedby` names, in order. */
function description(element: Element | null): string {
  const ids = element?.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
  return ids
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .filter(Boolean)
    .join(" ");
}

const term = () => screen.getByText("seat");

describe("Tooltip", () => {
  beforeEach(stubPopover);
  afterEach(unstubPopover);

  it("shows its text on keyboard focus, as the trigger's description", async () => {
    render(<Tooltip text="Counted monthly">seat</Tooltip>);
    expect(screen.queryByRole("tooltip")).toBeNull();
    await user().tab();
    expect(document.activeElement).toBe(term());
    expect(screen.getByRole("tooltip").textContent).toBe("Counted monthly");
    expect(description(term())).toBe("Counted monthly");
  });

  it("keeps the native title and draws no tooltip without anchor positioning", () => {
    const supports = vi.spyOn(CSS, "supports").mockReturnValue(false);
    render(<Tooltip text="Counted monthly">seat</Tooltip>);
    expect(term().getAttribute("title")).toBe("Counted monthly");
    expect(screen.queryAllByRole("tooltip", { hidden: true })).toEqual([]);
    supports.mockRestore();
  });

  it("opens on a touch tap, and the next tap elsewhere closes it", async () => {
    render(
      <>
        <Tooltip text="Counted monthly">seat</Tooltip>
        <p>Elsewhere</p>
      </>,
    );
    const u = user();
    await u.pointer({ keys: "[TouchA]", target: term() });
    expect(screen.getByRole("tooltip").textContent).toBe("Counted monthly");
    await u.pointer({ keys: "[TouchA]", target: screen.getByText("Elsewhere") });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("closes on Escape and keeps the focus on the trigger", async () => {
    render(<Tooltip text="Counted monthly">seat</Tooltip>);
    const u = user();
    await u.tab();
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(document.activeElement).toBe(term());
  });

  it("passes data-* and aria-* to the trigger", () => {
    render(
      <>
        <span id="more">Per person</span>
        <Tooltip text="Counted monthly" data-testid="seat" aria-describedby="more">
          seat
        </Tooltip>
      </>,
    );
    expect(term().getAttribute("data-testid")).toBe("seat");
    expect(description(term())).toBe("Per person Counted monthly");
  });

  it("takes no tab stop with an empty text, since it shows nothing", async () => {
    render(
      <>
        <Tooltip text="">seat</Tooltip>
        <button type="button">Next</button>
      </>,
    );
    await user().tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
  });
});
