// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { popoverTargetOf, stubPopover, unstubPopover } from "./dom.harness.js";
import { act, render, screen, user, within } from "./render.harness.js";
import { AppShellAccount } from "./AppShellAccount.js";
import { Button } from "./Button.js";

beforeEach(stubPopover);
afterEach(unstubPopover);

const name = "Alexandra Morgan-Santiago van der Westhuizen";
const identity = "alexandra.morgan-santiago@research-studio.example";

it("marks the visible name and keeps the complete identity and POST action in the panel", async () => {
  const submit = vi.fn();
  render(
    <AppShellAccount
      name={name}
      nameProps={{ "data-account-name": "viewer" }}
      identity={identity}
      roles={["Reviewer", "Editor"]}
      label="Profile"
      action={
        <form
          method="post"
          action="/logout"
          onSubmit={(event) => {
            event.preventDefault();
            submit(event.currentTarget.method, event.currentTarget.getAttribute("action"));
          }}
        >
          <Button type="submit">Log out</Button>
        </form>
      }
    />,
  );
  const trigger = screen.getByRole("button", { name: `Profile ${name} ${identity}` });
  expect(within(trigger).getByText(name).getAttribute("data-account-name")).toBe("viewer");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("button", { name: "Log out" })).toBeNull();
  // jsdom does not follow a native popovertarget. Chromium exercises the actual trigger.
  act(() => popoverTargetOf(trigger).showPopover());
  const panel = within(screen.getByRole("dialog", { name: "Profile" }));
  expect(panel.getByText(name).hasAttribute("data-account-name")).toBe(false);
  expect(panel.getByText(identity)).toBeTruthy();
  expect(panel.getByText("Reviewer")).toBeTruthy();
  expect(panel.getByText("Editor")).toBeTruthy();
  await user().click(panel.getByRole("button", { name: "Log out" }));
  expect(submit).toHaveBeenCalledWith("post", "/logout");
});

it("keeps permitted settings when a visitor replaces a member", () => {
  const settings = {
    label: "Preferences",
    items: [{ label: "Models", href: "#models", selected: true }],
  };
  const { rerender } = render(
    <AppShellAccount
      name={name}
      identity={identity}
      roles={["Editor"]}
      settings={settings}
      action={<Button>Sign out</Button>}
    />,
  );
  rerender(
    <AppShellAccount
      label="Profile"
      status="Sign in"
      settings={settings}
      action={<Button>Sign in</Button>}
    />,
  );
  const trigger = screen.getByRole("button", { name: "Profile Sign in, Preferences, Models" });
  act(() => popoverTargetOf(trigger).showPopover());
  const panel = within(screen.getByRole("dialog", { name: "Profile" }));
  expect(panel.getByRole("heading", { name: "Preferences" })).toBeTruthy();
  expect(panel.getByRole("link", { name: "Models" }).getAttribute("aria-current")).toBe("page");
  expect(panel.queryByText(identity)).toBeNull();
  expect(panel.queryByText("Editor")).toBeNull();
  expect(panel.getByRole("button", { name: "Sign in" })).toBeTruthy();
});

it("omits empty settings and names the panel close action", () => {
  render(
    <AppShellAccount
      status="Guest"
      closeLabel="Dismiss profile"
      settings={{ label: "Preferences", items: [] }}
      action={<Button>Sign in</Button>}
    />,
  );
  const trigger = screen.getByRole("button", { name: "Account Guest" });
  act(() => popoverTargetOf(trigger).showPopover());
  const panel = within(screen.getByRole("dialog", { name: "Account" }));
  expect(panel.queryByRole("heading")).toBeNull();
  expect(panel.queryByRole("tablist")).toBeNull();
  expect(panel.getByRole("button", { name: "Dismiss profile" })).toBeTruthy();
});
