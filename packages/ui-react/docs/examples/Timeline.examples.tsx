import { FieldChange, Pill, Timeline, TimelineItem, EmptyState } from "@slashsuite/ui-react";

/** A `title` (a Pill or a short label), the `time` already formatted for the reader, and a note under them. */
export const DoEvents = () => (
  <Timeline label="Status history">
    <TimelineItem
      tone="positive"
      title={<Pill tone="positive">accepted</Pill>}
      time="12 Oct 2026, 09:14"
    >
      Client confirmed by phone.
    </TimelineItem>
    <TimelineItem title={<Pill tone="warn">sent</Pill>} time="10 Oct 2026, 16:02" />
  </Timeline>
);

/** `time` is drawn as given: a raw ISO string reads as machine output. Format it before it gets here. */
export const DontEvents = () => (
  <Timeline label="Status history">
    <TimelineItem title="accepted" time="2026-10-12T09:14:00.000Z">
      Client confirmed by phone.
    </TimelineItem>
    <TimelineItem title="sent" time="2026-10-10T16:02:00.000Z" />
  </Timeline>
);

/** With no items, `empty` is drawn in place of the list. */
export const DoNoEvents = () => (
  <Timeline label="Status history" empty={<EmptyState title="No history yet." />} />
);

/** A Timeline with no items and no `empty` draws nothing, so the reader cannot tell an empty history from a missing one. Give it an `empty`. */
export const DontNoEvents = () => <Timeline label="Status history" />;

/** Name who acted in the title, then describe the event and show the field that changed. */
export const DoFieldChange = () => (
  <Timeline label="Activity">
    <TimelineItem title="Intake agent for Alex Morgan" time="12 Oct 2026, 09:14">
      Moved the review date.
      <FieldChange field="Review date" from="14 October 2026" to="21 October 2026" />
    </TimelineItem>
  </Timeline>
);

/** Colour alone leaves the reader guessing which date is current. */
export const DontFieldChange = () => (
  <Timeline label="Activity">
    <TimelineItem title="Intake agent for Alex Morgan" time="12 Oct 2026, 09:14">
      Moved the review date. <Pill tone="danger">14 October 2026</Pill>{" "}
      <Pill tone="positive">21 October 2026</Pill>
    </TimelineItem>
  </Timeline>
);
