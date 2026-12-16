import { describe, expect, it, vi } from "vitest";
import { runGroups } from "./visual-groups.js";

const plan = {
  id: "run",
  head: "current",
  sha: "base",
  all: true,
  upload: false,
  bundle: false,
  mode: null,
  groups: ["text", "actions", "overview"].map((slug) => ({ slug, skipped: false, captures: [] })),
};
const prefix = ["wrapper", "two words", "$(exit 9)", "--"];
const command = ["bunx", "moon", "run", "storybook:visual", "--"];
const head = () => Promise.resolve("current");

function fixture(saved: unknown, failAt = -1) {
  const calls: string[][] = [];
  const run = (argv: string[]) => (calls.push(argv) === failAt ? 17 : 0);
  return { calls, result: runGroups(prefix, run, () => saved, head) };
}

describe("local visual groups", () => {
  it("wraps every group once in plan order and leaves planning and summary bare", async () => {
    const { calls, result } = fixture(plan);
    expect(await result).toBe(0);
    expect(calls).toEqual([
      [...command, "--all", "--plan-only"],
      ...plan.groups.map(({ slug }) => [...prefix, ...command, "--all", "--group", slug]),
      [...command, "--summary-only"],
    ]);
  });

  it.each([
    [1, "plan"],
    [3, "actions"],
    [5, "summary"],
  ] as const)("stops at command %i and reports %s", async (index, label) => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { calls, result } = fixture(plan, index);
      expect(await result).toBe(17);
      expect(calls).toHaveLength(index);
      expect(error).toHaveBeenCalledWith(`visual: ${label} exited with status 17`);
    } finally {
      error.mockRestore();
    }
  });

  it.each([
    [null, "no saved plan"],
    [{ ...plan, head: "old" }, "HEAD is now"],
    [{ ...plan, upload: true }, "an upload"],
    [{ ...plan, all: false }, "--all"],
    [{ ...plan, groups: [] }, "full plan"],
  ] as const)("rejects invalid plan %j before calling wrapper", async (saved, message) => {
    const { calls, result } = fixture(saved);
    await expect(result).rejects.toThrow(message);
    expect(calls).toHaveLength(1);
  });
});
