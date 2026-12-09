import { describe, expect, it } from "vitest";
import { CONTRAST_BLOCK_CASES } from "../../core/src/contrastBlock.cases.js";
import { highContrastCss, splitContrastBlock } from "./contrastBlock.js";

/** The view a case expects: undefined with no block, else the base and the block's rules after it. */
const expectedView = (base: string, more: string | undefined): string | undefined =>
  more === undefined ? undefined : `${base}\n${more}`;

describe.each(CONTRAST_BLOCK_CASES)(
  "splitContrastBlock: $name",
  ({ css, base, more, problems }) => {
    it("cuts the block from the base and returns its rules", () => {
      const split = splitContrastBlock(css);
      expect(split.base).toBe(base);
      expect(split.more).toBe(more);
      expect(split.problems).toHaveLength(problems);
    });

    it("lays the block's rules after the base for the high-contrast view", () => {
      expect(highContrastCss(css)).toBe(expectedView(base, more));
    });
  },
);
