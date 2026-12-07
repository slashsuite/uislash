// @vitest-environment jsdom
import { createRef } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { Dialog } from "./Dialog.js";
import { showModal, stubDialog } from "./dom.harness.js";
import { Drawer } from "./Drawer.js";
import { render, screen, within } from "./render.harness.js";

// stubDialog supplies the modal <dialog> methods jsdom lacks. This showModal also focuses Close, as a
// browser's does in a Drawer, and the modal then moves past it to the first field.
beforeEach(() => {
  stubDialog();
  showModal.mockImplementation((dialog) => {
    dialog.setAttribute("open", "");
    within(dialog).getAllByRole("button", { name: "Close" })[0]?.focus();
  });
});

type Target = "enabled" | "disabled" | "missing";

/** Opens a modal with two fields, Name and Email, whose `initialFocus` is Email's ref. */
function open(Modal: typeof Dialog | typeof Drawer, target: Target) {
  const ref = createRef<HTMLInputElement>();
  const modal = (initialFocus: typeof ref) => (
    <Modal title="t" onClose={() => {}} initialFocus={initialFocus}>
      <input aria-label="Name" />
      {target !== "missing" && (
        <input aria-label="Email" ref={ref} disabled={target === "disabled"} />
      )}
    </Modal>
  );
  return { modal, ...render(modal(ref)) };
}

describe.each([
  ["Dialog", Dialog],
  ["Drawer", Drawer],
])("%s initialFocus", (_name, Modal) => {
  it("opens on the element the ref holds", () => {
    open(Modal, "enabled");
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Email" }));
  });

  it.each(["disabled", "missing"] as const)(
    "opens as without it when the target is %s",
    (target) => {
      open(Modal, target);
      expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Name" }));
    },
  );

  it("does not open again when a later render passes another ref", () => {
    const { modal, rerender } = open(Modal, "enabled");
    rerender(modal(createRef<HTMLInputElement>()));
    expect(showModal).toHaveBeenCalledOnce();
  });
});
