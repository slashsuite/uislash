import { expect, test, type Page } from "@playwright/test";
import {
  drawnMode,
  fits,
  checkLinks,
  readable,
  remember,
  step,
  viewport,
  visit,
} from "./adaptive.js";
const faults: [string, string, (page: Page) => Promise<unknown>][] = [
  ["scroll", "horizontal scroll", fits],
  ["small", "undersized main", readable],
  ["mode", "rail disagrees", drawnMode],
  ["duplicate", "duplicate focus", (page) => checkLinks(page, false)],
  ["short", "main does not fill row", readable],
  ["missing", "missing focus", (page) => checkLinks(page, true)],
  ["mode-flip", "oscillation", (page) => step(page, 768)],
  ["flip", "oscillation", (page) => step(page, 768)],
];
for (const [fault, message, check] of faults) {
  test(`rejects ${fault}`, async ({ page }) => {
    await viewport(page, 800);
    await visit(page, "", fault);
    await expect(check(page)).rejects.toThrow(message);
  });
}
for (const fault of ["node", "value"]) {
  test(`rejects lost ${fault}`, async ({ page }) => {
    await visit(page, "", fault);
    const preserved = await remember(page);
    await step(page, 1024);
    await expect(preserved()).rejects.toThrow("lost " + fault);
  });
}
