import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { isRecord } from "../scripts/visual-index.js";
import { readRepo } from "../scripts/visual-plan.js";

type IndexEntry = { title: string; type: string };

const isIndexEntry = (value: unknown): value is IndexEntry =>
  isRecord(value) && typeof value["title"] === "string" && typeof value["type"] === "string";

/** The entries of Storybook's `index.json`, in the order it lists them. */
function indexEntries(index: unknown): IndexEntry[] {
  const entries = isRecord(index) && isRecord(index["entries"]) ? index["entries"] : {};
  return Object.values(entries).filter(isIndexEntry);
}

test("the sidebar's top-level order is Overview, then the site's rail", async ({ page }) => {
  await test.step("read the sidebar's top-level order", async () => {
    const { sections } = await readRepo(join(import.meta.dirname, "..", "..", ".."));
    const response = await page.request.get("/index.json");
    const index: unknown = await response.json();
    // Entries come back in sidebar order; the first segment of each title is the top-level group.
    const topLevel = [...new Set(indexEntries(index).map((entry) => entry.title.split("/")[0]))];
    expect(topLevel).toEqual(["Overview", ...sections.map((section) => section.title)]);
  });
});
