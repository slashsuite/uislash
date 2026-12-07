// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { stubDialog } from "./dom.harness.js";
import { FieldDialog } from "./FieldDialog.js";
import { act, announced, fireEvent, render, screen, user, within } from "./render.harness.js";

// stubDialog supplies the modal <dialog> methods jsdom lacks; it does not act through the DOM.
beforeEach(stubDialog);

const PROPS = {
  title: "New project",
  label: "Project name",
  placeholder: "my-project",
  hint: "Letters and dashes.",
  emptyReason: "Type a name first.",
  submit: "Create",
  busyLabel: "Creating…",
};

function open(
  onSubmit: (value: string) => Promise<unknown>,
  onClose: () => void = vi.fn<() => void>(),
): void {
  render(<FieldDialog {...PROPS} onSubmit={onSubmit} onClose={onClose} />);
}

const field = (): HTMLInputElement =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Project name" });
const button = (name: string): HTMLButtonElement =>
  screen.getByRole<HTMLButtonElement>("button", { name });

/** Submit the field's form with no button press, as a script's `requestSubmit` does. */
const submitDirectly = () =>
  act(async () => {
    const form = field().form;
    if (form === null) throw new Error("the field is in no form");
    fireEvent.submit(form);
  });

describe("FieldDialog", () => {
  it("names the field and keeps submit enabled while it is empty", () => {
    open(() => Promise.resolve());
    expect(screen.getByRole("dialog", { name: "New project" })).not.toBeNull();
    expect(field().placeholder).toBe("my-project");
    expect(field().required).toBe(true);
    expect(screen.getByText("Letters and dashes.")).not.toBeNull();
    expect(button("Create").getAttribute("aria-disabled")).toBeNull();
    expect(screen.queryByText("Type a name first.")).toBeNull();
  });

  it("opens with the focus on the field", () => {
    open(() => Promise.resolve());
    expect(document.activeElement).toBe(field());
  });

  it("reports the empty field on submit, focuses it and sends nothing", async () => {
    const onSubmit = vi.fn<(value: string) => Promise<unknown>>(() => Promise.resolve());
    open(onSubmit);
    await user().type(field(), "   ");
    await user().click(button("Create"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(announced()).toEqual(["Type a name first."]);
    expect(screen.getByText("Letters and dashes.")).not.toBeNull();
    expect(document.activeElement).toBe(field());
  });

  it("does not submit an empty field when the form is submitted directly", async () => {
    const onSubmit = vi.fn<(value: string) => Promise<unknown>>(() => Promise.resolve());
    open(onSubmit);
    await submitDirectly();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(announced()).toEqual(["Type a name first."]);
  });

  it("clears the empty error once the user types", async () => {
    open(() => Promise.resolve());
    await user().click(button("Create"));
    await user().type(field(), "a");
    expect(field().getAttribute("aria-invalid")).toBe("false");
    expect(announced()).toEqual([]);
  });

  it("submits the trimmed value and closes when onSubmit resolves", async () => {
    const onSubmit = vi.fn<(value: string) => Promise<unknown>>(() => Promise.resolve("ok"));
    const onClose = vi.fn<() => void>();
    open(onSubmit, onClose);
    await user().type(field(), "  alpha  ");
    await user().click(button("Create"));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith("alpha");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("submits on Enter in the field", async () => {
    const onSubmit = vi.fn<(value: string) => Promise<unknown>>(() => Promise.resolve());
    open(onSubmit);
    await user().type(field(), "alpha{Enter}");
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith("alpha");
  });

  it("is busy while onSubmit is in flight, and ignores a second submit", async () => {
    const pending = Promise.withResolvers<void>();
    const onSubmit = vi.fn<(value: string) => Promise<unknown>>(() => pending.promise);
    open(onSubmit);
    await user().type(field(), "alpha");
    await user().click(button("Create"));
    const busy = button("Creating…");
    expect(busy.disabled).toBe(true);
    expect(busy.getAttribute("aria-busy")).toBe("true");
    await submitDirectly();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => pending.resolve());
  });

  it("shows a rejection's message as the Field error, stays open and lets the user retry", async () => {
    const onSubmit = vi
      .fn<(value: string) => Promise<unknown>>()
      .mockRejectedValueOnce(new Error("Name taken"))
      .mockResolvedValue(null);
    const onClose = vi.fn<() => void>();
    open(onSubmit, onClose);
    await user().type(field(), "alpha");
    await user().click(button("Create"));
    expect(announced()).toEqual(["Name taken"]);
    // A modal dialog makes the page inert, so its fields announce from a region inside it.
    expect(within(screen.getByRole("dialog")).getAllByText("Name taken")).toHaveLength(2);
    expect(onClose).not.toHaveBeenCalled();
    expect(button("Create").getAttribute("aria-disabled")).toBeNull();
    await user().click(button("Create"));
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows a non-Error rejection as text", async () => {
    open(() => Promise.reject("nope"));
    await user().type(field(), "alpha");
    await user().click(button("Create"));
    expect(announced()).toEqual(["nope"]);
  });

  it("closes through the dialog on Cancel", async () => {
    const onClose = vi.fn<() => void>();
    open(() => Promise.resolve(), onClose);
    await user().click(button("Cancel"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("FieldDialog words", () => {
  it("words the close button Cancel, or cancelLabel", () => {
    const { unmount } = render(
      <FieldDialog {...PROPS} onSubmit={() => Promise.resolve()} onClose={() => undefined} />,
    );
    expect(button("Cancel")).not.toBeNull();
    unmount();
    render(
      <FieldDialog
        {...PROPS}
        cancelLabel="Annuler"
        onSubmit={() => Promise.resolve()}
        onClose={() => undefined}
      />,
    );
    expect(button("Annuler")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
  });
});
