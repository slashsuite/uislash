// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { stubDialog } from "./dom.harness.js";
import { CookiePreferences } from "./CookiePreferences.js";
import { render, screen, user } from "./render.harness.js";

// stubDialog supplies the modal <dialog> methods jsdom lacks.
beforeEach(stubDialog);

const CATEGORIES = [
  { id: "needed", label: "Needed", description: "Sign-in and the cart.", required: true },
  { id: "analytics", label: "Analytics", description: "Which pages people read." },
  { id: "ads", label: "Advertising", description: "Ads on other sites." },
];

function setup() {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(
    <CookiePreferences
      categories={CATEGORIES}
      value={{ analytics: true }}
      onSave={onSave}
      onClose={onClose}
    />,
  );
  return { onSave, onClose };
}

describe("CookiePreferences", () => {
  it("starts from value, with a required category on", () => {
    setup();
    expect(screen.getByRole("switch", { name: /^Needed/ }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("switch", { name: /^Analytics/ }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.getByRole("switch", { name: /^Advertising/ }).getAttribute("aria-checked")).toBe(
      "false",
    );
  });

  it("keeps a required category on and says why", async () => {
    const { onSave } = setup();
    const needed = screen.getByRole("switch", { name: /^Needed/ });
    expect(needed.getAttribute("aria-disabled")).toBe("true");
    const described = (needed.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");
    // The reason is the tooltip with anchor positioning, else the native title (jsdom).
    expect(`${needed.getAttribute("title") ?? ""} ${described}`).toContain("The site needs these to work.");
    await user().click(needed);
    await user().click(screen.getByRole("button", { name: "Save choices" }));
    expect(onSave).toHaveBeenCalledWith({ needed: true, analytics: true, ads: false });
  });

  it("saves the draft on Save choices", async () => {
    const { onSave } = setup();
    await user().click(screen.getByRole("switch", { name: /^Advertising/ }));
    await user().click(screen.getByRole("switch", { name: /^Analytics/ }));
    expect(onSave).not.toHaveBeenCalled();
    await user().click(screen.getByRole("button", { name: "Save choices" }));
    expect(onSave).toHaveBeenCalledWith({ needed: true, analytics: false, ads: true });
  });

  it("Reject all saves every optional category off", async () => {
    const { onSave } = setup();
    await user().click(screen.getByRole("button", { name: "Reject all" }));
    expect(onSave).toHaveBeenCalledWith({ needed: true, analytics: false, ads: false });
  });

  it("Accept all saves every category on", async () => {
    const { onSave } = setup();
    await user().click(screen.getByRole("button", { name: "Accept all" }));
    expect(onSave).toHaveBeenCalledWith({ needed: true, analytics: true, ads: true });
  });

  it("draws Accept all and Reject all the same", () => {
    setup();
    expect(screen.getByRole("button", { name: "Reject all" }).className).toBe(
      screen.getByRole("button", { name: "Accept all" }).className,
    );
  });

  it("Close calls onClose and saves nothing", async () => {
    const { onSave, onClose } = setup();
    await user().click(screen.getByRole("switch", { name: /^Advertising/ }));
    await user().click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });
});
