import { Board, BoardColumn, Card, EmptyState } from "@slashsuite/ui-react";

export function GalleryBoard() {
  return (
    <Board label="Work by stage">
      <BoardColumn title="Planned">
        <Card size="sm" titleStyle="name" title="Draft the pricing page" href="#pricing">
          Design
        </Card>
        <Card size="sm" titleStyle="name" title="Pick a hosting plan" href="#hosting">
          Operations
        </Card>
      </BoardColumn>
      <BoardColumn title="Review" empty={<EmptyState title="Nothing to review yet." />} />
      <BoardColumn title="Done" loading />
    </Board>
  );
}
