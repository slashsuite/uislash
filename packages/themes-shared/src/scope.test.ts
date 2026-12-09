import { describe, expect, it } from "vitest";
import { declaresDark, themeScope } from "./scope.js";

describe("themeScope", () => {
  it("reads the first top-level class rule, past an at-rule and comments", () => {
    expect(themeScope("@custom-variant dark (&:is(.dark *));\n.dark {\n  --x: 1;\n}")).toBe("dark");
    expect(themeScope("/* .nope { } */\n.a-b {\n}\n.c {\n}")).toBe("a-b");
  });

  it("reads a minified rule that follows a semicolon or a brace", () => {
    expect(themeScope("@custom-variant dark (&:is(.dark *));.dark{--x:1}")).toBe("dark");
    expect(themeScope(".a{--x:1}.b{--y:2}")).toBe("a");
  });

  it("returns undefined when there is no class rule", () => {
    expect(themeScope("body {}")).toBeUndefined();
  });
});

describe("declaresDark", () => {
  it("is true for a theme that declares the dark variant, minified or not", () => {
    expect(declaresDark("@custom-variant dark (&:where(.dark, .dark *));\n.dark{}")).toBe(true);
    expect(declaresDark(".x{}@custom-variant dark (&:where(.dark,.dark *));.dark{}")).toBe(true);
  });

  it("is false for a light theme, even one whose comment mentions the dark variant", () => {
    expect(declaresDark("/* declares no @custom-variant dark */\n.paper {\n}")).toBe(false);
    expect(declaresDark(".paper{}")).toBe(false);
  });
});

describe("a theme with a prefers-contrast: more block", () => {
  const block = "@media (prefers-contrast: more) {\n  .dark .x { color: #fff; }\n}\n";
  const plain = "@custom-variant dark (&:where(.dark, .dark *));\n.dark {\n  --x: 1;\n}\n";
  const minified = "@custom-variant dark (&:where(.dark,.dark *));.dark{--x:1}";

  it("reads the same scope and scheme, minified or not, before or after the block", () => {
    for (const css of [
      plain + block,
      minified + "@media (prefers-contrast:more){.dark .x{color:#fff}}",
    ]) {
      expect(themeScope(css)).toBe("dark");
      expect(declaresDark(css)).toBe(true);
    }
    expect(themeScope(".paper{}@media (prefers-contrast:more){.paper .x{color:#000}}")).toBe(
      "paper",
    );
    expect(declaresDark(".paper{}@media (prefers-contrast:more){.paper .x{color:#000}}")).toBe(
      false,
    );
  });
});
