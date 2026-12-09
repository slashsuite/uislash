import { describe, expect, it } from "vitest";
import { CONTRAST_BLOCK_CASES } from "./contrastBlock.cases.js";
import { splitContrastBlock } from "./contrastBlock.js";

describe.each(CONTRAST_BLOCK_CASES)(
  "splitContrastBlock: $name",
  ({ css, base, more, problems }) => {
    it("cuts the block from the base and returns its rules", () => {
      const split = splitContrastBlock(css);
      expect(split.base).toBe(base);
      expect(split.more).toBe(more);
      expect(split.problems).toHaveLength(problems);
    });
  },
);
