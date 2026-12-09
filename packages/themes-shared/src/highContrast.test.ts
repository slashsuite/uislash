import { describe, expect, it } from "vitest";
import { highContrastFailures, scopingFailures } from "./highContrast.js";

const base =
  "@custom-variant dark (&:where(.dark, .dark *));\n.dark { color-scheme: dark; }\n.dark .bg-white { background-color: #1e1e2e; }\n.dark ::selection,\n.dark::selection { color: #ffffff; }\n";

describe("scopingFailures", () => {
  it("passes scoped rules with one scoped prefers-contrast: more block, plain or minified", () => {
    expect(scopingFailures(base)).toEqual([]);
    expect(
      scopingFailures(
        `${base}@media (prefers-contrast: more) {\n  .dark .bg-white { background-color: #000000; }\n}\n`,
      ),
    ).toEqual([]);
    expect(
      scopingFailures(
        ".dark{color-scheme:dark}.dark .x{color:#fff}@media (prefers-contrast:more){.dark .x{color:#fff}}",
      ),
    ).toEqual([]);
  });

  it("fails an unscoped rule, in the base or in the block", () => {
    expect(scopingFailures(`${base}.link { color: red; }`)).toEqual([".link: not under .dark"]);
    expect(
      scopingFailures(`${base}@media (prefers-contrast: more) { .link { color: red; } }`),
    ).toEqual(["prefers-contrast: more: .link: not under .dark"]);
  });

  it("fails any other at-rule, a second block and an at-rule inside the block", () => {
    expect(scopingFailures(`${base}@media (min-width: 1px) { .dark .x { color: red; } }`)).toEqual([
      "@media (min-width: 1px): the one block at-rule a theme may hold is @media (prefers-contrast: more)",
    ]);
    expect(scopingFailures(`${base}@import "x.css";`)).toEqual([
      "an at-rule other than @custom-variant outside the one block",
    ]);
    const block = "@media (prefers-contrast: more) { .dark .x { color: red; } }";
    expect(scopingFailures(`${base}${block}${block}`)).toHaveLength(1);
    expect(
      scopingFailures(
        `${base}@media (prefers-contrast: more) { @supports (color: red) { .dark .x { color: red; } } }`,
      ),
    ).toEqual([
      "@media (prefers-contrast: more): the block holds an at-rule; it holds plain rules only",
    ]);
  });
});

describe("highContrastFailures", () => {
  it("is empty for a theme with no block", () => {
    expect(highContrastFailures(base, { ink: ["text-slate-900"] })).toEqual([]);
  });

  it("measures the block and marks every line as the high-contrast view", () => {
    const failures = highContrastFailures(
      `${base}@media (prefers-contrast: more) { .dark .bg-white { background-color: #000000; } }`,
      { surface: ["bg-white"], ink: ["text-slate-900"] },
    );
    expect(failures.length).toBeGreaterThan(0);
    expect(failures.every((line) => line.startsWith("prefers-contrast: more: "))).toBe(true);
  });
});
