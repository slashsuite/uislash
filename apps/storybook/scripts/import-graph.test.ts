import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { barrelOf, closureOf, UI_BARREL } from "./import-graph.js";
import { repo } from "./visual-plan.fixture.js";
import { repoRoot } from "./visual-tools.js";

describe("closureOf", () => {
  const barrel = barrelOf(repo.read);

  it("follows a named import through the barrel to its module only", () => {
    const closure = closureOf("apps/storybook/src/Button.stories.tsx", repo.read, barrel);
    expect([...closure].toSorted()).toEqual([
      "apps/storybook/src/Button.stories.tsx",
      "packages/ui-react/src/Button.tsx",
      "packages/ui-react/src/focus.ts",
    ]);
  });

  it("skips type-only imports and follows a namespace import to every module", () => {
    const card = closureOf("apps/storybook/src/Card.stories.tsx", repo.read, barrel);
    expect(card.has("packages/ui-react/src/Button.tsx")).toBe(false);
    expect(card.has("apps/storybook/src/sample.ts")).toBe(true);
    const overview = closureOf("apps/storybook/src/overview.stories.tsx", repo.read, barrel);
    expect(overview.has("packages/ui-react/src/Stack.tsx")).toBe(true);
  });
});

describe("the real barrel", () => {
  it("holds only plain re-exports, so the graph can leave it out", () => {
    const text = readFileSync(join(repoRoot, UI_BARREL), "utf8").replaceAll(
      /\/\*[\s\S]*?\*\/|\/\/.*/g,
      "",
    );
    const values = /\bexport\s*\{[\w\s,]*\}\s*from\s*"\.\/[\w./-]+";/g;
    const types = /\bexport\s+type\s*\{[\w\s,]*\}\s*from\s*"[^"]+";/g;
    expect(text.replaceAll(values, "").replaceAll(types, "").trim()).toBe("");
    expect(text).not.toMatch(/\bas\b/);
  });
});
