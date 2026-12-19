// @vitest-environment jsdom
import { queryAllByAttribute } from "@testing-library/dom";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { stubDialog } from "./dom.harness.js";
import { render, screen, user, within } from "./render.harness.js";
import { SignOff, type SignOffDecision } from "./SignOff.js";

beforeEach(stubDialog);
const plan = { role: "Product owner", person: "Sam Lee", subject: "Release plan", version: "v3" };
const signed = { by: "Ana Diaz", date: "12 March 2026", dateTime: "2026-03-12", version: "v3" };
const actions = { onApprove: vi.fn(), onRefuse: vi.fn(), onSendBack: vi.fn() };
const button = (name: string) => screen.getByRole("button", { name });

it("names the waiting article and offers only permitted actions", () => {
  render(<SignOff {...plan} onApprove={vi.fn()} />);
  const card = within(screen.getByRole("article", { name: plan.role }));
  for (const word of ["Waiting", plan.person, "Release plan v3"])
    expect(card.getByText(word)).toBeTruthy();
  expect(card.getAllByRole("button")).toEqual([button("Approve")]);
});

it.each([
  ["Approved", { outcome: "approved" }],
  ["Refused", { outcome: "refused", reason: "Include costs." }],
  ["Sent back", { outcome: "sentBack", reason: "Update totals." }],
] as const)("shows %s with the deputy and signed version, without actions", (word, result) => {
  const decision: SignOffDecision = { ...signed, ...result };
  render(<SignOff {...plan} {...actions} decision={decision} />);
  expect(screen.getByText(word)).toBeTruthy();
  expect(screen.getByText(signed.by)).toBeTruthy();
  expect(screen.queryByText(plan.person)).toBeNull();
  expect(screen.getByText(signed.date, { selector: "time" }).getAttribute("datetime")).toBe(
    signed.dateTime,
  );
  expect(screen.getByText(signed.version)).toBeTruthy();
  expect(
    screen.queryAllByText(/Include costs|Update totals/).map((node) => node.textContent),
  ).toEqual([decision.reason].filter(Boolean));
  expect(screen.queryByRole("button")).toBeNull();
});

it("keeps the previous refusal while inviting a new decision", () => {
  render(
    <SignOff
      {...plan}
      {...actions}
      decision={{ ...signed, outcome: "refused", version: "v2", reason: "Include costs." }}
    />,
  );
  for (const word of ["Needs a new decision", "Refused", "v2", "Release plan v3", "Include costs."])
    expect(screen.getByText(word)).toBeTruthy();
  expect(screen.getAllByRole("button")).toHaveLength(3);
});

it.each([
  ["Refuse", "onRefuse"],
  ["Send back", "onSendBack"],
] as const)("%s requires a reason and trims it", async (name, prop) => {
  const save = vi.fn();
  render(<SignOff {...plan} {...{ [prop]: save }} />);
  const actor = user();
  await actor.click(button(name));
  const dialog = within(screen.getByRole("dialog"));
  const submit = dialog.getByRole("button", { name });
  await actor.click(submit);
  expect(
    dialog.getByRole("textbox", { name: "Reason", description: /Give a reason\./ }),
  ).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  await actor.type(dialog.getByRole("textbox", { name: "Reason" }), "  Add the costs  ");
  await actor.click(submit);
  expect(save).toHaveBeenCalledExactlyOnceWith("Add the costs");
});

it("confirms approval and keeps the dialog open on rejection", async () => {
  const save = vi.fn(() => Promise.reject(new Error("Version changed")));
  render(<SignOff {...plan} onApprove={save} />);
  await user().click(button("Approve"));
  const dialog = within(screen.getByRole("alertdialog", { name: "Approve Release plan v3?" }));
  expect(save).not.toHaveBeenCalled();
  await user().click(dialog.getByRole("button", { name: "Approve" }));
  expect(save).toHaveBeenCalledOnce();
  expect(dialog.getByText("Version changed")).toBeTruthy();
});

it("explains why approval is blocked", async () => {
  render(<SignOff {...plan} onApprove={vi.fn()} approveDisabledReason="Check totals" />);
  const approve = button("Approve");
  expect(approve.getAttribute("aria-disabled")).toBe("true");
  await user().click(approve);
  expect(approve.getAttribute("title")).toBe("Check totals");
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

function Host() {
  const [decision, set] = useState<SignOffDecision>();
  return (
    <SignOff
      {...plan}
      decision={decision}
      onApprove={() => set({ ...signed, outcome: "approved" })}
    />
  );
}

it("focuses the status when saving removes the opener", async () => {
  render(<Host />);
  await user().click(button("Approve"));
  await user().click(
    within(screen.getByRole("alertdialog")).getByRole("button", { name: "Approve" }),
  );
  expect(document.activeElement?.textContent).toBe("Approved");
});

it("announces loading once with one status bone and three facts", () => {
  render(<SignOff {...plan} {...actions} loading />);
  const card = screen.getByRole("article", { busy: true });
  expect(scopeBones(card)).toHaveLength(4);
  expect(scopeBones(screen.getByRole("list"))).toHaveLength(3);
  expect(screen.getByText("Loading")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

function scopeBones(element: HTMLElement) {
  return queryAllByAttribute("data-skeleton", element, "");
}

it("overrides selected words and keeps the other defaults", () => {
  render(<SignOff {...plan} {...actions} labels={{ waiting: "Pending", approve: "Accept" }} />);
  expect(screen.getByText("Pending")).toBeTruthy();
  expect(button("Accept")).toBeTruthy();
  expect(button("Refuse")).toBeTruthy();
});

it("dismisses an open confirmation when the version changes", async () => {
  const save = vi.fn();
  const { rerender } = render(<SignOff {...plan} onApprove={save} />);
  await user().click(button("Approve"));
  expect(screen.getByRole("alertdialog")).toBeTruthy();
  rerender(<SignOff {...plan} version="v4" onApprove={save} />);
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

it("focuses the status if the saved decision arrives after the dialog closes", async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  const { rerender } = render(<SignOff {...plan} onApprove={save} />);
  await user().click(button("Approve"));
  await user().click(
    within(screen.getByRole("alertdialog")).getByRole("button", { name: "Approve" }),
  );
  expect(screen.queryByRole("alertdialog")).toBeNull();
  rerender(<SignOff {...plan} onApprove={save} decision={{ ...signed, outcome: "approved" }} />);
  expect(document.activeElement?.textContent).toBe("Approved");
});

it("keeps a refusal draft when approval becomes available", async () => {
  const { rerender } = render(
    <SignOff {...plan} {...actions} approveDisabledReason="Run checks" />,
  );
  await user().click(button("Refuse"));
  await user().type(screen.getByRole("textbox", { name: "Reason" }), "Include costs");
  rerender(<SignOff {...plan} {...actions} />);
  expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Reason" }).value).toBe(
    "Include costs",
  );
});

it("leaves focus alone when someone else signs after cancellation", async () => {
  const { rerender } = render(<SignOff {...plan} {...actions} />);
  await user().click(button("Refuse"));
  await user().click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  await user().click(document.body);
  rerender(<SignOff {...plan} decision={{ ...signed, outcome: "approved" }} />);
  expect(document.activeElement).toBe(document.body);
});

function ReloadingHost() {
  const [loading, setLoading] = useState(false);
  return (
    <SignOff
      {...plan}
      loading={loading}
      onApprove={() => {
        setLoading(true);
        return Promise.reject(new Error("Could not save"));
      }}
    />
  );
}

it("keeps a rejected approval visible during a reload", async () => {
  render(<ReloadingHost />);
  await user().click(button("Approve"));
  await user().click(
    within(screen.getByRole("alertdialog")).getByRole("button", { name: "Approve" }),
  );
  expect(within(screen.getByRole("alertdialog")).getByText("Could not save")).toBeTruthy();
});

it("keeps focus on an available action when the version changes", async () => {
  const { rerender } = render(<SignOff {...plan} {...actions} />);
  await user().tab();
  expect(document.activeElement).toBe(button("Approve"));
  rerender(<SignOff {...plan} {...actions} version="v4" />);
  expect(document.activeElement).toBe(button("Approve"));
});
