import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { barrelChanges, barrelOf, closureOf, UI_BARREL } from "./import-graph.js";
import { repo } from "./visual-plan.fixture.js";
import { readRepo } from "./visual-plan.js";
import { repoRoot } from "./visual-tools.js";

describe("closureOf", () => {
  const barrel = barrelOf(repo.read);

  it("follows a named import through the barrel to its module only", () => {
    const closure = closureOf("apps/storybook/src/Button.stories.tsx", repo.read, barrel);
    expect([...closure].toSorted()).toEqual([
      "apps/storybook/src/Button.stories.tsx",
      "packages/ui-react/src/Button.tsx",
      "packages/ui-react/src/focus.ts",
      "packages/ui-react/src/index.ts",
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

const after = (text: string) => (path: string) => (path === UI_BARREL ? text : repo.read(path));

describe("barrelChanges", () => {
  const now = repo.read(UI_BARREL) ?? "";

  it("names the module of a new export, and of one that moved to another module", () => {
    const withoutCard = now.replace(/export \{\s*Card[^;]*;/, "");
    expect(withoutCard).not.toBe(now);
    expect(barrelChanges(withoutCard, repo.read)).toEqual(["packages/ui-react/src/Card.tsx"]);
    const moved = now.replace('Stack } from "./Stack.js"', 'Stack } from "./Button.js"');
    expect(barrelChanges(now, after(moved))).toEqual(["packages/ui-react/src/Button.tsx"]);
  });

  it("names nothing for a new type or a comment", () => {
    const text = `${now}\n// as is\nexport type { CalendarDate } from "@internationalized/date";`;
    expect(barrelChanges(now, after(text))).toEqual([]);
  });

  it("understands the real barrel", async () => {
    const { read } = await readRepo(repoRoot);
    const text = readFileSync(join(repoRoot, UI_BARREL), "utf8");
    expect(barrelChanges(text, read)).toEqual([]);
    expect(barrelChanges("", read)).toContain("packages/ui-react/src/Button.tsx");
  });

  it.each([
    'import "./side-effect.js";',
    'export * from "./Card.js";',
    "export const x = 1;",
    'export { parseDate } from "@internationalized/date";',
  ])("gives up on %s", (line) => {
    expect(barrelChanges(now, after(`${now}\n${line}`))).toBeUndefined();
    expect(barrelChanges(`${now}\n${line}`, repo.read)).toBeUndefined();
  });

  it("gives up on a renamed export", () => {
    const renamed = now.replace("{ Stack }", "{ Stack as Row }");
    expect(barrelChanges(now, after(renamed))).toBeUndefined();
  });
});
