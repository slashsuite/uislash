import { DoGoal } from "../../../packages/ui-react/docs/examples/ProgressBar.examples.js";
import {
  FlowDiagram,
  StateMachine,
  Legend,
  ProgressBar,
  SplitBar,
  StackedBar,
  StatTile,
  TrendChart,
  type BarTone,
  type StackedSegment,
  type VizTone,
} from "@slashsuite/ui-react";

const CATS: VizTone[] = ["cat1", "cat2", "cat3", "cat4", "cat5", "cat6", "cat7", "cat8"];

const tones: BarTone[] = ["accent", "positive", "warn", "danger"];

const buildMix: StackedSegment[] = [
  { label: "Changed", value: 24, tone: "warn" },
  { label: "New", value: 9, tone: "info" },
  { label: "Removed", value: 4, tone: "danger" },
  { label: "Unmeasured", value: 31, tone: "neutral" },
  { label: "Same", value: 132, tone: "muted" },
];

const snapshot: StackedSegment[] = [
  { label: "Changed", value: 24, tone: "warn" },
  { label: "New", value: 9, tone: "info" },
  { label: "Removed", value: 4, tone: "danger" },
  { label: "Same", value: 163, tone: "muted" },
];

const weeks = Array.from({ length: 12 }, (_, i) => `W${i + 1}`);

const categories = [
  "Vintage",
  "Books",
  "Furniture",
  "Clothing",
  "Records",
  "Toys",
  "Art",
  "Kitchen",
];

/** The StatTile, ProgressBar, SplitBar, StackedBar, Legend, TrendChart, FlowDiagram and StateMachine rows of the Gallery. */
export function GalleryBars() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Debt-free" value="Mar 2029" />
        <StatTile label="Left over" value="R 4 250" hint="after all bills" tone="positive" accent />
        <StatTile label="Total interest" value="R 12 400" tone="danger" accent />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Pending" value="R 3 200" hint="2 not cleared" tone="warn" accent />
        <StatTile
          label="Closed this week"
          value="16"
          hint="up from 13"
          trend={[4, 7, 3, 9, 12, 8, 6, 11, 14, 9, 13, 16]}
        />
      </div>
      <div className="flex flex-col gap-2">
        {tones.map((tone, i) => (
          <ProgressBar key={tone} value={25 * (i + 1)} tone={tone} label={`${tone} progress`} />
        ))}
        <ProgressBar value={45} size="lg" label="Thicker progress" />
        <DoGoal />
      </div>
      <div className="flex flex-col gap-2">
        <SplitBar a={35} b={65} label="Pot split" />
        <SplitBar a={50} b={50} toneA="accent" toneB="warn" size="sm" label="Accent and warn" />
      </div>
      <div className="flex flex-col gap-2">
        <StackedBar items={snapshot} label="Screenshots by status" legend />
        <StackedBar items={snapshot} size="sm" label="Thin screenshots by status" />
        <Legend items={snapshot.map(({ label, tone }) => ({ label, tone }))} />
        <StackedBar items={buildMix} label="Build by status" legend />
        <StackedBar
          items={categories.map((label, i) => ({
            label,
            value: 8 - i,
            tone: CATS[i] ?? "cat1",
          }))}
          label="Shops by category"
          legend
        />
        <Legend
          items={[
            { label: "Current", tone: "accent" },
            { label: "Snapshot", tone: "accent", swatch: "dashed" },
            { label: "Unmeasured", tone: "neutral", swatch: "dashed" },
          ]}
        />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <TrendChart
          label="Tickets opened and closed per week"
          buckets={weeks}
          series={[
            { label: "Opened", tone: "warn", values: [6, 5, 8, 7, 9, 10, 7, 9, 8, 11, 10, 9] },
            { label: "Closed", tone: "info", values: [4, 7, 3, 9, 12, 8, 6, 11, 14, 9, 13, 16] },
          ]}
        />
        <TrendChart
          label="Open tickets at the end of each week"
          kind="line"
          buckets={weeks}
          series={[
            {
              label: "Open",
              tone: "accent",
              values: [32, 30, 35, 33, 30, 32, 33, 31, 25, 27, 24, 17],
            },
          ]}
        />
      </div>
      <GalleryFlow />
      <GalleryStateMachine />
    </div>
  );
}

/** The FlowDiagram row of the Gallery: a small flow with a branch, a loop and the current box. */
function GalleryFlow() {
  return (
    <FlowDiagram
      label="How a build lands"
      active="launched"
      nodes={[
        { id: "pending", label: "Queued" },
        { id: "launching", label: "Launching" },
        { id: "launched", label: "Building" },
        { id: "gate", label: "Ready for gate", tone: "warn" },
        { id: "merged", label: "Merged", tone: "positive" },
        { id: "failed", label: "Failed", tone: "danger" },
      ]}
      edges={[
        { from: "pending", to: "launching", label: "claim" },
        { from: "launching", to: "launched", label: "stamp" },
        { from: "launching", to: "pending", label: "retry" },
        { from: "launched", to: "gate", label: "hand off" },
        { from: "gate", to: "launched", label: "send back" },
        { from: "gate", to: "merged", label: "land" },
        { from: "merged", to: "launched", label: "reopen" },
        { from: "launched", to: "failed", label: "fail" },
      ]}
    />
  );
}

/** The StateMachine row of the Gallery: every kind of state, two owners and an actor in their colours, items, and one unplaced. */
function GalleryStateMachine() {
  return (
    <StateMachine
      label="Article flow"
      active="review"
      states={[
        { id: "draft", label: "Draft", kind: "initial", owner: "writer" },
        { id: "review", label: "In review", kind: "human", owner: "editor" },
        { id: "published", label: "Published", kind: "terminal" },
        { id: "rejected", label: "Rejected", kind: "failed" },
      ]}
      transitions={[
        { from: "draft", to: "review", event: "submit" },
        { from: "review", to: "draft", event: "send back" },
        { from: "review", to: "published", event: "approve", actor: "lead" },
        { from: "review", to: "rejected", event: "reject" },
      ]}
      items={[
        { id: "A-12", label: "Spring launch post", state: "review" },
        { id: "A-14", label: "Pricing page refresh", state: "review" },
        { id: "A-15", label: "Customer story", state: "draft" },
        { id: "A-3", label: "Year in review", state: "published" },
        { id: "A-9", label: "Archived interview", state: "archived" },
      ]}
    />
  );
}
