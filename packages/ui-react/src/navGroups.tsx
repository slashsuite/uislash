import type { ReactElement } from "react";
import { Stack } from "./Stack.js";
import type { SwitchLink } from "./switcher.js";
import { Tabs } from "./Tabs.js";
import { Overline } from "./typography.js";

/** One group of links: a title over its links. A group with no title is the list's top. */
export type NavGroup = { title?: string | undefined; items: SwitchLink[] };

/**
 * Grouped links, the one renderer for a rail of them: each group's title over a vertical pill list
 * of its pages (`Tabs orientation="vertical" size="sm"`), the groups `md` apart. `label` names a
 * group's list when it has no title. Internal: `DocsLayout`'s rail.
 */
export function NavGroups({ groups, label }: { groups: NavGroup[]; label: string }): ReactElement {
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
