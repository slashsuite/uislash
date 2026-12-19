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

function defaultCount({ done, total, na }: ChecklistCount) {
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

/** Independent checks with a count. Read-only until you supply `onChange`. */
export function Checklist({
  title,
  items,
  countLabel = defaultCount,
  empty,
  onChange,
  doneLabel = "Done",
  openLabel = "Open",
  naLabel = "N/A",
  reasonTitle = (name) => `Why is ${name} not applicable?`,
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
  const [editing, setEditing] = useState<string | null>(null);
  const editingRow = useRef<HTMLLIElement>(null);
  const current = items.find((item) => item.id === editing);
  const count = { done: 0, open: 0, na: 0, total: items.length };
  for (const item of items) count[item.state]++;
  const words = { done: doneLabel, open: openLabel, na: naLabel };

  function menu(item: ChecklistItem, word: string, save: NonNullable<ChecklistProps["onChange"]>) {
    const action = (state: "done" | "open"): MenuAction => ({
      label: words[state],
      onClick: () => {
        // The host reports save failures for choices without a dialog.
        void Promise.resolve(save(item.id, { state })).catch(() => undefined);
      },
    });
    const choices: [MenuAction, ...MenuAction[]] = [
      action(item.state === "done" ? "open" : "done"),
    ];
    if (item.state === "na") choices.push(action("open"));
    choices.push({
      label: item.state === "na" ? "Change reason..." : `${naLabel}...`,
      onClick: () => setEditing(item.id),
    });
    return (
      <Menu
        data-checklist-trigger=""
        trigger="button"
        size="sm"
        label={word}
        aria-label={`${item.title}, ${word}`}
        items={choices}
      />
    );
  }

  function row(item: ChecklistItem) {
    const word = words[item.state];
    return (
      <li key={item.id} ref={editing === item.id ? editingRow : null}>
        <ListRow
          leading={<Mark state={item.state} />}
          secondary={
            (item.owner || item.note != null) && (
              <div className="wrap-anywhere">
                {item.owner}
                {item.owner && item.note != null && " · "}
                {item.note}
              </div>
            )
          }
          trailing={
            onChange ? null : (
              <Pill tone={item.state === "done" ? "positive" : "neutral"}>{word}</Pill>
            )
          }
          actions={onChange && menu(item, word, onChange)}
        >
          <div className="min-w-0 text-base wrap-anywhere">{item.title}</div>
          {item.state === "na" && (
            <div className="text-sm wrap-anywhere text-slate-600">
              {naLabel}
              {item.reason.trim() && `: ${item.reason}`}
            </div>
          )}
        </ListRow>
      </li>
    );
  }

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
          {bones ? <Bone shape="inline-block h-3 w-20 rounded" /> : countLabel(count)}
        </span>
      </div>
      <LoadingScope loading={bones}>
        {bones || items.length ? (
          <Stack as="ul" divided>
            {bones
              ? [0, 1, 2].map((i) => (
                  <li key={i}>
                    <ListRow>{null}</ListRow>
                  </li>
                ))
              : items.map(row)}
          </Stack>
        ) : (
          empty != null && <EmptySlot size="sm">{empty}</EmptySlot>
        )}
      </LoadingScope>
      <BusyLabel owner={owner} loading={waiting} label={loadingLabel} />
      {current && onChange && (
        <FieldDialog
          title={reasonTitle(current.title)}
          label={reasonLabel}
          emptyReason={reasonEmpty}
          submit={reasonSubmit}
          placeholder=""
          hint=""
          busyLabel=""
          onClose={() => {
            // The menu item that opened the dialog is gone when it closes.
            editingRow.current
              ?.querySelector<HTMLButtonElement>("[data-checklist-trigger]")
              ?.focus();
            setEditing(null);
          }}
          onSubmit={async (reason) => onChange(current.id, { state: "na", reason })}
        />
      )}
    </section>
  );
}
