// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { IconButton } from "./IconButton.js";
import { render, screen } from "./render.harness.js";

describe("IconButton", () => {
  it("is a button named and titled by its label", () => {
    render(<IconButton label="Switch to dark theme" icon="close" />);
    const button = screen.getByRole("button", { name: "Switch to dark theme" });
    expect(button.getAttribute("title")).toBe("Switch to dark theme");
  });

  it("clears the capped count and restores the link name when alerts are read", () => {
    const { rerender } = render(
      <IconButton href="#alerts" label="Alerts" icon="bell" count={120} />,
    );
    expect(screen.getByRole("link", { name: "Alerts, 120" }).textContent).toBe("99+");
    rerender(<IconButton href="#alerts" label="Alerts" icon="bell" count={0} />);
    expect(screen.getByRole("link", { name: "Alerts" }).textContent).toBe("");
  });

  it("is type button by default", () => {
    render(<IconButton label="a" icon="close" />);
    expect(screen.getByRole("button", { name: "a" }).getAttribute("type")).toBe("button");
  });

  it("takes the caller's type", () => {
    render(<IconButton label="a" type="submit" icon="close" />);
    expect(screen.getByRole("button", { name: "a" }).getAttribute("type")).toBe("submit");
  });
});

describe("IconButton with a responsive size", () => {
  it("keeps its label as its name", () => {
    render(<IconButton label="Close" icon="close" size={{ base: "md", md: "lg" }} />);
    const button = screen.getByRole("button", { name: "Close" });
    expect(button.getAttribute("title")).toBe("Close");
  });
});
