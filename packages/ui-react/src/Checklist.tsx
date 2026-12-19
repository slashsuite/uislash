import { useId, useRef, useState, type ReactElement, type ReactNode } from "react";
import { EmptySlot } from "./emptySlot.js";
import { FieldDialog } from "./FieldDialog.js";
import { useHeadingLevel } from "./headingLevel.js";
import { Icon } from "./Icon.js";
import { ListRow } from "./ListRow.js";
import { Menu, type MenuAction } from "./Menu.js";
import { Pill } from "./Pill.js";
import type { Passthrough } from "./props.js";
import { Bone, busy, BusyLabel, type LoadingProps, LoadingScope, useLoading } from "./skeleton.js";
import { Stack } from "./Stack.js";

/** The requested state, with a reason whenever the check does not apply. */
export type ChecklistChange = { state: "done" | "open" } | { state: "na"; reason: string };
/** One independent check. Give it a stable, unique id. */
export type ChecklistItem = {
  id: string;
  title: string;
  owner?: string;
  note?: ReactNode;
} & ChecklistChange;
/** The total includes checks that do not apply. */
export type ChecklistCount = { done: number; open: number; na: number; total: number };

type ChecklistProps = Passthrough &
  LoadingProps & {
    /** The heading above the checks. */
    title: string;
    /** Checks in display order. */
    items: readonly ChecklistItem[];
    /** Replaces the whole count, including any N/A suffix. */
    countLabel?: (count: ChecklistCount) => string;
    /** Shown below the heading when there are no checks to show. */
    empty?: ReactNode;
    /** Enables editing. Save the change and pass the updated items back. */
    onChange?: (id: string, change: ChecklistChange) => void | Promise<unknown>;
    /** The word for a completed check. */
    doneLabel?: string;
    /** The word for an outstanding check. */
    openLabel?: string;
    /** The word for a check that does not apply. */
    naLabel?: string;
    /** Names the reason dialog for this check. */
    reasonTitle?: (itemTitle: string) => string;
    /** Labels the reason field. */
    reasonLabel?: string;
    /** Field error for a blank reason. */
    reasonEmpty?: string;
    /** Submit button in the reason dialog. */
    reasonSubmit?: string;
  };

function formatCount({ done, total, na }: ChecklistCount) {
  return `${done}/${total} done` + (na ? `, ${na} N/A` : "");
}

function Mark({ state }: { state: ChecklistItem["state"] }) {
  return (
    <span
      aria-hidden="true"
      className={
        state === "done"
          ? "flex size-6 items-center justify-center rounded-full bg-violet-600 text-violet-50"
          : "flex size-6 items-center justify-center rounded-full border border-slate-300 text-slate-500"
      }
    >
      {state === "done" && <Icon name="check" size="sm" />}
      {state === "na" && <Icon name="minus" size="sm" />}
    </span>
  );
}

function countItems(items: readonly ChecklistItem[]): ChecklistCount {
  const count = { done: 0, open: 0, na: 0, total: items.length };
  for (const item of items) count[item.state]++;
  return count;
}

type Words = Record<ChecklistChange["state"], string>;
type ReasonProps = {
  reasonTitle: ChecklistProps["reasonTitle"];
  reasonLabel: string;
  reasonEmpty: string;
  reasonSubmit: string;
};

function ReasonDialog({
  item,
  save,
  close,
  reasonTitle,
  reasonLabel,
  reasonEmpty,
  reasonSubmit,
}: ReasonProps & {
  item: ChecklistItem;
  save: NonNullable<ChecklistProps["onChange"]>;
  close: () => void;
}) {
  return (
    <FieldDialog
      title={reasonTitle ? reasonTitle(item.title) : `Why is ${item.title} not applicable?`}
      label={reasonLabel}
      emptyReason={reasonEmpty}
      submit={reasonSubmit}
      placeholder=""
      hint=""
      busyLabel=""
      onClose={close}
      onSubmit={async (reason) => save(item.id, { state: "na", reason })}
    />
  );
}

function details({ owner, note }: ChecklistItem) {
  if (!owner && note == null) return null;
  return (
    <div className="wrap-anywhere">
      {owner}
      {owner && note != null && " · "}
      {note}
    </div>
  );
}

function menu(
  item: ChecklistItem,
  words: Words,
  save: NonNullable<ChecklistProps["onChange"]>,
  edit: () => void,
) {
  const word = words[item.state];
  const action = (state: "done" | "open"): MenuAction => ({
    label: words[state],
    onClick: () => {
      // The host reports save failures for choices without a dialog.
      void Promise.resolve()
        .then(() => save(item.id, { state }))
        .catch(() => undefined);
    },
  });
  const choices: [MenuAction, ...MenuAction[]] = [action(item.state === "done" ? "open" : "done")];
  if (item.state === "na") choices.push(action("open"));
  choices.push({
    label: item.state === "na" ? "Change reason..." : `${words.na}...`,
    onClick: edit,
  });
  return (
    <Menu
      trigger="button"
      size="sm"
      label={word}
      aria-label={`${item.title}, ${word}`}
      items={choices}
    />
  );
}

function Check({
  item,
  words,
  onChange,
  reason,
}: {
  item: ChecklistItem;
  words: Words;
  onChange: ChecklistProps["onChange"];
  reason: ReasonProps;
}) {
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLSpanElement>(null);
  const word = words[item.state];
  return (
    <li>
      <ListRow
        leading={<Mark state={item.state} />}
        secondary={details(item)}
        trailing={
          onChange ? null : (
            <Pill tone={item.state === "done" ? "positive" : "neutral"}>{word}</Pill>
          )
        }
        actions={
          onChange && (
            <span ref={trigger}>{menu(item, words, onChange, () => setEditing(true))}</span>
          )
        }
      >
        <div className="min-w-0 text-base wrap-anywhere">{item.title}</div>
        {item.state === "na" && (
          <div className="text-sm wrap-anywhere text-slate-600">
            {words.na}
            {item.reason.trim() && `: ${item.reason}`}
          </div>
        )}
      </ListRow>
      {editing && onChange && (
        <ReasonDialog
          {...reason}
          item={item}
          save={onChange}
          close={() => {
            // The menu item that opened the dialog is gone when it closes.
            trigger.current?.querySelector("button")?.focus();
            setEditing(false);
          }}
        />
      )}
    </li>
  );
}

function list(bones: boolean, empty: ReactNode, rows: ReactElement[]) {
  if (!bones && !rows.length)
    return empty == null ? null : <EmptySlot size="sm">{empty}</EmptySlot>;
  return (
    <Stack as="ul" divided>
      {bones
        ? [0, 1, 2].map((i) => (
            <li key={i}>
              <ListRow>{null}</ListRow>
            </li>
          ))
        : rows}
    </Stack>
  );
}

/** Independent checks with a count. Read-only until you supply `onChange`. */
export function Checklist({
  title,
  items,
  countLabel = formatCount,
  empty,
  onChange,
  doneLabel = "Done",
  openLabel = "Open",
  naLabel = "N/A",
  reasonTitle,
  reasonLabel = "Reason",
  reasonEmpty = "Say why this item does not apply.",
  reasonSubmit = "Mark N/A",
  loading,
  loadingLabel,
  ...rest
}: ChecklistProps): ReactElement {
  const titleId = useId();
  const countId = useId();
  const Heading = `h${useHeadingLevel(undefined)}` as const;
  const { loading: waiting, owner } = useLoading(loading);
  const bones = waiting && !items.length;
  const words = { done: doneLabel, open: openLabel, na: naLabel };

  const reason = { reasonTitle, reasonLabel, reasonEmpty, reasonSubmit };
  return (
    <section {...rest} {...busy(owner, waiting)} aria-labelledby={`${titleId} ${countId}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Heading id={titleId} className="font-semibold wrap-anywhere text-slate-900">
          {title}
        </Heading>
        <span
          id={countId}
          className="text-sm font-medium wrap-anywhere text-slate-500 tabular-nums"
        >
          {bones ? <Bone shape="inline-block h-3 w-20 rounded" /> : countLabel(countItems(items))}
        </span>
      </div>
      <LoadingScope loading={bones}>
        {list(
          bones,
          empty,
          items.map((item) => (
            <Check key={item.id} item={item} words={words} reason={reason} onChange={onChange} />
          )),
        )}
      </LoadingScope>
      <BusyLabel owner={owner} loading={waiting} label={loadingLabel} />
    </section>
  );
}
