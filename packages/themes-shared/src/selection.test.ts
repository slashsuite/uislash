import { describe, expect, it } from "vitest";
import { highContrastCss } from "./contrastBlock.js";
import { selectionFailures } from "./selection.js";

const theme = (rule: string): string => `.paper { color: #111111; }\n${rule}`;

/** The high-contrast view, or "" when the CSS has no block. */
const view = (sheet: string): string => highContrastCss(sheet) ?? "";

describe("selectionFailures", () => {
  it("passes a scoped rule whose text clears AA on its background", () => {
    expect(
      selectionFailures(
        theme(
          ".paper ::selection,\n.paper::selection {\n  background-color: #1e3a8a;\n  color: #ffffff;\n}",
        ),
      ),
    ).toEqual([]);
  });

  it("names a theme with no selection rule", () => {
    expect(selectionFailures(theme(".paper .bg-white { background-color: #ffffff; }"))).toEqual([
      '::selection: no ".paper ::selection, .paper::selection" rule',
    ]);
  });

  it("names the ratio of selected text under AA", () => {
    expect(
      selectionFailures(
        theme(
          ".paper ::selection, .paper::selection { background-color: #cccccc; color: #ffffff; }",
        ),
      ),
    ).toEqual(["::selection: text #ffffff on #cccccc is 1.60:1, needs 4.5:1"]);
  });

  it("refuses a translucent highlight, which cannot be measured on its own", () => {
    expect(
      selectionFailures(
        theme(
          ".paper ::selection, .paper::selection { background-color: rgba(0, 0, 0, 0.2); color: #111111; }",
        ),
      ),
    ).toEqual(["::selection: the background and the text must be opaque colours"]);
  });
});

describe("selectionFailures on a prefers-contrast: more block", () => {
  // #595959 on #ffffff is 7.00:1; #767676 on #ffffff is 4.54:1: AA, but not 7.
  const base = theme(
    ".paper ::selection, .paper::selection { background-color: #ffffff; color: #767676; }",
  );
  const block = (ink: string) =>
    `${base}\n@media (prefers-contrast: more) {\n.paper ::selection, .paper::selection { background-color: #ffffff; color: ${ink}; }\n}`;

  it("reads the base rule only, whatever the block restates", () => {
    expect(selectionFailures(block("#cccccc"))).toEqual([]);
  });

  it("reads the block's rule in the high-contrast view at 7:1", () => {
    expect(selectionFailures(view(block("#595959")), 7)).toEqual([]);
    expect(selectionFailures(view(block("#767676")), 7)).toEqual([
      "::selection: text #767676 on #ffffff is 4.54:1, needs 7:1",
    ]);
  });
});
