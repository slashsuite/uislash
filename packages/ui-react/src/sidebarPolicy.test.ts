import { expect, it } from "vitest";
import { resolveSidebarPolicy } from "./sidebarPolicy.js";

const shell = {
  expandedWidth: 240,
  railWidth: 80,
  constraints: [{ minContentWidth: 600 }],
  preference: "expanded",
  temporaryOpen: false,
} as const;

it.each([
  [679, "overlay"],
  [680, "rail"],
  [681, "rail"],
  [839, "rail"],
  [840, "expanded"],
  [841, "expanded"],
  [1600 / 2, "rail"],
  [1280 / 2, "overlay"],
] as const)("fits the sidebar at %i CSS pixels", (width, mode) => {
  expect(resolveSidebarPolicy({ ...shell, width })).toEqual({ mode, overlayOpen: false });
});

it.each([
  [{ minContentWidth: 700 }, "rail"],
  [{ minContentWidth: 821 }, "overlay"],
  [{ minContentWidth: 100, maxMode: "rail" }, "rail"],
  [{ minContentWidth: 100, maxMode: "overlay" }, "overlay"],
  [{ minContentWidth: 100, localColumns: 3 }, "overlay"],
  [{ minContentWidth: 100, localColumns: 2 }, "expanded"],
] as const)("honours nested constraint %o in either order", (nested, mode) => {
  const outer = { minContentWidth: 600, maxMode: "expanded" } as const;
  for (const constraints of [
    [outer, nested],
    [nested, outer],
  ]) {
    expect(resolveSidebarPolicy({ ...shell, width: 900, constraints }).mode).toBe(mode);
  }
});

it.each(["expanded", "rail"] as const)(
  "restores %s after narrowing and temporary opening",
  (preference) => {
    const input = { ...shell, preference, temporaryOpen: true, width: 500 };
    expect(resolveSidebarPolicy(input)).toEqual({
      mode: "overlay",
      overlayOpen: true,
    });
    input.width = 700;
    expect(resolveSidebarPolicy(input)).toEqual({
      mode: "rail",
      overlayOpen: true,
    });
    input.width = 900;
    expect(resolveSidebarPolicy(input)).toEqual({
      mode: preference,
      overlayOpen: preference === "rail",
    });
    input.temporaryOpen = false;
    expect(resolveSidebarPolicy(input)).toEqual({
      mode: preference,
      overlayOpen: false,
    });
  },
);

it.each(["expanded", "rail"] as const)(
  "defaults to a closed overlay before measuring for %s",
  (preference) => {
    expect(resolveSidebarPolicy({ ...shell, preference })).toEqual({
      mode: "overlay",
      overlayOpen: false,
    });
  },
);
