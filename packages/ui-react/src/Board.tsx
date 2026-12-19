import { Children, isValidElement, useId, type ReactNode } from "react";
import { Card } from "./Card.js";
import { EmptySlot, hasNoChildren } from "./emptySlot.js";
import { HeadingLevelProvider, useHeadingLevel } from "./headingLevel.js";
import { useWait } from "./layoutWait.js";
import type { Passthrough } from "./props.js";
import { ScrollStrip } from "./ScrollStrip.js";
import { Bone, BoneLines, LoadingScope, type LoadingProps } from "./skeleton.js";

type BoardProps = {
  /** Names the group, for example "Projects by stage". */
  label: string;
  /** One BoardColumn per stage, in stage order. */
  children?: ReactNode;
} & LoadingProps &
  Passthrough;

/** Read-only columns in a row that scrolls sideways. */
export function Board({ label, children, loading, loadingLabel, ...rest }: BoardProps) {
  const wait = useWait(loading, loadingLabel);
  const none = hasNoChildren(children);
  if (none && !wait.loading) return null;
  return (
    <ScrollStrip label={label} gap="sm" {...rest} {...wait.attrs}>
      <LoadingScope loading={wait.loading}>
        {none ? Array.from({ length: 3 }, (_, i) => <BoardColumn key={i} title="" />) : children}
      </LoadingScope>
      {wait.label}
    </ScrollStrip>
  );
}

type BoardColumnProps = {
  /** Stage name above the cards. */
  title: string;
  /** Total in the stage. Defaults to the number of cards shown. */
  count?: number | undefined;
  /** An EmptyState to show when there are no cards. */
  empty?: ReactNode;
  /** Each child is one list item. */
  children?: ReactNode;
} & LoadingProps &
  Passthrough;

const column =
  "relative flex w-72 min-w-0 grow flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3";

/** A stage on a Board, with its total beside its heading. */
export function BoardColumn({
  title,
  count,
  empty,
  children,
  loading,
  loadingLabel,
  ...rest
}: BoardColumnProps) {
  const wait = useWait(loading, loadingLabel);
  const id = useId();
  const level = useHeadingLevel(undefined);

  const cards = Children.toArray(children);
  const pending = wait.loading && !cards.length;
  const total = count ?? (pending ? undefined : cards.length);
  const placeholder = wait.loading && !title;
  const headingId = placeholder ? undefined : id;
  const Tag = placeholder ? "div" : "section";
  return (
    <LoadingScope loading={wait.loading}>
      <Tag
        {...rest}
        {...wait.attrs}
        {...columnName(headingId, wait.owner, cards.length)}
        className={column}
      >
        {placeholder ? <BoneLines count={1} width="1/2" /> : columnHeading(level, id, title, total)}
        <HeadingLevelProvider level={level}>
          {columnBody(cards, headingId, pending, empty)}
        </HeadingLevelProvider>
        {wait.label}
      </Tag>
    </LoadingScope>
  );
}

// Only a wholly decorative placeholder can disappear from the accessibility tree.
// A column can own its loading label or already contain links before its title arrives.
function columnName(id: string | undefined, owner: boolean, cards: number) {
  if (id) return { "aria-labelledby": id };
  return owner || cards ? {} : { "aria-hidden": true };
}

function columnBody(
  cards: ReturnType<typeof Children.toArray>,
  id: string | undefined,
  pending: boolean,
  empty: ReactNode,
) {
  if (cards.length)
    return (
      // As in CardGrid, allow a flex heading to shrink so an unbroken title wraps.
      <ul
        role="list"
        aria-labelledby={id}
        className="flex flex-col gap-2 [&_:is(h2,h3,h4,h5,h6)]:min-w-0"
      >
        {cards.map((card, index) => (
          <li key={isValidElement(card) ? card.key : index} className="min-w-0">
            {card}
          </li>
        ))}
      </ul>
    );
  if (pending)
    return (
      <div aria-hidden="true" className="flex flex-col gap-2">
        <Card>{null}</Card>
        <Card>{null}</Card>
      </div>
    );
  return hasNoChildren(empty) ? (
    <div aria-hidden="true" className="min-h-24 rounded-lg border border-dashed border-slate-300" />
  ) : (
    <EmptySlot size="sm">{empty}</EmptySlot>
  );
}

function columnHeading(
  level: ReturnType<typeof useHeadingLevel>,
  id: string,
  title: string,
  total: number | undefined,
) {
  const Heading = `h${level}` as const;
  return (
    <Heading
      id={id}
      aria-label={total === undefined ? title : `${title}, ${total}`}
      className="flex items-baseline gap-2 text-base font-semibold text-slate-900"
    >
      <span className="min-w-0 break-words">{title}</span>
      <span className="shrink-0 text-sm font-medium tabular-nums text-slate-500">
        {total ?? <Bone shape="inline-block h-[0.6lh] w-6 rounded" />}
      </span>
    </Heading>
  );
}
