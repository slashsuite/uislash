import { Board, BoardColumn, Card, CardGrid, Pill } from "@slashsuite/ui-react";

/** Keep each stage together so its heading gives the total. */
export const DoStages = () => (
  <Board label="Work by stage">
    <BoardColumn title="Planned">
      <Card size="sm" titleStyle="name" title="Draft the pricing page" href="#pricing">
        Design
      </Card>
      <Card size="sm" titleStyle="name" title="Pick a hosting plan" href="#hosting">
        Operations
      </Card>
    </BoardColumn>
    <BoardColumn title="In progress">
      <Card size="sm" titleStyle="name" title="Write the onboarding email" href="#email">
        Writing
      </Card>
    </BoardColumn>
  </Board>
);

/** Readers have to count the stage labels across the grid themselves. */
export const DontStages = () => (
  <CardGrid>
    <Card size="sm" titleStyle="name" title="Draft the pricing page" href="#pricing">
      <Pill>Planned</Pill>
    </Card>
    <Card size="sm" titleStyle="name" title="Write the onboarding email" href="#email">
      <Pill>In progress</Pill>
    </Card>
    <Card size="sm" titleStyle="name" title="Pick a hosting plan" href="#hosting">
      <Pill>Planned</Pill>
    </Card>
  </CardGrid>
);
