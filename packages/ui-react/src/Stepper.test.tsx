// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen, within } from "./render.harness.js";
import { Stepper } from "./Stepper.js";

const STEPS = ["Cart", "Shipping", "Payment", "Review"];
const steps = () => within(screen.getByRole("list", { name: "Checkout" })).getAllByRole("listitem");

describe("Stepper", () => {
  it("is an ordered list named by label, one item per step in order", () => {
    render(<Stepper steps={STEPS} current={2} label="Checkout" />);
    expect(screen.getByRole("list", { name: "Checkout" }).tagName).toBe("OL");
    expect(steps().map((step) => step.textContent)).toEqual([
      "Cart (done)",
      "2Shipping",
      "3Payment",
      "4Review",
    ]);
  });

  it("marks only the current step with aria-current=step", () => {
    render(<Stepper steps={STEPS} current={3} label="Checkout" />);
    expect(steps().map((step) => step.getAttribute("aria-current"))).toEqual([
      null,
      null,
      "step",
      null,
    ]);
  });

  it("says a step is done in words, not only by its tick", () => {
    render(<Stepper steps={STEPS} current={3} label="Checkout" doneLabel="fait" />);
    expect(steps().map((step) => step.textContent?.endsWith("(fait)"))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("marks every step done past the last, and none current", () => {
    render(<Stepper steps={STEPS} current={5} label="Checkout" />);
    expect(steps().every((step) => step.textContent?.endsWith("(done)"))).toBe(true);
    expect(steps().some((step) => step.hasAttribute("aria-current"))).toBe(false);
  });

  it("reads conditions after the state and keeps the waiting step current", () => {
    render(
      <Stepper
        steps={STEPS}
        current={2}
        label="Checkout"
        gates={{
          Cart: { state: "locked", condition: "Already done" },
          Shipping: { state: "waiting", condition: "Needs approval" },
          Payment: { state: "locked", condition: "Needs shipping" },
          Unknown: { state: "waiting", condition: "Missing" },
        }}
      />,
    );
    expect(steps().map((step) => step.textContent)).toEqual([
      "Cart (done)",
      "Shipping (waiting) Needs approval",
      "Payment (locked) Needs shipping",
      "4Review",
    ]);
    expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain("Shipping");
  });

  it("ignores a lock on the current step and a wait on a future step", () => {
    render(
      <Stepper
        steps={STEPS}
        current={2}
        label="Checkout"
        gates={{
          Shipping: { state: "locked", condition: "Too late" },
          Payment: { state: "waiting", condition: "Too early" },
        }}
      />,
    );
    expect(steps().map((step) => step.textContent)).toEqual([
      "Cart (done)",
      "2Shipping",
      "3Payment",
      "4Review",
    ]);
  });

  it("reads translated gate labels", () => {
    render(
      <Stepper
        steps={STEPS}
        current={2}
        label="Checkout"
        waitingLabel="en attente"
        lockedLabel="verrouillé"
        gates={{
          Shipping: { state: "waiting", condition: "Approval" },
          Payment: { state: "locked", condition: "Shipping" },
        }}
      />,
    );
    expect(steps().map((step) => step.textContent)).toContain("Shipping (en attente) Approval");
    expect(steps().map((step) => step.textContent)).toContain("Payment (verrouillé) Shipping");
  });
});
