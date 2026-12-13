/**
 * The type rule on a Button's variant and tone: a `ghost` is the quiet neutral action and its type
 * refuses `danger` and `positive`. typecheck checks the lines below; the runtime test keeps the
 * runner from failing on a file with no test.
 */
import { describe, expect, it } from "vitest";
import { Button, buttonClass } from "./Button.js";

export const refused = [
  // @ts-expect-error a ghost Button is neutral only: danger uses outline
  <Button key="0" variant="ghost" tone="danger">
    Remove
  </Button>,
  // @ts-expect-error a ghost Button is neutral only: positive uses outline
  <Button key="1" variant="ghost" tone="positive">
    Accept
  </Button>,
  // @ts-expect-error a ghost link Button is neutral only: danger uses outline
  <Button key="2" href="/x" variant="ghost" tone="danger">
    Remove
  </Button>,
  // @ts-expect-error a ghost link Button is neutral only: positive uses outline
  <Button key="3" href="/x" variant="ghost" tone="positive">
    Accept
  </Button>,
  // @ts-expect-error buttonClass refuses a ghost with danger
  buttonClass("ghost", { tone: "danger" }),
  // @ts-expect-error buttonClass refuses a ghost with positive
  buttonClass("ghost", { tone: "positive" }),
];

export const allowed = [
  <Button key="4" variant="ghost" tone="neutral">
    Skip
  </Button>,
  <Button key="5" variant="ghost">
    Skip
  </Button>,
  <Button key="6" href="/x" variant="ghost">
    Skip
  </Button>,
  <Button key="7" variant="outline" tone="danger">
    Remove
  </Button>,
  <Button key="8" href="/x" variant="outline" tone="danger">
    Remove
  </Button>,
  <Button key="9" tone="positive">
    Accept
  </Button>,
  <Button key="10" variant="primary" tone="positive">
    Accept
  </Button>,
  <Button key="11" variant="dashed" tone="danger">
    Add
  </Button>,
  buttonClass("ghost"),
  buttonClass("outline", { tone: "danger" }),
  buttonClass(),
];

describe("Button variant and tone types", () => {
  it("draws the allowed pairs", () => {
    expect(allowed).toHaveLength(11);
    expect(refused).toHaveLength(6);
  });
});
