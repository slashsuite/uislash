import { CardGrid, SignOff } from "@slashsuite/ui-react";
import { fn } from "storybook/test";

export function GallerySignOff() {
  return (
    <CardGrid columns={2}>
      <SignOff
        role="Product owner"
        subject="Release plan"
        version="v3"
        decision={{
          outcome: "sentBack",
          by: "Sam Lee",
          date: "12 March 2026",
          dateTime: "2026-03-12",
          version: "v2",
          reason: "Add the costs.",
        }}
        onApprove={fn()}
        onRefuse={fn()}
        onSendBack={fn()}
      />
      <SignOff
        role="Privacy officer"
        subject="Privacy pack"
        version="v3"
        person="Ana Diaz"
        onApprove={fn()}
        onRefuse={fn()}
        onSendBack={fn()}
      />
    </CardGrid>
  );
}
