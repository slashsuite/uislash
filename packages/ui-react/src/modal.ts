import { type RefObject, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { TABBABLE } from "./scrollStop.js";

/** Resolves when the transitions running on the dialog (and its backdrop) have ended. */
async function exitTransitions(dialog: HTMLDialogElement): Promise<void> {
  // A browser without the Web Animations API (or jsdom) has nothing to wait for.
  if (typeof dialog.getAnimations !== "function") return;
  const running = dialog.getAnimations({ subtree: true }).filter((a) => "transitionProperty" in a);
  await Promise.allSettled(running.map((a) => a.finished));
}

/**
 * The tab stops inside `dialog`, in tab order: shown, so neither `display: none`
 * nor `visibility: hidden` (jsdom has no `checkVisibility`), not inert and
 * not disabled by a `<fieldset disabled>` around them. Tab order here is DOM order: a positive
 * `tabindex` is not honoured.
 */
function tabStops(dialog: HTMLDialogElement): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) =>
      (typeof el.checkVisibility !== "function" ||
        el.checkVisibility({ visibilityProperty: true })) &&
      !el.closest("[inert]") &&
      !inDisabledFieldset(el),
  );
}

/**
 * Whether a `<fieldset disabled>` disables `el`: it sits inside one, and not inside that fieldset's
 * first `<legend>`, which the browser leaves enabled.
 */
function inDisabledFieldset(el: Element): boolean {
  const fieldset = el.closest("fieldset[disabled]");
  if (!fieldset) return false;
  const legend = fieldset.querySelector(":scope > legend");
  if (!legend?.contains(el)) return true;
  return fieldset.parentElement !== null && inDisabledFieldset(fieldset.parentElement);
}

/** Whether `a` and `b` are radios of one named group (same `name`, same form owner). */
const sameRadioGroup = (a: HTMLElement, b: HTMLElement) =>
  a instanceof HTMLInputElement &&
  b instanceof HTMLInputElement &&
  a.type === "radio" &&
  b.type === "radio" &&
  a.name !== "" &&
  a.name === b.name &&
  a.form === b.form;

/**
 * Whether Tab can land on `el` from outside its radio group, as in Chromium. A group's checked radio
 * is its one stop; with none that can be reached, the radio focused last is (`visited`), even once it
 * is hidden or disabled; with neither, every radio is. Anything but a radio always takes Tab.
 */
function takesTab(stops: HTMLElement[], visited: HTMLElement[], el: HTMLElement): boolean {
  const only =
    stops.find((s) => sameRadioGroup(s, el) && s instanceof HTMLInputElement && s.checked) ??
    visited.find((radio) => radio.isConnected && sameRadioGroup(radio, el));
  return only === undefined || only === el;
}

/**
 * Keeps `visited`, the radio focused last in each group with nothing checked, from the dialog's
 * `focusin` and `change` events. Checking a radio makes Chromium forget it, so a group cleared later
 * starts afresh.
 */
function noteRadio(visited: HTMLElement[]) {
  return ({ target }: Event) => {
    if (!(target instanceof HTMLInputElement) || target.type !== "radio") return;
    const at = visited.findIndex((radio) => sameRadioGroup(radio, target));
    if (at >= 0) visited.splice(at, 1);
    if (!target.checked) visited.push(target);
  };
}

/**
 * Moves the focus off a modal's close button when the open landed on it: to the first tab stop
 * that is not the close button, or the dialog itself when there is none, so the open does not show
 * the button's ring and tooltip. Tab still reaches it.
 */
export function focusPastClose(dialog: HTMLDialogElement | null, close: HTMLElement | null): void {
  const focused = dialog?.ownerDocument.activeElement;
  if (!dialog || !close || !(focused instanceof HTMLElement) || !close.contains(focused)) return;
  const stops = tabStops(dialog);
  const first = stops.find((el) => !close.contains(el) && takesTab(stops, [], el));
  (first ?? dialog).focus();
}

/**
 * Whether Tab (Shift+Tab when `backward`) from `active` leaves `stops`: every stop past it, in DOM
 * order, is one Tab skips, a radio of its own group or one that does not take Tab (`takesTab`).
 */
function leavesStops(
  stops: HTMLElement[],
  visited: HTMLElement[],
  active: Element | null,
  backward: boolean,
): boolean {
  if (!(active instanceof HTMLElement)) return false;
  const at = stops.indexOf(active);
  if (at < 0) return false;
  const past = backward ? stops.slice(0, at) : stops.slice(at + 1);
  return past.every((el) => sameRadioGroup(el, active) || !takesTab(stops, visited, el));
}

const plainTab = (event: KeyboardEvent) =>
  event.key === "Tab" &&
  !event.defaultPrevented &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey;

/**
 * Keeps Tab and Shift+Tab inside an open modal, wrapping from the last tab stop to the first and
 * back (WAI-ARIA APG, dialog). The browser's own modal `<dialog>` lets Tab leave the page for the
 * browser's toolbar before it comes back.
 */
function wrapTab(dialog: HTMLDialogElement, visited: HTMLElement[]) {
  return (event: KeyboardEvent) => {
    if (!plainTab(event)) return;
    const stops = tabStops(dialog);
    const active = dialog.ownerDocument.activeElement;
    if (stops.length === 0) {
      event.preventDefault();
      return;
    }
    if (
      !leavesStops(stops, visited, active, event.shiftKey) &&
      !(event.shiftKey && active === dialog)
    ) {
      return;
    }
    event.preventDefault();
    const landings = stops.filter((el) => takesTab(stops, visited, el));
    (event.shiftKey ? landings.at(-1) : landings[0])?.focus();
  };
}

/** How many of the library's modals are open, and who wants to hear when that changes. */
let openModals = 0;
const watchers = new Set<() => void>();
const opened = (by: number) => {
  openModals += by;
  for (const watcher of watchers) watcher();
};

/**
 * Whether a `Dialog`, `Drawer` or `Lightbox` is open. `ToastRegion` holds its toasts back while one
 * is: the page behind a modal is inert, so a toast there could be neither read nor reached.
 */
export function useModalOpen(): boolean {
  return useSyncExternalStore(
    (watcher) => {
      watchers.add(watcher);
      return () => watchers.delete(watcher);
    },
    () => openModals > 0,
    () => false,
  );
}

/**
 * Opens the `<dialog>` with `showModal()` on mount and closes it on unmount, and keeps Tab inside it
 * while it is open (`wrapTab`). `initialFocus` takes the focus as it opens. Closing on unmount
 * (not just on Esc or the backdrop) hands focus back to the opener and drops the inert page behind
 * when the parent unmounts the dialog, and keeps StrictMode's second mount from reopening an open one.
 *
 * Returns the handler for the dialog's `close` event. A closed `<dialog>` fades or slides out with
 * a transition, but only while it is still in the DOM, so the handler calls `onClose` once the exit
 * transition has ended and the parent can then unmount it without cutting the animation short.
 */
export function useModal(
  dialog: RefObject<HTMLDialogElement | null>,
  onClose: () => void,
  initialFocus?: RefObject<HTMLElement | null>,
): () => void {
  const mounted = useRef(false);
  // Read once, on open: a different ref on a later render must not close and reopen the dialog.
  const first = useRef(initialFocus);

  useLayoutEffect(() => {
    const el = dialog.current;
    mounted.current = true;
    const visited: HTMLElement[] = [];
    const note = noteRadio(visited);
    const trap = el ? wrapTab(el, visited) : undefined;
    // Before the open, which can itself focus a radio.
    el?.addEventListener("focusin", note);
    el?.addEventListener("change", note);
    el?.showModal();
    // After the open, so the browser has already noted the opener to give the focus back to. An
    // empty ref or a disabled target takes no focus, which leaves it where `showModal()` put it.
    first.current?.current?.focus();
    if (el && trap) el.addEventListener("keydown", trap);
    opened(1);
    return () => {
      mounted.current = false;
      el?.removeEventListener("focusin", note);
      el?.removeEventListener("change", note);
      if (el && trap) el.removeEventListener("keydown", trap);
      el?.close();
      opened(-1);
    };
  }, [dialog]);

  return () => {
    const el = dialog.current;
    if (!el) return;
    void exitTransitions(el).then(() => {
      // Skip a close that an unmount caused, and the one StrictMode's remount leaves behind (the
      // dialog is open again by the time its event fires).
      if (mounted.current && !el.open) onClose();
    });
  };
}

/**
 * The backdrop press that closes a modal: a click whose press both began and ended on the
 * `<dialog>` element itself (its backdrop), not on its contents. A press that began on a control
 * inside does not count when its click lands on the `<dialog>`: a `Menu` opens on the press and
 * makes the rest of the dialog inert under it, so the browser hands that click to the `<dialog>`.
 */
export function useBackdropClose(dialog: RefObject<HTMLDialogElement | null>): {
  onPointerDown: (event: { target: EventTarget }) => void;
  onClick: (event: { target: EventTarget }) => void;
} {
  const pressedBackdrop = useRef(false);
  return {
    onPointerDown: (event) => {
      pressedBackdrop.current = event.target === dialog.current;
    },
    onClick: (event) => {
      const began = pressedBackdrop.current;
      pressedBackdrop.current = false;
      if (began && event.target === dialog.current) dialog.current?.close();
    },
  };
}
