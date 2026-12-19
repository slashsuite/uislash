// @vitest-environment jsdom
import { queryAllByAttribute } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { Board, BoardColumn } from "./Board.js";
import { Card } from "./Card.js";
import { EmptyState } from "./EmptyState.js";
import { render, screen, within } from "./render.harness.js";
import { Section } from "./Section.js";

describe("Board", () => {
  it("keeps the stage and card order in a focusable group", () => {
    render(
      <Board label="Projects by stage">
        <BoardColumn title="Idea">
          <Card href="/first" title="First">
            Notes
          </Card>
          Second
        </BoardColumn>
        <BoardColumn title="Planned">Third</BoardColumn>
        <BoardColumn title="Done" />
      </Board>,
    );
    expect(screen.getByRole("group", { name: "Projects by stage" }).tabIndex).toBe(0);
    expect(screen.getAllByRole("region")).toEqual(
      ["Idea, 2", "Planned, 1", "Done, 0"].map((name) => screen.getByRole("region", { name })),
    );
    const items = within(screen.getByRole("list", { name: "Idea, 2" })).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByRole("link", { name: "First" }).getAttribute("href")).toBe(
      "/first",
    );
    expect(items[1]?.textContent).toBe("Second");
  });
  it("keeps repeated cards and the full total while loading", () => {
    render(
      <Board label="Stages" loading>
        <BoardColumn title="Planned" count={40}>
          {["Draft", "Draft"]}
        </BoardColumn>
      </Board>,
    );
    const stage = screen.getByRole("region", { name: "Planned, 40" });
    expect(
      within(stage)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Draft", "Draft"]);
  });
  it("shows the empty message or a decorative box without a list", () => {
    render(
      <Board label="Stages">
        <BoardColumn title="Idea" empty={<EmptyState title="No projects here yet." />} />
        <BoardColumn title="Done" />
      </Board>,
    );
    expect(screen.getByText("No projects here yet.")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
    expect(
      queryAllByAttribute("aria-hidden", screen.getByRole("region", { name: "Done, 0" }), "true"),
    ).toHaveLength(1);
  });
  it("nests headings below the section and the stage", () => {
    render(
      <Board label="Stages">
        <BoardColumn title="Idea">
          <Card title="First">Notes</Card>
        </BoardColumn>
      </Board>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Idea, 1" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "First" })).toBeTruthy();
  });
  it("follows a section heading", () => {
    render(
      <Section title="Work">
        <Board label="Stages">
          <BoardColumn title="Idea">
            <Card title="First">Notes</Card>
          </BoardColumn>
        </Board>
      </Section>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Idea, 1" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 4, name: "First" })).toBeTruthy();
  });
  it("owns one wait, preserves known totals and replaces empty states with two cards", () => {
    render(
      <Board loading label="Stages">
        <BoardColumn title="Idea" empty="Nothing" />
        <BoardColumn title="Done" count={40} />
      </Board>,
    );
    expect(screen.getByRole("group").getAttribute("aria-busy")).toBe("true");
    expect(screen.getAllByText("Loading")).toHaveLength(1);
    expect(screen.queryByText("Nothing")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    expect(
      queryAllByAttribute("data-skeleton", screen.getByRole("heading", { name: "Idea" }), ""),
    ).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Done, 40" })).toBeTruthy();
    for (const region of screen.getAllByRole("region")) {
      expect(region.hasAttribute("aria-busy")).toBe(false);
    }
    // Each empty Card draws three bones. Only the unknown count adds another.
    expect(
      screen
        .getAllByRole("region")
        .map((region) => queryAllByAttribute("data-skeleton", region, "").length),
    ).toEqual([7, 6]);
  });
  it("draws three hidden columns only while waiting for stages", () => {
    const { rerender, container } = render(<Board label="Stages" loading />);
    expect(screen.queryByRole("region")).toBeNull();
    // Three stages with a heading line and two three-line cards each.
    expect(queryAllByAttribute("data-skeleton", screen.getByRole("group"), "")).toHaveLength(21);
    rerender(<Board label="Stages" />);
    expect(container.childNodes).toHaveLength(0);
  });
  it("lets one stage own its wait", () => {
    render(
      <Board label="Stages">
        <BoardColumn title="Review" loading loadingLabel="Getting reviews" />
      </Board>,
    );
    expect(screen.getByRole("group").hasAttribute("aria-busy")).toBe(false);
    expect(screen.getByRole("region").getAttribute("aria-busy")).toBe("true");
    expect(screen.getAllByText("Getting reviews")).toHaveLength(1);
  });
});
