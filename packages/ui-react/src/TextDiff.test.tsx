// @vitest-environment jsdom
import { expect, it } from "vitest";
import { TextDiff } from "./TextDiff.js";
import { render, screen, within } from "./render.harness.js";

const lines = [
  { change: "removed", text: "Email it." },
  { change: "unchanged", text: "Keep it." },
  { change: "added", text: "Publish it." },
] as const;

it("marks each line in reading order and hides the signs from screen readers", () => {
  render(<TextDiff lines={lines} />);
  const items = screen.getAllByRole("listitem");
  expect(items.map((item) => item.dataset.change)).toEqual(["removed", "unchanged", "added"]);
  expect(items.map((item) => item.textContent)).toEqual([
    "−Removed: Email it.",
    "Keep it.",
    "+Added: Publish it.",
  ]);
  for (const [index, item] of items.entries()) {
    const sign = within(item).getByText(["−", "", "+"][index]!, { selector: "[aria-hidden=true]" });
    expect(sign.getAttribute("aria-hidden")).toBe("true");
  }
});

it("uses the supplied words for changes", () => {
  render(<TextDiff lines={lines} removedLabel="Out" addedLabel="In" />);
  expect(screen.getByText("Email it.").textContent).toBe("Out: Email it.");
  expect(screen.getByText("Publish it.").textContent).toBe("In: Publish it.");
});

it("names the figure from its caption unless the caller names it", () => {
  const label = "Scope, version 2 to 3";
  const { rerender } = render(<TextDiff lines={lines} label={label} />);
  expect(screen.getByRole("figure", { name: label }).getAttribute("aria-labelledby")).toBe(
    screen.getByText(label).id,
  );
  rerender(<TextDiff lines={lines} label={label} aria-label="Other" />);
  expect(screen.getByRole("figure", { name: "Other" })).toBeDefined();
  rerender(
    <>
      <span id="title">External</span>
      <TextDiff lines={lines} label={label} aria-labelledby="title" />
    </>,
  );
  expect(screen.getByRole("figure", { name: "External" })).toBeDefined();
});

it("renders nothing for an empty list", () => {
  const { container } = render(<TextDiff lines={[]} />);
  expect(container.innerHTML).toBe("");
});

it("preserves repeated entries, embedded newlines and blank rows", () => {
  const line = { change: "unchanged", text: "One\n  two" } as const;
  render(<TextDiff lines={[line, line, { change: "unchanged", text: "" }]} />);
  const items = screen.getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual([line.text, line.text, ""]);
});
