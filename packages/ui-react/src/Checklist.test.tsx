// @vitest-environment jsdom
import { queryAllByAttribute } from "@testing-library/dom";
import { beforeEach, expect, it, vi } from "vitest";
import { Checklist, type ChecklistItem } from "./Checklist.js";
import { stubDialog } from "./dom.harness.js";
import { render, screen, user, within } from "./render.harness.js";
import { Section } from "./Section.js";

beforeEach(stubDialog);

const items: readonly ChecklistItem[] = [
  { id: "one", title: "Notice", state: "done", owner: "Sam", note: "Published" },
  { id: "two", title: "Backup", state: "done" },
  { id: "three", title: "Load test", state: "open" },
  { id: "four", title: "Checkout", state: "na", reason: "No payments" },
];
const props = { title: "Launch readiness", items };

it("counts all checks and reads their state and context without controls", () => {
  render(<Checklist {...props} />);
  const region = screen.getByRole("region", { name: "Launch readiness 2/4 done, 1 N/A" });
  expect(within(region).queryByRole("button")).toBeNull();
  expect(screen.getByRole("heading", { level: 2 })).toBeTruthy();
  const rows = within(region).getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual([
    "NoticeSam · PublishedDone",
    "BackupDone",
    "Load testOpen",
    "CheckoutN/A: No paymentsN/A",
  ]);
});

it("recounts on rerender and lets the host replace the entire count", () => {
  const { rerender } = render(<Checklist {...props} />);
  const done: ChecklistItem[] = items.with(2, { id: "three", title: "Load test", state: "done" });
  rerender(<Checklist {...props} items={done} />);
  expect(screen.getByRole("region", { name: "Launch readiness 3/4 done, 1 N/A" })).toBeTruthy();
  rerender(
    <Checklist {...props} items={done.with(3, { id: "four", title: "Checkout", state: "open" })} />,
  );
  expect(screen.getByRole("region", { name: "Launch readiness 3/4 done" })).toBeTruthy();
  const countLabel = vi.fn(() => "Two finished");
  rerender(<Checklist {...props} countLabel={countLabel} />);
  expect(countLabel).toHaveBeenCalledWith({ done: 2, open: 1, na: 1, total: 4 });
  expect(screen.getByRole("region", { name: "Launch readiness Two finished" })).toBeTruthy();
});

it("keeps twelve checks in order below a section heading", () => {
  const checks = Array.from({ length: 12 }, (_, i) => ({
    id: String(i),
    title: `Check ${i + 1}`,
    state: "open" as const,
  }));
  render(
    <Section title="Review">
      <Checklist {...props} items={checks} />
    </Section>,
  );
  expect(screen.getByRole("heading", { level: 3, name: props.title })).toBeTruthy();
  expect(screen.getAllByRole("listitem").map((row) => row.textContent)).toEqual(
    checks.map((check) => check.title + "Open"),
  );
});

it.each(["", "   "])("renders a blank supplied reason %j without punctuation", (reason) => {
  render(<Checklist {...props} items={[{ id: "a", title: "Test", state: "na", reason }]} />);
  expect(screen.getAllByText("N/A")).toHaveLength(2);
});

const button = (name: string) => screen.getByRole("button", { name });
async function choose(label: string, trigger = "Load test, Open") {
  const u = user();
  await u.click(button(trigger));
  await u.click(await screen.findByRole("menuitem", { name: label }));
  return u;
}

it.each([
  { outcome: "success", save: () => Promise.resolve() },
  { outcome: "failure", save: () => Promise.reject(new Error("Failed")) },
  {
    outcome: "synchronous failure",
    save: () => {
      throw new Error("Failed");
    },
  },
])("leaves Done to the host on $outcome", async ({ save }) => {
  const onChange = vi.fn(save);
  render(<Checklist {...props} onChange={onChange} />);
  for (const name of ["Notice, Done", "Backup, Done", "Load test, Open", "Checkout, N/A"])
    expect(button(name)).toBeTruthy();
  await choose("Done");
  expect(onChange).toHaveBeenCalledExactlyOnceWith("three", { state: "done" });
  expect(screen.queryByRole("menu")).toBeNull();
  expect(button("Load test, Open")).toBeTruthy();
});

it("offers only other states and cancels without saving", async () => {
  const onChange = vi.fn();
  render(<Checklist {...props} onChange={onChange} />);
  const u = user();
  await u.click(button("Load test, Open"));
  const menu = within(await screen.findByRole("menu"));
  expect(menu.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Done", "N/A..."]);
  await u.click(menu.getByRole("menuitem", { name: "N/A..." }));
  await u.click(button("Cancel"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onChange).not.toHaveBeenCalled();
});

it("requires a nonblank reason and reports it trimmed", async () => {
  const onChange = vi.fn();
  render(
    <Checklist
      {...props}
      onChange={onChange}
      reasonTitle={(title) => `Skip ${title}?`}
      reasonEmpty="Explain why"
    />,
  );
  const u = await choose("N/A...");
  const dialog = within(screen.getByRole("dialog", { name: "Skip Load test?" }));
  const field = dialog.getByRole("textbox");
  const submitBlank = async () => {
    await u.click(button("Mark N/A"));
    expect(dialog.getByRole("textbox", { description: "Explain why" })).toBe(field);
    expect(onChange).not.toHaveBeenCalled();
  };
  await submitBlank();
  await u.type(field, "   ");
  await submitBlank();
  await u.type(field, "Not used on this project ");
  await u.click(button("Mark N/A"));
  expect(onChange).toHaveBeenCalledExactlyOnceWith("three", {
    state: "na",
    reason: "Not used on this project",
  });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(button("Load test, Open")).toBeTruthy();
});

it("keeps a failed reason edit open and allows cancellation", async () => {
  const onChange = vi.fn().mockRejectedValue(new Error("Could not save"));
  render(<Checklist {...props} onChange={onChange} />);
  const u = await choose("Change reason...", "Checkout, N/A");
  await u.type(screen.getByRole("textbox"), "Cash only");
  await u.click(button("Mark N/A"));
  expect(
    within(screen.getByRole("dialog")).getByRole("textbox", { description: "Could not save" }),
  ).toBeTruthy();
  await u.click(button("Cancel"));
  expect(onChange).toHaveBeenCalledExactlyOnceWith("four", { state: "na", reason: "Cash only" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("owns one wait with a count bone and three rows, then shows available data", () => {
  const { rerender } = render(<Checklist {...props} items={[]} loading empty="None" />);
  const region = screen.getByRole("region", { busy: true });
  expect(screen.getAllByText("Loading")).toHaveLength(1);
  expect(screen.queryByText("None")).toBeNull();
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
  expect(queryAllByAttribute("data-skeleton", region, "")).toHaveLength(4);
  expect(queryAllByAttribute("data-skeleton", screen.getByRole("list"), "")).toHaveLength(3);
  rerender(<Checklist {...props} loading />);
  expect(screen.getByText("Load test")).toBeTruthy();
  rerender(<Checklist {...props} items={[]} empty="None" />);
  expect(screen.getByText("None")).toBeTruthy();
  rerender(<Checklist {...props} items={[]} />);
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.getByRole("region", { name: "Launch readiness 0/0 done" })).toBeTruthy();
});
