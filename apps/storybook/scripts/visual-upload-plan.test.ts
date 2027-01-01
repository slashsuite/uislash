import { describe, expect, it } from "vitest";
import { planCapture, type Plan } from "./visual-plan.js";
import { grouping, repo } from "./visual-plan.fixture.js";
import { uploadPlan, type Since } from "./visual-upload-plan.js";
import { firstAncestor, isStale } from "./visual-upload.js";

const plan = (changed: string[], everything = false) =>
  planCapture({ repo, grouping, changed, everything });

/** Per group picked, its captures as `[stems, themes]`. */
const capturesOf = (result: Plan) =>
  Object.fromEntries(
    result.picked.map((group) => [
      group.slug,
      group.captures.map((c) => [c.files.map((file) => file.stem), c.themes]),
    ]),
  );

const [reference = "", ...others] = repo.themes;
const allOverview = ["overview", "palette", "GallerySections"];
/** The Overview group's captures when the Gallery sections are reached: every theme. */
const overviewEverywhere = [
  [allOverview, [reference]],
  [["GallerySections"], others],
];

const branch = (changed: string[]) =>
  uploadPlan("branch", { repo, grouping, changed, everything: false });

const slugs = grouping.groups.map((group) => group.slug);
/** Main's plan when every group's baseline is the same commit, but for the groups in `over`. */
const onMain = (files: string[], over: Record<string, Since | undefined> = {}) => {
  const since = new Map<string, Since>();
  for (const slug of slugs) {
    const entry = slug in over ? over[slug] : { files, why: "unreadable" };
    if (entry !== undefined) since.set(slug, entry);
  }
  return uploadPlan("main", { repo, grouping, changed: [], everything: false }, since);
};

describe("uploadPlan", () => {
  it("on a branch takes each group the change reaches whole, and skips the rest, Overview too", () => {
    expect(capturesOf(plan(["apps/storybook/src/sample.ts"])).content).toEqual([
      [["Card"], [reference]],
    ]);
    const result = branch(["apps/storybook/src/sample.ts"]);
    expect(capturesOf(result)).toEqual({ content: [[["Card", "CardBadge"], [reference]]] });
    expect(result.skipped.map((g) => g.slug)).toEqual(["layout", "actions", "overview"]);
    expect(result.picked[0]?.why).toEqual(["apps/storybook/src/sample.ts → Card"]);
  });

  it("on a branch takes Overview whole when a component change reaches the Gallery sections", () => {
    const result = branch(["packages/ui-react/src/focus.ts"]);
    expect(capturesOf(result)).toEqual({
      actions: [[["Button"], [reference]]],
      overview: overviewEverywhere,
    });
    expect(result.picked[1]?.why).toEqual([
      "packages/ui-react/src/focus.ts → overview, GallerySections",
    ]);
  });

  it("on a branch whose change reaches no story uploads nothing, and says so", () => {
    const result = branch(["AGENTS.md", "docs/releasing.md"]);
    expect(result.picked).toEqual([]);
    expect(result.notes).toContain("nothing a story shows changed: nothing is captured");
  });

  it("on a branch takes the Gallery sections in every theme when one theme changed", () => {
    const result = branch(["themes/theme-c.css"]);
    expect(capturesOf(result)).toEqual({ overview: overviewEverywhere });
    expect(result.picked[0]?.why).toEqual(["theme theme-c changed"]);
  });

  it("on a branch whose change reaches everything takes every group", () => {
    const result = branch(["bun.lock"]);
    expect(result.skipped).toEqual([]);
    expect(capturesOf(result)).toEqual(capturesOf(plan([], true)));
  });

  it("on main takes each group changed since its baseline whole, and skips the rest", () => {
    const result = onMain(["apps/storybook/src/sample.ts"]);
    expect(result.all).toBe(false);
    expect(capturesOf(result)).toEqual({ content: [[["Card", "CardBadge"], [reference]]] });
    expect(result.picked[0]?.why).toEqual(["apps/storybook/src/sample.ts → Card"]);
    expect(result.skipped.map((g) => g.slug)).toEqual(["layout", "actions", "overview"]);
  });

  it("on main takes nothing when no story changed since the baselines", () => {
    expect(onMain(["AGENTS.md", "apps/storybook/scripts/visual-plan.test.ts"]).picked).toEqual([]);
  });

  it("on main takes a group with no baseline, an old one or an unreadable diff", () => {
    const result = onMain([], { layout: undefined, actions: { files: undefined, why: "too old" } });
    expect(result.picked.map((g) => [g.slug, g.why])).toEqual([
      ["layout", ["it has no baseline yet"]],
      ["actions", ["too old"]],
    ]);
  });

  it("on main still takes a group whose change an earlier run did not upload", () => {
    const result = onMain([], {
      content: { files: ["apps/storybook/src/sample.ts"], why: "unreadable" },
    });
    expect(result.picked.map((g) => g.slug)).toEqual(["content"]);
  });

  it.each([
    "bun.lock",
    ".github/workflows/visual.yml",
    "packages/ui-react/docs/components/frame.ts",
  ])("on main takes every group whole when %s changed", (path) => {
    const result = onMain([path]);
    expect(result.all).toBe(true);
    expect(capturesOf(result)).toEqual(capturesOf(plan([], true)));
  });

  it("on main takes every group whole when asked for everything", () => {
    const result = uploadPlan("main", { repo, grouping, changed: [], everything: true });
    expect(capturesOf(result)).toEqual(capturesOf(plan([], true)));
  });
});

const isAncestor = (sha: string) => Promise.resolve(sha !== "later");

describe("firstAncestor", () => {
  it("gives the newest listed build in this commit's history, or none", async () => {
    expect(await firstAncestor(["later", "newest", "older"], isAncestor)).toBe("newest");
    expect(await firstAncestor(["later"], isAncestor)).toBeUndefined();
  });
});

describe("isStale", () => {
  it("is true for a baseline over 7 days older than the commit", () => {
    expect(isStale("2026-12-01T10:00:00+02:00", "2026-12-08T08:00:00Z")).toBe(false);
    expect(isStale("2026-12-01T10:00:00+02:00", "2026-12-08T08:00:01Z")).toBe(true);
  });
});
