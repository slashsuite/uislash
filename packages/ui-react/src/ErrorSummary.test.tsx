// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { Combobox } from "./Combobox.js";
import { ErrorSummary } from "./ErrorSummary.js";
import { Field } from "./Field.js";
import { Input } from "./Input.js";
import { NumberField } from "./NumberField.js";
import { Radio, RadioGroup } from "./RadioGroup.js";
import { render, screen, user } from "./render.harness.js";

const ITEMS = [{ field: "email", message: "Enter an email address" }] as const;

describe("ErrorSummary", () => {
  it("renders nothing with no items", () => {
    const { container } = render(<ErrorSummary items={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("names the summary by its title and links each message to its field", () => {
    render(
      <ErrorSummary
        items={[
          { field: "email", message: "Enter an email address" },
          { field: "name", message: "Enter your name" },
        ]}
      />,
    );
    const heading = screen.getByRole("heading", { level: 2, name: "There is a problem" });
    const root = screen.getByRole("region", { name: "There is a problem" });
    expect(root.getAttribute("aria-labelledby")).toBe(heading.id);
    const links = screen.getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Enter an email address", "#email"],
      ["Enter your name", "#name"],
    ]);
  });

  it("takes the focus when it mounts with items", () => {
    render(<ErrorSummary items={ITEMS} />);
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "There is a problem" }));
  });

  it("takes the focus when its items go from none to some", () => {
    const { rerender } = render(<ErrorSummary items={[]} />);
    expect(document.activeElement).toBe(document.body);
    rerender(<ErrorSummary items={ITEMS} />);
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "There is a problem" }));
  });

  it("is not an alert", () => {
    render(<ErrorSummary items={ITEMS} />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("region", { name: "There is a problem" }).getAttribute("role"),
    ).toBeNull();
  });

  it("a link focuses its Field's control", async () => {
    render(
      <>
        <ErrorSummary items={ITEMS} />
        <Field label="Email" htmlFor="email" error="Enter an email address">
          <Input id="email" />
        </Field>
      </>,
    );
    await user().click(screen.getByRole("link", { name: "Enter an email address" }));
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Email" }));
  });

  it("a link to a Combobox focuses its input", async () => {
    render(
      <>
        <ErrorSummary items={[{ field: "fruit", message: "Pick a fruit" }]} />
        <Combobox
          id="fruit"
          label="Fruit"
          items={[{ value: "a", label: "Apple" }]}
          error="Pick a fruit"
        />
      </>,
    );
    await user().click(screen.getByRole("link", { name: "Pick a fruit" }));
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Fruit" }));
  });

  it("a link to a NumberField focuses its input", async () => {
    render(
      <>
        <ErrorSummary items={[{ field: "qty", message: "Enter a quantity" }]} />
        <NumberField id="qty" label="Quantity" error="Enter a quantity" />
      </>,
    );
    await user().click(screen.getByRole("link", { name: "Enter a quantity" }));
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Quantity" }));
  });

  it("a link to a RadioGroup, whose id is on its root, focuses its first radio", async () => {
    render(
      <>
        <ErrorSummary items={[{ field: "size", message: "Choose a size" }]} />
        <RadioGroup id="size" label="Size" error="Choose a size">
          <Radio value="s" label="Small" />
          <Radio value="l" label="Large" />
        </RadioGroup>
      </>,
    );
    await user().click(screen.getByRole("link", { name: "Choose a size" }));
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Small" }));
  });
});
