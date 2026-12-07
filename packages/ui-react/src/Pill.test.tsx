// @vitest-environment jsdom
import type { ComponentProps, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server"; // markup read as data, below
import { describe, expect, it, vi } from "vitest";
import { Icon } from "./Icon.js";
import { Pill } from "./Pill.js";
import { follows, render, screen, user, within } from "./render.harness.js";

describe("Pill label", () => {
  it("reads label: value, the colon there for a screen reader", () => {
    render(
      <Pill name="Weight" tone="warn">
        72 kg
      </Pill>,
    );
    const label = screen.getByText("Weight");
    const colon = screen.getByText(":");
    expect(follows(label, colon)).toBeTruthy();
    expect(follows(colon, screen.getByText("72 kg"))).toBeTruthy();
  });

  it("makes the whole label: value pill one link", () => {
    render(
      <Pill name="Sleep" href="/sleep">
        7 h
      </Pill>,
    );
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/sleep");
    expect(within(link).getByText("Sleep")).not.toBeNull();
    expect(within(link).getByText("7 h")).not.toBeNull();
  });
});

const markup = (node: ReactElement) => renderToStaticMarkup(node); // markup read as data

describe("Pill icon", () => {
  it("leaves the name of a link, a button and a removable pill as its text", () => {
    render(
      <>
        <Pill icon="branch" href="/main">
          main
        </Pill>
        <Pill icon="check" name="Build" onClick={() => undefined}>
          Passed
        </Pill>
        <Pill icon="page" onClick={() => undefined} onRemove={() => undefined}>
          invoice.pdf
        </Pill>
      </>,
    );
    expect(screen.getByRole("link", { name: "main" })).not.toBeNull();
    expect(screen.getByRole("button", { name: /^Build\s*:\s*Passed$/ })).not.toBeNull();
    expect(screen.getByRole("button", { name: "invoice.pdf" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Remove invoice.pdf" })).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("draws the small icon, hidden from a screen reader, before the text", () => {
    const icon = markup(<Icon name="branch" size="sm" />);
    expect(icon).toContain('aria-hidden="true"');
    expect(markup(<Pill icon="branch">main</Pill>)).toContain(`${icon}main`);
    const named = markup(
      <Pill icon="branch" name="Branch">
        main
      </Pill>,
    );
    expect(named).toContain(`${icon}Branch`);
  });

  it("is drawn in place of the dot, and leaves the dot when undefined", () => {
    const both = markup(
      <Pill icon="branch" dot>
        main
      </Pill>,
    );
    expect(both).toBe(markup(<Pill icon="branch">main</Pill>));
    const unset = markup(
      <Pill icon={undefined} dot>
        main
      </Pill>,
    );
    expect(unset).toBe(markup(<Pill dot>main</Pill>));
    expect(unset).not.toBe(markup(<Pill>main</Pill>));
  });
});

describe("Pill onRemove", () => {
  it("adds an x button named and titled by removeLabel after the text", () => {
    render(
      <Pill onRemove={() => undefined} removeLabel="Remove invoice.pdf" tone="info">
        invoice.pdf
      </Pill>,
    );
    const remove = screen.getByRole("button", { name: "Remove invoice.pdf" });
    expect(remove.getAttribute("title")).toBe("Remove invoice.pdf");
    expect(remove.getAttribute("type")).toBe("button");
    expect(follows(screen.getByText("invoice.pdf"), remove)).toBeTruthy();
  });

  it("has no x without onRemove", () => {
    render(<Pill>x</Pill>);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("calls onRemove on a click of the x only", async () => {
    const onRemove = vi.fn<() => void>();
    render(
      <Pill onRemove={onRemove} removeLabel="Remove it">
        chip
      </Pill>,
    );
    await user().click(screen.getByText("chip"));
    expect(onRemove).not.toHaveBeenCalled();
    await user().click(screen.getByRole("button", { name: "Remove it" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("sits beside a button pill, never nested in it", async () => {
    const onClick = vi.fn<() => void>();
    render(
      <Pill onClick={onClick} onRemove={() => undefined} removeLabel="Remove">
        open
      </Pill>,
    );
    const open = screen.getByRole("button", { name: "open" });
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(within(open).queryByRole("button")).toBeNull();
    await user().click(open);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("sits beside a link pill, never nested in it", () => {
    render(
      <Pill href="/a.pdf" onRemove={() => undefined} removeLabel="Remove">
        a.pdf
      </Pill>,
    );
    const link = screen.getByRole("link", { name: "a.pdf" });
    expect(link.getAttribute("href")).toBe("/a.pdf");
    expect(within(link).queryByRole("button")).toBeNull();
    expect(follows(link, screen.getByRole("button", { name: "Remove" }))).toBeTruthy();
  });

  it("puts the title on a plain pill's text, with its x beside it and not inside", () => {
    render(
      <Pill onRemove={() => undefined} removeLabel="Remove" title="T" data-testid="pill">
        x
      </Pill>,
    );
    const text = screen.getByTitle("T");
    expect(text.textContent).toBe("x");
    expect(within(text).queryByRole("button")).toBeNull();
    // The passthrough stays on the pill as a whole, once.
    const pill = screen.getByTestId("pill");
    expect(within(pill).getByRole("button", { name: "Remove" })).not.toBeNull();
    expect(text.hasAttribute("data-testid")).toBe(false);
  });

  it("combines with label: the x reads after the value", () => {
    render(
      <Pill name="File" onRemove={() => undefined} removeLabel="Remove file">
        a.pdf
      </Pill>,
    );
    expect(
      follows(screen.getByText("a.pdf"), screen.getByRole("button", { name: "Remove file" })),
    ).toBeTruthy();
  });

  it("names the x Remove and the pill's text when removeLabel is left out", () => {
    render(
      <>
        <Pill onRemove={() => undefined}>invoice.pdf</Pill>
        <Pill onRemove={() => undefined}>{3}</Pill>
        <Pill onRemove={() => undefined}>
          <b>bold</b>
        </Pill>
      </>,
    );
    const remove = screen.getByRole("button", { name: "Remove invoice.pdf" });
    expect(remove.getAttribute("title")).toBe("Remove invoice.pdf");
    expect(screen.getByRole("button", { name: "Remove 3" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Remove" })).not.toBeNull();
  });

  it("takes removeLabel as the x's whole name when given", () => {
    render(
      <Pill onRemove={() => undefined} removeLabel="Retirer la facture">
        invoice.pdf
      </Pill>,
    );
    expect(screen.getByRole("button", { name: "Retirer la facture" })).not.toBeNull();
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
  });

  it("cannot be a plain pill's label-less x", () => {
    // @ts-expect-error removeLabel without onRemove
    const bad: ComponentProps<typeof Pill> = { removeLabel: "Remove", children: "x" };
    expect(bad).toBeDefined();
  });
});
