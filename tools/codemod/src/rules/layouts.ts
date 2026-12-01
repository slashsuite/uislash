import ts from "typescript";
import {
  attributeOf,
  insert,
  isOn,
  literalOf,
  remove,
  rename,
  replace,
  valueOf,
} from "../attributes.js";
import { type Context, meaningfulChildren, report, type Tag, type TagRule } from "../source.js";
import { renameNamespaced } from "./forms.js";

/** `ListLayout isEmpty` goes: `empty` shows when there are no children. */
function listEmpty(tag: Tag, component: string, context: Context): void {
  const isEmpty = attributeOf(tag, "isEmpty");
  if (component !== "ListLayout" || isEmpty === undefined) return;
  remove(context, isEmpty);
  report(context, isEmpty, "isEmpty is gone: check empty shows when the list has no children");
}

/** `AppShell hideChromeInPrint` is `printChrome={false}`; every shell is reported for its density. */
function appShell(tag: Tag, component: string, context: Context): void {
  if (component !== "AppShell") return;
  const hide = attributeOf(tag, "hideChromeInPrint");
  if (hide !== undefined) {
    const when = valueOf(hide)?.getText(context.file);
    replace(
      context,
      hide,
      isOn(hide) ? "printChrome={false}" : `printChrome={!(${when ?? "false"})}`,
    );
  }
  if (attributeOf(tag, "density") === undefined) {
    report(context, tag, 'text is 1rem now: set density="compact" to keep the old size');
  }
}

/** `Tabs` takes its look from `orientation`: `variant` goes, and so does `size` across. */
function tabsVariant(tag: Tag, component: string, context: Context): void {
  if (component !== "Tabs") return;
  const vertical = literalOf(attributeOf(tag, "orientation")) === "vertical";
  const variant = attributeOf(tag, "variant");
  if (variant !== undefined) {
    remove(context, variant);
    if (!vertical && literalOf(variant) !== "underline") {
      report(context, variant, "a Tabs row across is underline now: the pill look is gone");
    }
  }
  const size = attributeOf(tag, "size");
  if (!vertical && size !== undefined) remove(context, size);
}

/** `AppShellHideBelow breakpoint` is `Show from`; it drew its children as a row, which `Show` does not. */
function hideBelow(tag: Tag, component: string, context: Context): void {
  if (component !== "AppShellHideBelow") return;
  renameNamespaced(tag, "Show", context);
  const breakpoint = attributeOf(tag, "breakpoint");
  if (breakpoint === undefined) insert(context, tag, 'from="sm"');
  else rename(context, breakpoint, "from");
  if (ts.isJsxOpeningElement(tag) && meaningfulChildren(tag).length > 1) {
    report(
      context,
      tag,
      'Show draws no row: put a Cluster gap="xs" inside it to keep these together',
    );
  }
}

/** `CardGrid columns="2:1"` and `"1:2"` are gone: a main area beside a narrower one is a `SideColumn`. */
function cardGridRatio(tag: Tag, component: string, context: Context): void {
  if (component !== "CardGrid") return;
  const columns = literalOf(attributeOf(tag, "columns"));
  if (columns === "2:1" || columns === "1:2") {
    report(context, tag, `CardGrid columns="${columns}" is gone: a SideColumn asideWidth="third"`);
  }
}

const FRAME_WIDTHS = new Set(["sm", "md", "lg", "full"]);

/** `RegionFrame` no longer passes `width` and `height` to its `<img>`: `width` is the frame's own. */
function regionFrameSize(tag: Tag, component: string, context: Context): void {
  if (component !== "RegionFrame") return;
  const width = attributeOf(tag, "width");
  const named = literalOf(width);
  if (width && (named === undefined || !FRAME_WIDTHS.has(named))) {
    report(
      context,
      tag,
      "RegionFrame width is the frame's sm, md, lg or full: drop the picture's pixel width",
    );
  } else if (attributeOf(tag, "height")) {
    report(context, tag, "RegionFrame takes no height: drop it, or pick an aspect");
  }
}

export const tagRules: readonly TagRule[] = [
  listEmpty,
  appShell,
  tabsVariant,
  hideBelow,
  cardGridRatio,
  regionFrameSize,
];
