import { Checklist, type ChecklistItem } from "@slashsuite/ui-react";

export const launchChecks: readonly ChecklistItem[] = [
  { id: "notice", title: "Privacy notice published", owner: "Sam", state: "done" },
  { id: "backup", title: "Backups restored once", note: "Verified on staging", state: "done" },
  { id: "load", title: "Load test at twice peak", owner: "Priya", state: "open" },
  {
    id: "payments",
    title: "Payment provider in live mode",
    state: "na",
    reason: "No payments in this release",
  },
];

export function GalleryChecklist() {
  return (
    <>
      <Checklist title="Launch readiness" items={launchChecks} />
      <Checklist title="Follow-up checks" items={[]} loading />
    </>
  );
}
