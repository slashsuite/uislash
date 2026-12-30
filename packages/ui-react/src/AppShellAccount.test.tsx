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
