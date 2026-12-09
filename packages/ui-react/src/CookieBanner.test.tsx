// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { CookieBanner } from "./CookieBanner.js";
import { render, screen, user } from "./render.harness.js";

function setup(policyHref?: string) {
  const calls = { onAccept: vi.fn(), onReject: vi.fn(), onManage: vi.fn() };
  render(
    <CookieBanner {...calls} policyHref={policyHref}>
      We use cookies to see which pages people read.
    </CookieBanner>,
  );
  return calls;
}

describe("CookieBanner", () => {
  it("is a region named Cookie consent", () => {
    setup();
    expect(screen.getByRole("region", { name: "Cookie consent" })).toBeTruthy();
  });

  it.each([
    ["Accept all", "onAccept"],
    ["Reject all", "onReject"],
    ["Manage cookies", "onManage"],
  ] as const)("%s calls only %s", async (name, callback) => {
    const calls = setup();
    await user().click(screen.getByRole("button", { name }));
    for (const [key, fn] of Object.entries(calls)) {
      expect(fn).toHaveBeenCalledTimes(key === callback ? 1 : 0);
    }
  });

  it("draws Accept all and Reject all the same", () => {
    setup();
    expect(screen.getByRole("button", { name: "Reject all" }).className).toBe(
      screen.getByRole("button", { name: "Accept all" }).className,
    );
  });

  it("links the policy when given", () => {
    setup("/cookies");
    expect(screen.getByRole("link", { name: "Cookie policy" }).getAttribute("href")).toBe(
      "/cookies",
    );
  });

  it("has no policy link without policyHref", () => {
    setup();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
