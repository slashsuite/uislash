import { describe, expect, it } from "vitest";
import { highContrastFailures, scopingFailures } from "./highContrast.js";

const base =
  "@custom-variant dark (&:where(.dark, .dark *));\n.dark { color-scheme: dark; }\n.dark .bg-white { background-color: #1e1e2e; }\n.dark ::selection,\n.dark::selection { color: #ffffff; }\n";

/** The selection rule the contract reads, with `ink` on white. */
const sel = (ink: string): string =>
  `.dark ::selection, .dark::selection { background-color: #ffffff; color: ${ink}; }`;
/** A theme whose selection is black on white, with `block` as its prefers-contrast: more block. */
const theme = (block: string): string =>
  `.dark { color-scheme: dark; }\n${sel("#000000")}\n@media (prefers-contrast: more) { ${block} }`;
/** The selection lines of the high-contrast failures; the other contracts need a full theme. */
const selectionLines = (css: string): string[] =>
  highContrastFailures(css, {}).filter((line) => line.includes("::selection"));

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

  it("fails an unscoped rule in the base", () => {
    expect(scopingFailures(`${base}.link { color: red; }`)).toEqual([".link: not under .dark"]);
  });

  it("fails an @import, a second block and an at-rule inside the block", () => {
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

  it("holds selected text to 7:1 only when the block restates the selection rule", () => {
    expect(selectionLines(theme(sel("#767676")))).toEqual([
      "prefers-contrast: more: ::selection: text #767676 on #ffffff is 4.54:1, needs 7:1",
    ]);
    // A lone `.dark::selection` is not the rule the contract reads, so selection is not rerun.
    expect(selectionLines(theme(".dark::selection { color: #767676; }"))).toEqual([]);
  });
});
