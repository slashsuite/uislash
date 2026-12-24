import { act, screen } from "./render.harness.js";
import { expect, vi, beforeEach, afterEach } from "vitest";
import { shellLayout } from "./dom.harness.js";
let reportWidth: (width: number) => void;
export function observeSidebar() {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private callback: (entries: { contentRect: { width: number } }[]) => void) {}
        observe(target: Element) {
          if (target.matches(":has(> main)"))
            reportWidth = (width) => this.callback([{ contentRect: { width } }]);
        }
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
}
export function measure(width: number) {
  act(() => reportWidth(width));
}
export const tools = [
  { label: "Work", mark: <svg aria-label="Logo" />, items: [{ label: "Inbox", href: "#inbox" }] },
  {
    label: "People",
    current: true,
    items: [
      { label: "Team", href: "#team" },
      { label: "Profile", href: "#profile", selected: true },
    ],
  },
];
export const button = (name: string) => screen.getByRole("button", { name });
export const rail = () => screen.getByRole("complementary");
export function checkWidth(px: number) {
  expect(shellLayout(rail()).utilities).toContain("hidden shrink-0 lg:block");
  expect(shellLayout(rail()).utilities).toContain(`lg:w-${px / 4}`);
  expect(shellLayout(rail()).utilities).not.toMatch(/(?<!motion-safe:)transition/);
}
