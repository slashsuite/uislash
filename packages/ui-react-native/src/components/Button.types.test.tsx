/**
 * The type rule on a native Button's variant and tone, as on the web: a `ghost` is neutral only.
 * typecheck checks the lines below; the runtime test keeps the runner from failing on a file with no
 * test.
 */
import { describe, expect, it } from "vitest";
import { Button, nativeButtonClass } from "./Button.js";

export const refused = [
  // @ts-expect-error a ghost Button is neutral only: danger uses outline
  <Button key="0" variant="ghost" tone="danger">
    Remove
  </Button>,
  // @ts-expect-error a ghost Button is neutral only: positive uses outline
  <Button key="1" variant="ghost" tone="positive">
    Accept
  </Button>,
  // @ts-expect-error nativeButtonClass refuses a ghost with danger
  nativeButtonClass({ variant: "ghost", size: "md", tone: "danger" }),
  // @ts-expect-error nativeButtonClass refuses a ghost with positive
  nativeButtonClass({ variant: "ghost", size: "md", tone: "positive" }),
];

export const allowed = [
  <Button key="2" variant="ghost" tone="neutral">
    Skip
  </Button>,
  <Button key="3" variant="ghost">
    Skip
  </Button>,
  <Button key="4" variant="outline" tone="danger">
    Remove
  </Button>,
  <Button key="5" tone="positive">
    Accept
  </Button>,
  nativeButtonClass({ variant: "ghost", size: "md", tone: "neutral" }),
  nativeButtonClass({ variant: "outline", size: "md", tone: "danger" }),
];

describe("native Button variant and tone types", () => {
  it("draws the allowed pairs", () => {
    expect(allowed).toHaveLength(6);
    expect(refused).toHaveLength(4);
  });
});
