import type { ReactElement, ReactNode } from "react";
import { cx, focusRing, insetFocusRing } from "./cx.js";
import { QUIET_MARKS } from "./quietMarks.js";
import { Stack } from "./Stack.js";
import type { AppShellNavGroup } from "./AppShellRail.js";
import { Switcher, type SwitchLink } from "./switcher.js";
import { Tabs } from "./Tabs.js";
import { Overline } from "./typography.js";

/**
 * One group of links: a title over its links. A group with no title is the list's top. `mark` and
 * `current` are read only when the groups are `collapsible`.
 */
export type NavGroup = {
  title?: string | undefined;
  /** A small logo before the title, quiet (grey and faded) unless the group is current. */
  mark?: ReactNode;
  /** The group holding the current page: open in the server's markup, its mark in colour. */
  current?: boolean | undefined;
  open?: boolean | undefined;
  items: SwitchLink[];
};

// The summary is a row, not a link: the mark, the title, then a chevron that turns while it is open.
// The browser's own marker is hidden (`list-none`, and the WebKit pseudo-element).
const SUMMARY =
  "flex cursor-pointer list-none items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-900 select-none hover:bg-slate-100 [&::-webkit-details-marker]:hidden";

/**
 * One group as a native `<details>`: its summary is the mark and the title, its body the group's
 * links. The current group is `open` in the markup the server sends, so it shows with no script.
 * Only a change of the requested group writes `open`, so a group the user opened stays open across a re-render.
 */
function FoldGroup({ group, label }: { group: NavGroup; label: string }): ReactElement {
  const title = group.title ?? label;
  return (
    <details open={(group.open ?? group.current) || undefined} className="group/fold">
      <summary className={cx(SUMMARY, focusRing, group.current !== true && QUIET_MARKS)}>
        {group.mark !== undefined && (
          <span
            aria-hidden="true"
            className="flex size-5 shrink-0 items-center justify-center [&>img]:size-full [&>svg]:size-full"
          >
            {group.mark}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate">{title}</span>
        <svg
          viewBox="0 0 20 20"
          width={16}
          height={16}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0 text-slate-500 transition-transform group-open/fold:rotate-180"
        >
          <path d="M5 7.5l5 5 5-5" />
        </svg>
      </summary>
      <div className={cx("pt-1", group.mark !== undefined && "pl-7")}>
        <Tabs orientation="vertical" size="sm" label={title} items={group.items} />
      </div>
    </details>
  );
}

/**
 * Grouped links, the one renderer for a rail of them: each group's title over a vertical pill list
 * of its pages (`Tabs orientation="vertical" size="sm"`), the groups `md` apart. `label` names a
 * group's list when it has no title. `collapsible` draws each group as a native `<details>` whose
 * summary is its mark and title, the current group open (`FoldGroup`). Internal: `DocsLayout`'s rail
 * and AppShell's `sidenav`.
 */
export function NavGroups({
  groups,
  label,
  collapsible = false,
}: {
  groups: NavGroup[];
  label: string;
  collapsible?: boolean;
}): ReactElement {
  if (collapsible) {
    return (
      <Stack gap="xs">
        {groups.map((group, index) => (
          <FoldGroup key={group.title ?? `group-${index}`} group={group} label={label} />
        ))}
      </Stack>
    );
  }
  return (
    <Stack gap="md">
      {groups.map((group, index) => (
        <Stack key={group.title ?? `group-${index}`} gap="xs">
          {group.title !== undefined && <Overline>{group.title}</Overline>}
          <Tabs orientation="vertical" size="sm" label={group.title ?? label} items={group.items} />
        </Stack>
      ))}
    </Stack>
  );
}

export function FixedGroups({
  groups,
  shortcut,
  sticky,
  hideLastHeading,
}: {
  groups: AppShellNavGroup[];
  sticky: boolean;
  hideLastHeading: boolean;
  shortcut?: ((index: number) => ReactNode) | undefined;
}) {
  const end = groups.findIndex((group) => group.placement === "end");
  return (
    <div className="flex flex-auto flex-col gap-2 py-1 lg:gap-3 lg:py-2">
      {groups.map(({ label, items, control, mark }, index) => (
        <div key={label} className={cx("group/section shrink-0", index === end && "mt-auto")}>
          {sectionHeading(
            { label, mark },
            shortcut?.(index),
            sticky,
            hideLastHeading && index === groups.length - 1,
          )}
          {control}
          <Switcher
            data-fixed-pages=""
            label={label}
            items={items.map((item) => ({
              ...item,
              label: (
                <>
                  {item.selected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-s-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-violet-600"
                    />
                  )}
                  {item.icon && (
                    <span
                      aria-hidden="true"
                      className={cx(
                        "flex shrink-0",
                        item.selected ? "text-violet-700" : "text-slate-500",
                      )}
                    >
                      {item.icon}
                    </span>
                  )}
                  {item.label}
                </>
              ),
            }))}
            parts={{
              group: "tablist",
              item: "tab",
              vertical: true,
              root: "flex flex-col",
              option: (active) =>
                cx(
                  "relative flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-base wrap-anywhere lg:min-h-7.5 lg:text-sm lg:[@media(min-height:50rem)]:min-h-9",
                  insetFocusRing,
                  active
                    ? "bg-violet-50 font-semibold text-violet-700"
                    : "text-slate-700 hover:bg-slate-100",
                ),
            }}
          />
        </div>
      ))}
    </div>
  );
}

function sectionHeading(
  { label, mark }: Pick<AppShellNavGroup, "label" | "mark">,
  shortcut: ReactNode,
  sticky: boolean,
  hidden: boolean,
) {
  return (
    <div
      data-section-heading=""
      className={cx(
        "top-0 z-1 isolate flex min-h-6 items-center gap-2 bg-white px-2 text-sm font-semibold text-slate-500",
        hidden && "invisible",
        sticky ? "sticky group-focus-within/section:relative" : "relative",
      )}
    >
      <span aria-hidden="true" className="absolute inset-0 -z-1 hidden bg-neutral-50 lg:block" />
      <span className="flex min-h-6 min-w-0 items-center gap-2 wrap-anywhere">
        {mark}
        {label}
      </span>
      {shortcut}
    </div>
  );
}
