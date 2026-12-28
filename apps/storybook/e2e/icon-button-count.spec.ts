import { expect, test, type Locator } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

function observe(locator: Locator) {
  return locator.evaluate(
    (element) =>
      new Promise<{
        left: number;
        right: number;
        top: number;
        bottom: number;
        width: number;
        height: number;
        visible: number;
      }>((resolve) => {
        const observer = new IntersectionObserver(([entry]) => {
          if (!entry) return;
          observer.disconnect();
          const { left, right, top, bottom, width, height } = entry.boundingClientRect;
          resolve({ left, right, top, bottom, width, height, visible: entry.intersectionRatio });
        });
        observer.observe(element);
      }),
  );
}

for (const dir of ["ltr", "rtl"]) {
  const corner = dir === "ltr" ? "right" : "left";
  for (const width of [390, 1440]) {
    test(`the alert count stays on the bell and clear of nearby actions at ${width}px ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(
        `/iframe.html?id=actions-iconbutton--badged&viewMode=story&globals=theme:${referenceTheme}`,
      );
      await page.evaluate((direction) => {
        document.documentElement.dir = direction;
      }, dir);
      await Promise.all(
        ["sm", "md", "lg", "responsive"].map(async (name) => {
          const row = page.getByRole("navigation", { name, exact: true });
          const zero = row.getByRole("button", { name: "Alerts", exact: true });
          const eight = row.getByRole("link", { name: "Alerts, 8" });
          const pair = row.getByRole("button", { name: "Alerts, 99" });
          const capped = row.getByRole("link", { name: "Alerts, 120" });
          const theme = row.getByRole("button", { name: "Theme" });
          const [header, plain, one, two, wide, next] = await Promise.all([
            observe(row),
            observe(zero),
            observe(eight),
            observe(pair),
            observe(capped),
            observe(theme),
          ]);
          await Promise.all(
            (
              [
                [eight, "8", one, plain, two],
                [pair, "99", two, one, wide],
                [capped, "99+", wide, two, next],
              ] as const
            ).map(async ([target, text, box, before, after]) => {
              // The decorative bell has no accessible name or role.
              const [icon, count] = await Promise.all([
                observe(target.getByTestId("counted-icon")),
                observe(target.getByText(text, { exact: true })),
              ]);
              expect([box.width, box.height]).toEqual([plain.width, plain.height]);
              expect(count.visible).toBe(1);
              expect(count.top).toBeGreaterThan(header.top);
              expect(count.bottom).toBeLessThan(header.bottom);
              expect(count.left).toBeGreaterThan(dir === "ltr" ? before.right : after.right);
              expect(count.right).toBeLessThan(dir === "ltr" ? after.left : before.left);
              const end = icon[corner];
              expect(count.left).toBeLessThan(end);
              expect(count.right).toBeGreaterThan(end);
              expect(count.bottom).toBeGreaterThan(icon.top);
              expect(count.bottom).toBeLessThan(icon.top + icon.height / 4);
            }),
          );
        }),
      );
      const small = page.getByRole("navigation", { name: "sm" });
      const pair = small.getByRole("button", { name: "Alerts, 99" });
      const capped = small.getByRole("link", { name: "Alerts, 120" });
      await page.addStyleTag({ content: "* { transition: none !important; }" });
      await pair.press("Tab");
      await expect(capped).toBeFocused();
      const outline = await capped.evaluate((element) => {
        const style = element.computedStyleMap();
        return {
          width: style.get("outline-width")?.toString(),
          offset: style.get("outline-offset")?.toString(),
          line: style.get("outline-style")?.toString(),
          color: style.get("outline-color")?.toString(),
        };
      });
      expect(outline).toMatchObject({ width: "2px", offset: "2px", line: "solid" });
      expect(outline.color).not.toMatch(/transparent|^rgba\(.*?, 0\)$|\/ 0\)$/);
    });
  }
}
