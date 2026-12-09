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

  it("Accept all calls onAccept only", async () => {
    const calls = setup();
    await user().click(screen.getByRole("button", { name: "Accept all" }));
    expect(calls.onAccept).toHaveBeenCalledOnce();
    expect(calls.onReject).not.toHaveBeenCalled();
    expect(calls.onManage).not.toHaveBeenCalled();
  });

  it("Reject all calls onReject only", async () => {
    const calls = setup();
    await user().click(screen.getByRole("button", { name: "Reject all" }));
    expect(calls.onReject).toHaveBeenCalledOnce();
    expect(calls.onAccept).not.toHaveBeenCalled();
    expect(calls.onManage).not.toHaveBeenCalled();
  });

  it("Manage cookies calls onManage only", async () => {
    const calls = setup();
    await user().click(screen.getByRole("button", { name: "Manage cookies" }));
    expect(calls.onManage).toHaveBeenCalledOnce();
    expect(calls.onAccept).not.toHaveBeenCalled();
    expect(calls.onReject).not.toHaveBeenCalled();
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
