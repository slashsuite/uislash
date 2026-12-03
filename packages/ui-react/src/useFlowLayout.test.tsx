// @vitest-environment jsdom
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type FlowDirection, type FlowLayout, layoutFlow } from "./flowLayout.js";
import { render } from "./render.harness.js";
import { edgeKey, guessNode, type SizedNode, useFlowLayout } from "./useFlowLayout.js";

// Each render hands the hook fresh arrays, the way FlowDiagram's and StateMachine's callers do.
function Probe({
  direction,
  seen,
}: {
  direction: FlowDirection;
  seen: FlowLayout[];
}): ReactElement {
  const { canvas, drawn } = useFlowLayout(
    [
      { id: "a", label: "Draft" },
      { id: "b", label: "Sent" },
    ],
    [{ from: "a", to: "b", label: "send" }],
    direction,
  );
  seen.push(drawn);
  return <div ref={canvas} />;
}

// A box whose content reports a width; a NaN one reaches the key as JSON's null.
function Sized({ width, seen }: { width: number; seen: FlowLayout[] }): ReactElement {
  const { canvas, drawn } = useFlowLayout([draft(width), SENT], [{ from: "a", to: "b" }], "down");
  seen.push(drawn);
  return <div ref={canvas} />;
}

const draft = (width: number): SizedNode => ({
  id: "a",
  label: "Draft",
  content: "tags",
  contentSize: { width, height: 10 },
});
const SENT: SizedNode = { id: "b", label: "Sent" };
const DRAFT: SizedNode = { id: "a", label: "Draft" };

// What jsdom, which has no layout, draws: the first arrow label at an infinite width, anything else
// as an ordinary box.
function drawnBox(this: HTMLElement): DOMRect {
  return this.dataset["measure"] === edgeKey(0)
    ? new DOMRect(0, 0, Number.POSITIVE_INFINITY, 10)
    : new DOMRect(0, 0, 400, 300);
}

// An arrow label drawn for the hook to measure, under the key it reads it by.
function Labelled({ seen }: { seen: FlowLayout[] }): ReactElement {
  const { canvas, drawn } = useFlowLayout(
    [DRAFT, SENT],
    [{ from: "a", to: "b", label: "send" }],
    "down",
  );
  seen.push(drawn);
  return (
    <div ref={canvas}>
      <span data-measure={edgeKey(0)}>send</span>
    </div>
  );
}

describe("useFlowLayout", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the layout while its input is the same, and lays out again when it changes", () => {
    const seen: FlowLayout[] = [];
    const { rerender } = render(<Probe direction="down" seen={seen} />);
    rerender(<Probe direction="down" seen={seen} />);
    expect(seen.at(-1)).toBe(seen[0]);

    rerender(<Probe direction="right" seen={seen} />);
    expect(seen.at(-1)).not.toBe(seen[0]);
    expect(seen.at(-1)).toMatchObject({ nodes: [{ id: "a" }, { id: "b" }] });
  });

  it("lays a box whose content width is NaN out at width 0, as it always has, rather than throwing", () => {
    const seen: FlowLayout[] = [];
    render(<Sized width={Number.NaN} seen={seen} />);
    const a = { id: "a", width: 0, height: guessNode(draft(Number.NaN)).height };
    const b = { id: "b", ...guessNode(SENT) };
    expect(seen[0]).toEqual(layoutFlow([a, b], [{ from: "a", to: "b" }], "down"));
  });

  it("lays an arrow label measured at an infinite width out at width 0, rather than drawing nothing", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(drawnBox);
    const seen: FlowLayout[] = [];
    render(<Labelled seen={seen} />);
    const a = { id: "a", ...guessNode(DRAFT) };
    const b = { id: "b", ...guessNode(SENT) };
    const label = { width: 0, height: 10 };
    expect(seen.at(-1)).toEqual(layoutFlow([a, b], [{ from: "a", to: "b", label }], "down"));
  });
});
