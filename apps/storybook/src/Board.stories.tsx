import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Board, BoardColumn, Card, EmptyState, Pill } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/Board.examples.js";

const meta: Meta = { title: "Data/Board", parameters: { layout: "fullscreen" } };
export default meta;
type S = StoryObj;

function task(title: string, team: string) {
  return (
    <Card
      key={title}
      size="sm"
      titleStyle="name"
      href={`#${encodeURIComponent(title)}`}
      title={title}
    >
      <Pill>{team}</Pill>
    </Card>
  );
}

export const Default: S = {
  render: () => (
    <Board label="Work by stage">
      <BoardColumn title="Idea">
        {task("Draft the pricing page", "Design")}
        {task("Pick a hosting plan", "Operations")}
      </BoardColumn>
      <BoardColumn title="Planned">{task("Write the onboarding email", "Writing")}</BoardColumn>
      <BoardColumn title="In progress">
        {task("Test the checkout", "Engineering")}
        {task("Update the help centre", "Writing")}
      </BoardColumn>
      <BoardColumn title="Review" empty={<EmptyState title="Nothing to review yet." />} />
      <BoardColumn title="Done">{task("Choose a domain", "Operations")}</BoardColumn>
    </Board>
  ),
  play: async ({ canvasElement }) => {
    const board = within(within(canvasElement).getByRole("group", { name: "Work by stage" }));
    const regions = board.getAllByRole("region");
    await expect(regions).toHaveLength(5);
    await Promise.all(
      ["Idea, 2", "Planned, 1", "In progress, 2", "Review, 0", "Done, 1"].map((name, i) =>
        expect(regions[i]).toHaveAccessibleName(name),
      ),
    );
    await expect(
      within(board.getByRole("list", { name: "Idea, 2" })).getAllByRole("listitem"),
    ).toHaveLength(2);
    await expect(
      within(board.getByRole("list", { name: "Planned, 1" })).getAllByRole("listitem"),
    ).toHaveLength(1);
  },
};
export const EmptyColumns: S = {
  render: () => (
    <Board label="Work by stage">
      <BoardColumn title="Review" empty={<EmptyState title="Nothing to review yet." />} />
      <BoardColumn title="Done" />
    </Board>
  ),
};
export const ManyCards: S = {
  render: () => (
    <Board label="Work by stage">
      <BoardColumn title="Planned" count={40}>
        {[
          "Pricing",
          "Account settings",
          "Checkout",
          "Search",
          "Contact form",
          "Help centre",
          "Order history",
          "Home page",
          "Sign in",
          "Notifications",
          "Product details",
        ].map((page) => task(`Review copy for ${page}`, "Writing"))}
        <Card size="sm" titleStyle="name" title="View all 40" href="#all">
          {null}
        </Card>
      </BoardColumn>
    </Board>
  ),
};
export const LongTitles: S = {
  render: () => (
    <Board label="Work by stage">
      <BoardColumn title="Waiting for feedback from the people who joined the early access programme">
        {task(
          "Check that the welcome email explains how to invite the rest of the team to a new project",
          "Writing",
        )}
      </BoardColumn>
      <BoardColumn title="Review">
        {task(
          "https://docs.example.com/guides/settingupanewworkspaceandinvitingyourteammates",
          "Engineering",
        )}
      </BoardColumn>
      <BoardColumn title="Done" />
    </Board>
  ),
  play: async ({ canvasElement }) => {
    const board = within(within(canvasElement).getByRole("group", { name: "Work by stage" }));
    await Promise.all(
      board
        .getAllByRole("listitem")
        .map((item) => expect(item.scrollWidth).toBeLessThanOrEqual(item.clientWidth)),
    );
    const widths = board.getAllByRole("region").map((region) => region.clientWidth);
    await expect(new Set(widths).size).toBe(1);
  },
};
export const Loading: S = {
  render: () => (
    <Board label="Work by stage" loading>
      <BoardColumn title="Idea" />
      <BoardColumn title="Planned" count={40} />
      <BoardColumn title="Done" />
    </Board>
  ),
};
export const DoStages: S = { render: examples.DoStages };
export const DontStages: S = { render: examples.DontStages };
