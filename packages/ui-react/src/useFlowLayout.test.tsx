// @vitest-environment jsdom
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { type FlowDirection, type FlowLayout, layoutFlow } from "./flowLayout.js";
import { render } from "./render.harness.js";
import { guessNode, type SizedNode, useFlowLayout } from "./useFlowLayout.js";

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

describe("useFlowLayout", () => {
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
});
