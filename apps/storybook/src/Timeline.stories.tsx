import { expect, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FieldChange, Pill, Timeline, TimelineItem, EmptyState } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/Timeline.examples.js";

const meta: Meta = { title: "Content/Timeline" };
export default meta;
type S = StoryObj;

export const StatusHistory: S = {
  render: () => (
    <div className="max-w-md">
      <Timeline label="Status history">
        <TimelineItem title={<Pill tone="positive">accepted</Pill>} time="12 Oct 2026, 09:14">
          Client confirmed by phone.
        </TimelineItem>
        <TimelineItem title={<Pill tone="warn">sent</Pill>} time="10 Oct 2026, 16:02" />
        <TimelineItem title={<Pill tone="neutral">draft</Pill>} time="10 Oct 2026, 15:40">
          Created from the intake form.
        </TimelineItem>
      </Timeline>
    </div>
  ),
};

/** `tone` colours the marker dot with the Callout's set; the default `neutral` is a plain ring. */
export const Tones: S = {
  render: () => (
    <div className="max-w-md">
      <Timeline label="Renovation">
        <TimelineItem tone="positive" title="Paid" time="12 Oct 2026" />
        <TimelineItem tone="info" title="Booked" time="10 Oct 2026" />
        <TimelineItem tone="warn" title="Delayed" time="8 Oct 2026">
          Waiting on the tiles.
        </TimelineItem>
        <TimelineItem tone="danger" title="Rejected" time="5 Oct 2026" />
        <TimelineItem title="Planned" time="1 Oct 2026" />
      </Timeline>
    </div>
  ),
};

export const Empty: S = {
  render: () => (
    <div className="max-w-md">
      <Timeline label="Status history" empty={<EmptyState title="No history yet." />} />
    </div>
  ),
};

export const DoEvents: S = {
  render: examples.DoEvents,
};

export const DontEvents: S = {
  render: examples.DontEvents,
};

export const DoNoEvents: S = {
  render: examples.DoNoEvents,
};

export const DontNoEvents: S = {
  render: examples.DontNoEvents,
};

/** While `loading`, a timeline with no items is three items of bones, never its empty state. */
export const Loading: StoryObj<{ loading: boolean }> = {
  args: { loading: true },
  render: ({ loading }) => (
    <Timeline
      label="Status history"
      loading={loading}
      empty={<EmptyState title="No history yet" />}
    >
      {loading ? null : <TimelineItem title="Quote sent" time="Today" tone="info" />}
    </Timeline>
  ),
};

export const Activity: S = {
  render: () => (
    <Timeline label="Activity">
      <TimelineItem title="Alex Morgan" time="13 Oct 2026, 10:32">
        Reassigned the review and moved the deadline.
        <FieldChange field="Reviewer" from="Alex Morgan" to="Sam Lee" />
        <FieldChange field="Review date" from="14 October 2026" to="21 October 2026" />
      </TimelineItem>
      <TimelineItem title="Intake agent for Alex Morgan" time="12 Oct 2026, 09:14">
        Scheduled the review.
        <FieldChange field="Review date" to="14 October 2026" />
      </TimelineItem>
      <TimelineItem title="Alex Morgan" time="11 Oct 2026, 15:40">
        Created the request.
      </TimelineItem>
    </Timeline>
  ),
  play: async ({ canvasElement }) => {
    const activity = within(within(canvasElement).getByRole("list", { name: "Activity" }));
    await expect(activity.getAllByRole("listitem")).toHaveLength(3);
    await expect(activity.getAllByRole("deletion").map((value) => value.textContent)).toEqual([
      "Was Alex Morgan",
      "Was 14 October 2026",
      "Was None",
    ]);
    await expect(activity.getAllByRole("insertion").map((value) => value.textContent)).toEqual([
      "Now Sam Lee",
      "Now 21 October 2026",
      "Now 14 October 2026",
    ]);
  },
};

export const FieldChangeLongValues: S = {
  render: () => (
    <div className="max-w-xs">
      <FieldChange
        field="Instructions"
        from="Send a copy of the review to each team lead once the final figures have been approved."
        to={"Check the totals.\nSend the report."}
      />
      <FieldChange
        field="Reference"
        from="https://docs.example.com/reviews/annualreviewinstructionsfortheentireoperationsdepartment"
        fromLabel="Previously"
        toLabel="Currently"
        noneLabel="No link"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const lines = within(canvasElement).getAllByRole("paragraph");
    await expect(lines).toHaveLength(2);
    await expect(lines.filter((line) => line.scrollWidth > line.clientWidth)).toHaveLength(0);
  },
};

export const DoFieldChange: S = { render: examples.DoFieldChange };
export const DontFieldChange: S = { render: examples.DontFieldChange };
