import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { splitContrastBlock } from "../../../packages/themes-shared/src/contrastBlock.js";
import { THEMES } from "../src/build.js";

const CHECK = join(import.meta.dirname, "../src/check.ts");
const dir = mkdtempSync(join(tmpdir(), "theme-check-"));
const base = readFileSync(join(THEMES, "slash-suite.css"), "utf8");
const INK =
  /(\.slash-suite \.text-slate-900,\n\.slash-suite \.text-slate-800 \{\n\s+color: )#[0-9a-f]{6}/;

const put = (name: string, css: string): string => {
  const path = join(dir, name);
  writeFileSync(path, css);
  return path;
};
const check = (...paths: string[]) => {
  const run = spawnSync("bun", [CHECK, ...paths], { encoding: "utf8" });
  return { code: run.status, out: run.stdout, err: run.stderr };
};

describe("check.ts", () => {
  it("passes a theme kept outside the repo", () => {
    const path = put("pass.css", base);
    const run = check(path);
    expect(run.code).toBe(0);
    expect(run.out).toBe(`${path}: passes\n`);
  });

  it("passes every repo theme that ships a prefers-contrast: more block", () => {
    // Every theme with a block, in sorted order; none is named, so another one changes nothing here.
    const withBlock = readdirSync(THEMES)
      .filter((name) => name.endsWith(".css"))
      .toSorted()
      .map((name) => ({ name, css: readFileSync(join(THEMES, name), "utf8") }))
      .filter(({ css }) => splitContrastBlock(css).more !== undefined);
    expect(withBlock.length).toBeGreaterThan(0);
    for (const { name, css } of withBlock) {
      const path = put(`with-block-${name}`, css);
      expect(splitContrastBlock(readFileSync(path, "utf8")).more).not.toBeUndefined();
      const run = check(path);
      expect(run.code).toBe(0);
      expect(run.out).toBe(`${path}: passes\n`);
    }
  });

  it("fails a theme whose ink is white, naming the contrast failure", () => {
    expect(INK.test(base)).toBe(true);
    const path = put("white-ink.css", base.replace(INK, "$1#ffffff"));
    const run = check(path);
    expect(run.code).toBe(1);
    expect(run.out).toBe("");
    expect(run.err).toMatch(new RegExp(`^${path}: .*text-slate-900`, "m"));
  });

  it("reports a colour the contracts cannot read as a failure, with no stack trace", () => {
    const path = put("var.css", base.replace(INK, "$1var(--brand-ink)"));
    const run = check(path);
    expect(run.code).toBe(1);
    expect(run.err).toMatch(new RegExp(`^${path}: .*cannot read the colour`, "m"));
    expect(run.err).not.toMatch(/\n\s+at /);
  });

  it("keeps every failure line when a chart colour cannot be read", () => {
    const CAT = /(\.slash-suite \.text-indigo-600 \{\n\s+color: )#[0-9a-f]{6}/;
    expect(CAT.test(base)).toBe(true);
    const path = put("chart-var.css", base.replace(CAT, "$1var(--x)").replace(INK, "$1#ffffff"));
    const run = check(path);
    expect(run.code).toBe(1);
    expect(run.err).toMatch(
      new RegExp(`^${path}: warning: chart, cat1 and cat2: .*cannot read the colour`, "m"),
    );
    expect(run.err).toMatch(new RegExp(`^${path}: .*text-slate-900`, "m"));
  });

  it("fails a prefers-contrast: more block whose ink is dim, naming the block", () => {
    const block =
      "@media (prefers-contrast: more) {\n  .slash-suite .text-slate-900 { color: #767676; }\n}\n";
    const path = put("dim-block.css", base + block);
    const run = check(path);
    expect(run.code).toBe(1);
    expect(run.err).toMatch(
      new RegExp(`^${path}: prefers-contrast: more: .*text-slate-900 #767676.*needs 7:1`, "m"),
    );
  });

  it("fails any other block at-rule rather than skip its rules", () => {
    const path = put(
      "min-width.css",
      `${base}@media (min-width: 1px) {\n  .slash-suite .text-slate-900 { color: #ffffff; }\n}\n`,
    );
    const run = check(path);
    expect(run.code).toBe(1);
    expect(run.err).toMatch(
      new RegExp(`^${path}: @media \\(min-width: 1px\\): the one block`, "m"),
    );
  });

  it("exits 2 with no arguments or an unreadable file", () => {
    expect(check().code).toBe(2);
    const missing = join(dir, "missing.css");
    const run = check(missing);
    expect(run.code).toBe(2);
    expect(run.err).toContain(missing);
  });
});
