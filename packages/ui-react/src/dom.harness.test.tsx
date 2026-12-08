// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { showModal, stubDialog } from "./dom.harness.js";

// Test files share a worker, so `showModal` outlives the file that gave it an implementation.
it("stubDialog drops an implementation set on showModal before it", () => {
  const leftover = vi.fn<(dialog: HTMLDialogElement) => void>();
  showModal.mockImplementation(leftover);
  stubDialog();
  const dialog = document.createElement("dialog");
  dialog.showModal();
  expect(showModal).toHaveBeenCalledExactlyOnceWith(dialog);
  expect(leftover).not.toHaveBeenCalled();
});
