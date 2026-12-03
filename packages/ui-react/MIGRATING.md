# Migrating @slashsuite/ui-react

## 0.18.5 to 0.18.6: AppShell has a sidenav

No app code has to change. `AppShell` takes a new `sidenav`: a list of `AppShellNavGroup`s, one per
tool, each a `label`, an optional `mark` and its pages as `items`, with `current` on the tool the
page belongs to and `selected` on the page. From `lg` the groups are a rail left of the page, the
current tool open; below `lg` they are in the Menu.

- A suite header built as `nav` (the tools) and `subnav` (the current tool's pages) moves to one
  `sidenav`: each tool becomes a group with its pages, and `nav`, `subnav` and `subnavPlacement`
  go, since the types refuse them beside a `sidenav`. `quietMarks` goes too: the rail draws every
  mark but the current tool's quiet. `sidenavLabel` names the rail (`Site` by default).
- Main shares the rail's Container, which pads its sides, and keeps its top and bottom padding with
  `bleed` too, so a `FullBleedLayout padded` in main drops `padded` and loses nothing.

## 0.18.4 to 0.18.5: an AppShell row subnav is one row from 1440px

No app code has to change. `subnavPlacement="row"` now puts the `subnav` in the header's one row
from 1440px (the row step) only. From `md` to 1440px the header lays out as with `below`: the subnav
is a second 48px row, and `--app-header` is two rows there, so anything you place under the header
with it follows. Below `md` nothing changes. The step is CSS, so a page that never hydrates now shows
every header control from `md` with no sideways scrolling.

- An app whose one row needs more than 1440px still scrolls sideways above the step where it does not
  fit, and folds its `nav` into the Menu there only once hydrated, as before.

## 0.17 to 0.18: an inline BottomSheet is flush

`BottomSheet` with `inlineFrom` no longer pads or rules anything from that width up: the header
loses its padding and bottom rule, the body its padding, and the footer its padding and top rule, so
the column you place it in keeps its own spacing. Below that width it is the same sheet as before.

- If you wanted the padding, the column that holds the sheet now gives it.

## 0.16 to 0.17: the AppShell header is opaque

No app code has to change. `AppShell`'s sticky header drew `bg-white/95`, so with no theme the page
showed through it as it scrolled. It now draws `bg-neutral-50`, which is opaque, and is the `header`
role in `palette.json`. Every theme in `@slashsuite/themes` remaps the new class to the colour its header
already had, so a themed app looks the same.

- A theme of your own: rename its `.bg-white\/95` rule to `.bg-neutral-50`, keeping the colour.
- An app that remapped `bg-white/95` itself to make the header solid: drop that rule.

## 0.15 to 0.16: no text is under 14px

No code has to change. 16px stays the baseline, and 14px (`text-sm`) is now the smallest text any
component draws: every 12px (`text-xs`) and smaller size is gone. What reads larger:

- Small print and labels: `Caption` (also under `AppShell density="compact"`), `Overline`, a
  `Table` header, `Tooltip`, `Kbd`, a `StatTile` hint, `ListRow` and table cell secondary lines, a
  `FormRowField` label, `Menu` item descriptions, `MediaTile` and `ProductTile` labels, the
  `CodeBlock` and `CopyLine` code (12.5px before) and every chart's axis and legend text.
- `Pill` `sm` and `md` are 14px, like `lg`.
- `Badge` is a 20px circle with 14px digits (16px with 10px digits before); on a corner it sits
  0.5rem out (0.375rem before). A `Button`'s `count` chip is the same size.
- `Avatar` `sm` and `md` draw their initials at 14px; `xs` (16px) draws one initial instead of two,
  and an `AvatarStack`'s `xs` "+N" chip widens to its count.
- `TextLink size="sm"` is 14px, like `md` (12px before), and `Price size="sm"`'s was price is 14px,
  the same size as the price (12px before).
- Under `AppShell density="compact"`, a `sm` control and a field's hint and error are 14px (12px
  before).

Check any layout that fit these to a fixed width or height, such as a row of pills or a dense table.

## 0.13 to 0.14: StateMachine roles have colours

No code has to change. `StateMachine` now gives each role (a state's `owner`, or a transition's new
`actor`) its own colour, on the state's role tag, the box's top edge and the lines that role moves, and
draws a legend of the roles under the diagram. A `human` state no longer takes the warn tone: its tag and
box are neutral, and the role colour says who acts. To keep a role on one colour across diagrams, pin it
with `roleTones` (`roleTones={{ owner: "cat2" }}`).

## @hackcove is now @slashsuite: the npm scope moves

If the app is still on 0.10, run the codemod (below, "Running the codemod") first: the 0.10 to 0.11
pass matches imports from `@hackcove/ui-react` only, so after the swap it finds nothing and says
nothing. The later steps, `--unpin` and `--to-0.13`, read either name.

Every Slash package moves from the `@hackcove` npm scope to `@slashsuite`, and keeps the part after the scope:
`@hackcove/ui-react` is `@slashsuite/ui-react`, `@hackcove/themes` is `@slashsuite/themes`. There is no alias
package and no re-export. The old names stay on npm at their last version.

1. Swap the dependencies: `bun remove @hackcove/ui-react @hackcove/themes && bun add @slashsuite/ui-react @slashsuite/themes`.
2. Find and replace the import specifier `"@hackcove/ui-react"` with `"@slashsuite/ui-react"`, and the theme path
   `@hackcove/themes/` with `@slashsuite/themes/` (in the CSS `@import`).
3. Change the Tailwind `@source` path to `node_modules/@slashsuite/ui-react/dist`.

## 0.10 to 0.11: one API pass

Each idea has one name, one value set and one default. Every old name below is gone in 0.11, with no
alias. A codemod rewrites the mechanical swaps (marked **codemod** below) and prints a `file:line`
for each one a person has to decide (marked **by hand**); how to run it is at the end of this section.

### Tone, text and passthrough

There is one tone vocabulary, `Tone` (`neutral`, `info`, `positive`, `warn`, `danger`), exported
from the package. `neutral` is every default. `tone` is the one ink prop on `Text`, `Caption` and
`Overline`; their `TextTone` adds `muted` and `accent`.

| Old | New | |
| --- | --- | --- |
| `import type { CalloutTone }` | `import type { Tone }` | codemod |
| `Callout` with no `tone` (was `info`) | `neutral`; write `tone="info"` to keep the blue box | codemod pins `tone="info"` |
| `Text color="muted"` (and `Caption`, `Overline`) | `tone="muted"`, one step darker (`text-slate-500`) | codemod |
| `color="tertiary"` | `tone="muted"` (the same ink) | codemod |
| `color="brand"` | `tone="accent"` | codemod |
| `Text color="secondary"` | nothing: it is the default | codemod |
| `Caption color="secondary"`, `Overline color="secondary"` | no swap: pick `tone` or leave the role's ink | by hand |
| `color="default"` on an inline role | no exact swap: `Text strong` adds the weight in the primary ink | by hand |
| `color` on `Display`, `Lead`, `PageHeading`, `SectionHeading`, `SubsectionHeading` | removed: each heading has its fixed ink | by hand |
| `TypographyColor` | removed | by hand |
| `Text` and `Caption` are a `<span>` | a `<p>`; `as="span"` is the inline form, inside a row, a cell, a button or a sentence | codemod drops `as="p"` and pins `as="span"` where there is no `as` |
| `Icon tone="inherit"` | leave `tone` out | codemod |
| `ProgressBar`, `SplitBar`, `StatTile` `tone="negative"` (and `toneA`, `toneB`) | `danger` | codemod |
| `StackedBar`, `Legend`, `TrendChart` `tone: "violet"` | `accent`, the theme's accent ink | codemod |
| `StackedBar segments` | `items` | codemod |
| `BulletList` with `<li>` or `Text as="li"` children | `BulletItem` children | by hand |
| `Callout`, `StatTile`, `Badge`, `Kbd`, `Code`, `Divider`, `BulletList`, `KeyValueList`, `KeyValue`, `PageFade`, `Morph`, `CopyLine` took their element's every attribute | `id`, `data-*` and `aria-*` only | by hand (any other prop is reported) |
| `PageHeaderProps`, `HeroProps`, `ListRowProps`, `DialogProps`, `DrawerProps`, `BottomSheetProps`, `LightboxProps`, `TabsProps`, `FieldDialogProps`, `ImageProps`, `MediaTileProps`, `ScrollStripProps`, `TypographyProps`, `DateFieldProps`, `DateRangePickerProps` | not exported: `ComponentProps<typeof Dialog>` | by hand |
| `ButtonLook` | not exported | by hand |

New, nothing to change: `Callout icon`; every component takes an `id` on its root; `StackRowFrom`,
`ClusterGrowMinWidth`, `TextAlign` and `TextMinWidth` are exported.

Not flagged by TypeScript: a `Callout` with no `tone` is now neutral (grey, not blue), `tone="muted"`
is one step darker than `color="muted"` was, a chart's `violet` part is now the accent, and a bare
`Text` or `Caption` is now a block `<p>`, which also must not sit inside another `<p>`, a `<span>`,
a `<button>`, an `<a>` or a `<label>`.

### The router link adapter

The app names its router's link once, on `LinkProvider`, and every part that links takes a plain
`href`. `render` is gone from `Button`, `IconButton`, `TextLink`, `Pill`, `Card`, `ListRow`,
`AppShellBrand`, a `Crumb` and a `Tabs` or `SegmentedControl` link item; `renderHome` is gone from
the status pages.

| Old | New | |
| --- | --- | --- |
| a `render` on each link | wrap the app once: TanStack Router `createRouter({ InnerWrap: ({ children }) => <LinkProvider link={(p) => <Link to="." {...p} />}>{children}</LinkProvider> })` (`to="."` satisfies the typed `to`; the `href` wins), or React Router `<LinkProvider link={({ href, ...p }) => <Link to={href} {...p} />}>` | by hand, once |
| `render={(p) => <Link to="/quotes" {...p} />}` | `href="/quotes"` | codemod |
| `to="/stores/$storeId" params={{ storeId: id }}` | ``href={`/stores/${encodeURIComponent(id)}`}`` | by hand |
| `search={{ project, env }}`, `hash="for-shops"` | `href={"/?" + new URLSearchParams({ project, env })}`, `href="/about#for-shops"` | by hand |
| `{ label, render }` crumbs and items | `{ label, href }` | codemod for a literal `to`, else by hand |
| `LinkRenderProps`, `LinkRender` | `LinkAdapterProps`, `LinkAdapter`; the props carry `href`, so an adapter spreads them and sets no `href` of its own | codemod, and reported |
| `viewTransition` on one `Link` | `defaultViewTransition` on `createRouter` | by hand |

New, nothing to change: `MediaTile` and `Avatar` take `href` and `external` beside `onClick`, and
their `onClick` is handed the click event. A `SiteSearch` result is a client-side navigation under
a `LinkProvider`. Only an in-app path (one that starts with a single `/`) reaches the adapter; an
`external` link, a full URL, a `#hash` and a relative path stay a plain `<a>`.

### The status pages' home link

Every status page but `Maintenance` links "Back to home" by itself, to the `home` on
`LinkProvider` (`/` by default). A page takes no home prop.

| Old | New | |
| --- | --- | --- |
| `<NotFound homeHref="/" />`, and the same on each page | `<NotFound />` | codemod |
| `renderHome={(p) => <a href="/" {...p} />}`, `renderHome={(p) => <Link to="/" {...p} />}` | nothing: the default, through the adapter | codemod |
| a home that is not `/` (`homeHref={SITE}`) | `<LinkProvider home={SITE}>` once, around the app or in TanStack's `InnerWrap` | by hand |

TypeScript does not flag these:

- `action` with no `homeHref` had no home link. The page now shows both, the action first, and
  there is no way to hide it.
- A `NotFound`, `ErrorPage`, `Offline` or `Forbidden` that had no `homeHref` gains "Back to home".
- `Maintenance` draws no home link, even where it had a `homeHref`.

### Buttons and pills

| Old | New | |
| --- | --- | --- |
| `Button tone="default"`, `IconButton tone="default"` | leave `tone` out: `neutral` is the default | codemod |
| `IconButton badge={3}` | `IconButton count={3}` | codemod |
| `<IconButton label="Close"><Icon name="close" /></IconButton>` | `<IconButton label="Close" icon="close" />`: `icon` is required and there are no children | codemod for an `<Icon name>` child, else by hand |
| an icon as a `Button`'s first child | `<Button icon="plus">Add a line</Button>` | by hand |
| `busy={saving} busyLabel="Saving"` | `busy={saving && "Saving"}` | codemod |
| `Pill tone="slate"` | leave `tone` out (`neutral`) | codemod |
| `Pill tone="amber"`, `"emerald"`, `"blue"`, `"red"`, `"violet"` | `"warn"`, `"positive"`, `"info"`, `"danger"`, `"accent"` | codemod |
| `Pill tone="sky"` | `tone="info"` (the blue tint) | codemod, and reported |
| `Pill label="Weight"` (the name half) | `Pill name="Weight"` | codemod |
| a tone kept in code, `const tones: PillTone[] = ["amber", "slate"]` | the new values, `["warn", "neutral"]` | codemod for a value or list typed `PillTone`, `BarTone`, `ButtonTone`, `IconButtonTone` or `CellTone`; any other `tone={…}` whose old values are gone is reported |
| any `div` attribute on `ButtonGroup` | only `id`, `data-*` and `aria-*` | by hand |

New, nothing to change: `Button` takes `ref`; `Pill` takes `size`. A `Button`, `IconButton` or
`Pill` with no `size` takes the size of the `Card`, `ListRow` or `Table` it sits in, else `md`.

TypeScript does not flag these:

- `CopyButton`'s default words are `Copy` and `Copied` (were `copy` and `copied`), so an e2e or a
  test that finds it by the name `copy` needs the capital.
- `Pill tone="sky"` drew its own sky tint; `info` is the blue one.

### Layouts and navigation

| Old | New | |
| --- | --- | --- |
| `subtitle` on `PageHeader`, `ListLayout`, `DetailLayout`, `FormLayout`, `ProseLayout`, `CenteredLayout` | `description` | codemod |
| `SidebarLayout rail`, `railLabel` | `aside`, `asideLabel` | codemod |
| `FullBleedLayout panel`, `panelLabel` | `aside`, `asideLabel` | codemod |
| `DetailLayout stickyAside` | `sticky` | codemod |
| `ListLayout isEmpty={rows.length === 0}` | nothing: `empty` shows when there are no children | codemod drops it, and reports it |
| `AppShell hideChromeInPrint` | `printChrome={false}` | codemod |
| `action` on `NotFound`, `ErrorPage`, `Offline`, `Maintenance`, `Forbidden` | `actions` | codemod |
| `FilterGroup legend` | `label` | codemod |
| `Breadcrumbs crumbs` | `items` | codemod |
| `AvatarStack people` | `items` | codemod |
| `active: true` on a `Tabs` or `SegmentedControl` link item | `selected: true` | codemod for an inline `items`, else by hand |
| `Tabs variant="pill" orientation="vertical"` | `Tabs orientation="vertical"` | codemod |
| `Tabs variant="pill"` across (and its `size`) | `Tabs`: across is always underline | codemod drops it, and reports it |
| `Container elementRef` | `ref` | codemod |
| `NavigationProgress active` | `loading`, the one name for a pending state | codemod |
| any other HTML attribute on `Avatar` or `AppShell` (`onError`, a `div` handler) | only `id`, `data-*` and `aria-*` | by hand |
| `avatarColourClass`, `initialsOf` | not exported: `Avatar` draws both from `name` | by hand |

New, nothing to change: `Breadcrumbs label` (default `Breadcrumb`), `Lightbox closeLabel`,
`previousLabel` and `nextLabel`, `MediaTile removeLabel` (default `Remove`) and
`SortableSection emptyLabel` (default `Drop here`). `SortableList`, `SortableSection` and
`SortableItem` pass every `aria-*`.

TypeScript does not flag these:

- A pill row across (`variant="pill"` in an `AppShell` `nav`, a `PageHeader` `tabs` slot or a
  section nav) is now an underline row. Only the vertical rail is pills.
- `active` on a link item in an array held in a variable (`const items = [{ ..., active: true }]`)
  still compiles, since it is not an object literal at the `Tabs`, and is ignored: rename it to
  `selected`, or no tab is marked current.
- A `ListLayout` whose children are an empty array, `null` or `false` now shows `empty` without
  `isEmpty`; one that passed `isEmpty` while it still had children now shows the children.

### EpicHeader and groupByEpic are gone

No consumer used either. There is no replacement component and no codemod swap; the codemod
reports an import of either and changes nothing.

| Removed | Write instead |
| --- | --- |
| `<EpicHeader color={c} label="HC-42 Voice Inbox" />` over a group | The group's title as `<SubsectionHeading as="h3" size="sm">` (or an `Overline` for a small label) over the group. A status beside it is a `Pill tone=… dot`. In a table, the group is a `<TableGroupRow label=… colSpan=… />`. There is no raw-colour dot. |
| `groupByEpic(items, (i) => i.epic)` | App logic, not UI: `Object.groupBy(items, (i) => i.epic ?? "")` or a `Map`, then sort the keys your way (the old order was real refs ascending, `null` last). |

### ToolCallCard is gone

No app used it. `ChatThread`, `ChatMessage` and `ChatComposer` stay.

| Removed | Write instead |
| --- | --- |
| `<ToolCallCard name="search" status="done" summary="…">…</ToolCallCard>` | A `Disclosure bordered` whose `summary` names the tool (a `Code`) and carries a `Pill` for how it went (`tone="positive"` Done, `tone="danger"` Failed, a neutral Running), with the detail as its children. |

### Running text is 1rem

Text is 1rem: an app that wants the old density sets `AppShell density="compact"` once. Nothing
else sets the step, and no component takes a type size of its own.

| | 0.10 | 0.11 | 0.11 under `AppShell density="compact"` |
| --- | --- | --- | --- |
| `Text` | 14px (`text-sm/5`) | 16px (`text-base/6`) | 14px |
| `Caption` | 12px | 14px | 14px (12px before 0.16) |
| `SectionHeading` | 16px | 20px | 16px |
| `SubsectionHeading` `sm`, `md`, `lg` | 14, 16, 18px | 16, 18, 20px | 14, 16, 18px |
| `Input`, `Select`, `Textarea`, `DateField`, `Button` `sm`, `md`, `lg` | 12, 14, 16px | 14, 16, 18px | 14, 14, 16px (12, 14, 16px before 0.16) |

TypeScript does not flag these, since no name changes:

- Every page reads one step larger unless its `AppShell` sets `density="compact"`. The codemod
  reports every `AppShell` with no `density` so a person chooses; it writes nothing.
- A text field is never under 16px on a touch screen, at any size or step, so iOS Safari does not
  zoom the page when it takes the focus.
- `Prose` now sets only its line height: `Text` inside it is 16px, as it is outside.

### Controls

Every labelled control takes the same words: `hint` for the muted line, `error` for the red one
(it marks the control invalid and replaces the hint), `disabled` and `required`, and `checked` or
`defaultChecked` with `onChange(checked)` on the two toggles.

| Old | New | |
| --- | --- | --- |
| `description` on `Checkbox`, `Switch`, `Radio`, `DateField`, `DateRangePicker` | `hint` | codemod |
| `isInvalid errorMessage="…"` on `DateField`, `DateRangePicker` | `error="…"` | codemod |
| `isInvalid` alone | `error` with the reason: the field says why | by hand |
| `errorMessage` alone, rewording the built-in message | nothing: the built-in message stands | by hand, and reported |
| `isDisabled`, `isRequired` on `RadioGroup`, `Radio`, `DateField`, `DateRangePicker` | `disabled`, `required` | codemod |
| `Checkbox onChange={(e) => f(e.target.checked)}` | `onChange={f}`: it gets the new state | codemod for that shape, else by hand |
| `Checkbox align="start"` or `align="center"` | leave it out: the box sits on the label's first line | codemod drops it |
| `ColourSchemeToggle initial` | `defaultValue` | codemod |
| `Input icon={<Icon name="search" />}` | `icon="search"` | codemod for an `<Icon name>`, else by hand |
| `<Select><option value="a">A</option></Select>` | `<Select items={[{ value: "a", label: "A" }]} />` | codemod for literal options, else by hand |
| `Select width="auto"` | nothing: `auto` is the default outside a `Field` and still right inside one | nothing to change; codemod reports a `Select` with no `width` and no `Field` round it in the file |
| `Field hideLabel` | `labelHidden` | codemod |
| `FieldDialog label="…" inputLabel="…"` | `label` alone, which names the input | codemod drops `inputLabel` |
| `FormRow action` | `actions` | codemod |

New, nothing to change: `RadioGroup hint`; `error` on `Checkbox` and `Switch`; `Switch
defaultChecked`; `Disclosure open` and `onOpenChange`; `Input clearLabel` (default `Clear search`);
`monthLabel` and `yearLabel` on a calendar `DateField` and on `DateRangePicker` (default `Month`
and `Year`); `ref` on `Input`, `Select` and `Checkbox`. `Textarea` takes `ref` as a plain prop, as
before. `RadioGroup`, `DateField` and `DateRangePicker` pass every `aria-*` and `data-*`.

TypeScript does not flag these:

- The peers are `react` and `react-dom` `>=19`.
- A `Select` with no `width` outside a `Field` is now as wide as its longest choice, not the full
  row: pass `width="full"` to keep it.
- A `Checkbox` with a one-line label sits on the line's top, where `align="center"` centred it: the
  same place for a label that fits on one line.

### Containers and rows

A container now sets what sits in it: a `Stack`'s gap, a heading's level and, in a `sm` card or
row, the size of the buttons in it. An explicit prop on the child always wins.

| Old | New | |
| --- | --- | --- |
| `Stack`, `Section` with no `gap` | the same at page level; inside a `Card`, `Dialog`, `Drawer`, `BottomSheet`, `Callout` or `ListRow` the gap is `xs` | codemod writes `gap="md"` where there is none, so nothing moves |
| `Cluster` with no `wrap` | now wraps: `wrap={false}` keeps one line | codemod writes `wrap={false}`; keeps a bare `wrap`, which `--unpin` removes |
| `Cluster` with no `gap` | now `sm` (was `xs`) | codemod writes `gap="xs"` |
| `MetaList nowrap` | leave it out: an item never breaks inside itself | codemod drops it |
| `ListRow active` | `highlighted` | codemod |
| `ListRow detail` | `panel` | codemod |
| `ListRow static` | leave it out: a row with no `href` and no `onClick` is static by itself, and a button row needs `onClick` | codemod drops it |
| `Card as="section"`, `Card as="div"` | leave `as` out: a card with a `title` or an `aria-label` is a `section`, any other a `div` | codemod drops it |
| `Card dashed` whose only child is an `EmptyState` | the `EmptyState` alone: it draws its own dashed frame | codemod for a `Card` with no prop but `dashed`, else by hand |
| `Card dashed` or `dashed="filled"` round anything else | an `EmptyState` with a `title` | by hand, and reported |
| `Dialog size` | `width` | codemod |
| `Drawer size` | `width` | codemod |

New, nothing to change: `level` on `Card` and `Section`, and `EmptyState`'s now comes from where
it sits; `EmptyState icon`; `Drawer description`; `SiteSearch resultsLabel` (default `Results`).

TypeScript does not flag these:

- A `Card` title is an `h3` inside a `Section`, and an `EmptyState` title one below the heading
  that holds it, where both were always an `h2`. A test that finds one by `level: 2` needs the new
  level, or a `level` prop to pin it.
- A `Card` with neither a `title` nor an `aria-label` (or `aria-labelledby`) is a `div`, so it is
  no landmark; one with a name stays a `section`.
- A `Button`, `IconButton` or `Pill` with no `size` in a `Card size="sm"` or a `ListRow size="sm"`
  is now `sm`. The codemod reports every `Card size="sm"` and `ListRow size="sm"` so a person
  checks what is inside.
- A `ListRow` with neither `href` nor `onClick` is now a plain row with no hover fill and no button.
- A `Stack` with no `gap` inside a card, dialog, drawer, sheet, callout or row is now `xs` apart.
- A standalone `EmptyState` now draws a dashed frame round itself.

### Tables

A table is named by `label`, says a column of figures once in its head, and is plain inside a
`Card` with no prop.

| Old | New | |
| --- | --- | --- |
| `Table caption` | `label`, now required | codemod renames; reports a `Table` with none |
| `Table variant="plain"` | leave it out: a table inside a `Card` is plain | codemod drops it |
| `TableHeaderCell srLabel` | `label` | codemod |
| `TableHeaderCell align="end"` over a column of `numeric` cells | `TableHeaderCell numeric`: the title and every cell under it are end aligned in tabular figures | codemod, where the first body row's cell in that column is `numeric` |
| `TableCell numeric align="end"` | `numeric` alone: it implies `end` | codemod keeps `align="end"`, which `--unpin` removes |
| `TableCell tone="default"` | leave it out: `neutral` is the default | codemod drops it |
| `TableCell tone="neutral"` (`text-slate-600`) | `neutral`, now `text-slate-700`, the one plain cell ink | nothing to change |

New, nothing to change: `TableRow selected` (the `ListRow` selected fill and `aria-current`) and
`Table size` (the row padding, `sm` by default).

TypeScript does not flag these:

- A `Table` inside a `Card` that was not `plain` now draws plain: no card of its own, no head strip
  and no row hover.
- A `numeric` cell with no `align` is now end aligned. The codemod writes `align="start"` on one,
  so nothing moves until you drop it.
- A `Button`, `IconButton` or `Pill` with no `size` in a `Table` is now `sm`; a field keeps `md`. The codemod reports every `Table` so a person checks what is inside.
- A cell that was `tone="neutral"` is one step darker.

### Forms

A form's error is drawn and announced by the library, and a form inside a `Dialog` is wired by it.

New, nothing to change: `Dialog onSubmit` (one form round the body, the error and the footer, so a
`Button type="submit"` in the footer needs no `form` attribute and the body no form id) and
`Dialog error`; `FormLayout error`, directly above its `actions`.

| Old | New | |
| --- | --- | --- |
| `<FilterGroup label={x}>{chips}</FilterGroup>` | `<Fieldset label={x}><ButtonGroup>{chips}</ButtonGroup></Fieldset>` | codemod |
| `Input align="end"` | `Input numeric`: right-aligned tabular figures and `inputMode="decimal"` unless you pass your own | codemod, and drops an `inputMode="decimal"` beside it |
| `Input align="start"` | leave it out | codemod drops it |
| `Input align` with any other value | `numeric` on a field for a figure, nothing on any other | by hand, and reported |
| `ControlAlign` | no replacement | by hand, and reported |

`Fieldset` is the one labelled group: checkboxes that answer one question, a set of fields, or the
chips of one facet. It takes `hint` and `error` as a `Field` does. A `RadioGroup` is its own group
and goes in no `Fieldset`.

An amount is `<Input prefix="R" numeric />` and a count `<Input numeric inputMode="numeric" />`.
Never `type="number"` for a figure a person types.

TypeScript does not flag these:

- A `Callout tone="danger"` is `role="alert"` and a `Callout tone="warn"` is `role="status"`, so a
  test that asks for the only `alert` on a page can now find two. Find it by its text or scope it to
  a region.
- A `Fieldset` legend has the `Field` label's look, where a `FilterGroup` legend was small
  uppercase, and its chips sit 2px further apart (a `ButtonGroup`'s gap).
- A `numeric` field sets its digits in tabular figures, where `align="end"` did not.

### Layout and composition

| Old | New | |
| --- | --- | --- |
| `Text truncate`, `Caption truncate` | `lines={1}` (`lines` also clamps to 2, 3 or 4 lines) | codemod; a `truncate={expression}` is reported |
| `Overline truncate` | removed: an overline is a short label | by hand (reported) |
| `<AppShellHideBelow breakpoint="lg">` | `<Show from="lg">` | codemod |
| `<AppShellHideBelow>` (no `breakpoint`) | `<Show from="sm">` | codemod |
| `AppShellHideBelow` with more than one child | `Show` draws no row: put a `Cluster gap="xs"` inside it | codemod renames it, and reports it |
| `AppShellBreakpoint` | `Breakpoint` | codemod |
| `CardGrid columns="2:1"` or `"1:2"` | `SideColumn asideWidth="third"`: the main area two thirds, the aside one | by hand (reported) |
| `RegionFrame width={1600} height={920}` (the picture's own size on its `<img>`) | drop both: `width` is now the frame's (`sm`, `md`, `lg`, `full`) and `aspect` its shape | by hand (reported) |

`AppShellHideBelow` drew its children in a `gap-2` row. `Show` draws no box at all (it is
`display: contents` when shown), so in `controls`, which is a `gap-2` row itself, nothing moves; inside a
wider row (a `Cluster gap="md"`) the items take that row's gap, so wrap them in a `Cluster` inside the
`Show` to keep them together. `SideColumn asideWidth="third"` puts the narrow column on the end
side; a `CardGrid columns="1:2"` that had it first reorders its two children.

New, nothing to change: `Show` (with `below`, and `as="span"`), `SideColumn asideWidth="third"`
and `sticky`, `Stack width="compact"` (28rem, one card's width), `Stack align="start"`
(children keep their own width), `Stack divided` (a line between rows, no gap), and the `StackAlign`
and `TextLines` types. Also new: `Section size="sm"` (a small titled group) and `size="lg"` (a
landing page's section), `Cluster as="ul"` and `as="ol"`, `Steps size="lg"`, `SiteFooter`,
`DocsLayout` (with the `DocsNavGroup`, `DocsHeading` and `DocsNeighbour` types), `BulletList
ordered`, and `RegionFrame aspect` and `width`. `AppShell` now clears the safe-area insets, lands
every `id` inside it below the header, and folds a `nav` that does not fit its row into the Menu
from `md`: drop any `env(safe-area-inset-*)` padding and `scroll-margin-top` rule of your own.

### Running the codemod

The codemod lives in this repository at `tools/codemod` and is not published. From a checkout of
it, after `bun install` once, point it at the app's source folder:

```bash
bun <checkout>/tools/codemod/src/run.ts src           # a dry run: lists what it would change
bun <checkout>/tools/codemod/src/run.ts src --write   # rewrites the files
```

It reads every `.ts`, `.tsx`, `.js` and `.jsx` file under the folder (not `node_modules`, `dist` or
a `.d.ts`), and changes only elements and types imported from `@hackcove/ui-react`, an aliased or
namespace import included. It edits the attributes in place and leaves the rest of the file as it
was, so run the app's formatter after it.

Each `file:line` it prints is a **by hand** row above, on a line of the rewritten file. Work through
them, then typecheck: what TypeScript still flags sits on or next to a line the codemod printed. The
lists under "TypeScript does not flag these" are what is left to check by eye.

The pins it writes or keeps (`as="span"`, `gap="md"`, `wrap={false}`, a bare `wrap`, `align="start"`,
`align="end"` on a `numeric` cell) keep the 0.10 look. Run it once: on its own output it changes
nothing and prints nothing new, except a bare `Text` it made from `as="p"`, which a second run reads
as 0.10 and pins `as="span"` again. Once the app is on 0.11, the second step takes the pins out:
see "0.11 to 0.12: drop the pins".

## 0.11 to 0.12: drop the pins

The 0.11 codemod pinned the old look so nothing moved in the bump. Those pins are not the look
0.11 was designed for: drop them, in their own change, once the app is on 0.11. A second codemod
step does it:

```bash
bun <checkout>/tools/codemod/src/run.ts src --unpin           # a dry run
bun <checkout>/tools/codemod/src/run.ts src --unpin --write   # rewrites the files
```

`--unpin` runs only these rules, never the 0.11 pass, which would write every pin back. It reads imports from `@hackcove/ui-react` and `@slashsuite/ui-react` alike. It cannot
tell a pin it wrote from one a person wrote, so it removes a pin only where the new default draws
the same thing, and prints a `file:line` for each one a person decides.

| Pin | What removing it changes | |
| --- | --- | --- |
| `Text as="span"`, `Caption as="span"` | the text is a `<p>`, a block on its own line: the same in a column, but anything inline beside it moves to the next line, and a long `Text` alone in a plain block (a `Card`, a `Callout`, a `div`) now wraps at 72 characters, the measure for reading | codemod removes it when the element sits directly in a `Stack`, `Section` or `Field`, or is the one child of a `Card`, `Dialog`, `Drawer`, `BottomSheet`, `Callout`, `Fieldset`, `div`, `section`, `article`, `main`, `header`, `footer` or `li`; anywhere else (a row, a cell, a button, a sentence, a `map`, next to a sibling in a plain block) it stays and is reported |
| `Stack gap="md"`, `Section gap="md"` | nothing at page level, where `md` is the default; inside a `Card`, `Dialog`, `Drawer`, `BottomSheet`, `Callout`, `ListRow` or `CenteredLayout` (which draws a `Card`) the gap closes to `xs`, the new look | codemod removes it when no such container holds it in the same file; inside one it stays and is reported, and so does a `Section` with a `size` other than `md`, whose size sets its gap. A component rendered inside a `Card` from another file takes `xs` too: the codemod reads one file at a time |
| `Cluster wrap={false}`, `Cluster wrap` | the row wraps onto a second line when it runs out of room | codemod removes `wrap={false}`, a bare `wrap` and `wrap={true}`; `wrap` set to an expression stays and is reported |
| `align="start"` or `align="end"` on a `numeric` `TableCell` or `TableEditCell` | the figures line up at the end of the cell | codemod removes either when `numeric` is bare or `{true}`; `align="start"` with an expression for `numeric` stays and is reported |
| `Field htmlFor` with the control's matching `id` | nothing on screen: a `Field` makes its own id and gives it to the `Input`, `Select`, `Textarea` or `FileDrop` inside it, so the label still names the control. The control's DOM id becomes a generated one, so search the app for the old id (a stylesheet, a test selector, a link from another page) before you merge | codemod removes both when they name only each other in the file (no `aria-describedby`, `href="#…"`, `getElementById` or second use); `htmlFor={id}` with `id={id}` goes too when `id` is a `const id = useId()`, whose line is then reported as unused. An id from a prop or a `useId` that is not React's, a template string, a raw `<input>` or anything else stays and is reported. The 0.11 pass runs this rule as well, so an app still going 0.10 to 0.11 gets it in one run |
| `Callout tone="info"` | a callout with no `tone` is `neutral`, a grey note, not the blue one | by hand: every one is reported, since the new default never draws the same box; remove it unless the note must stay blue |

A `FormRowField`'s `htmlFor` stays: it is still required and goes straight onto the `<label>`, so
the codemod neither removes nor reports it.

## 0.12 to 0.13: one breaking pass

0.13 breaks in these areas, each in its own section below: dates, forms and fields, the AppShell
menu, the docs that left the site, the cards and layouts, the table and list drag, the navigation
and tabs, the overlays, menus and toasts, and the names in "One word for one job". The codemod
(`--to-0.13`, at the end of this section) makes most of the renames. Nothing else in 0.13 is
breaking, so an app that compiles against the 0.12 names and runs its tests after these edits is
ready.

### Date fields follow the locale

`DateField`, `DateRangePicker` and the calendar were always en-GB (DD/MM/YYYY, English month names).
They now follow the browser's locale: an en-US reader sees 11/29/2026, an en-ZA reader 2026/11/29.
What a form posts does not change: `name`, `startName` and `endName` still post `YYYY-MM-DD`, and the
values are still `CalendarDate`s. TypeScript flags nothing.

- To keep the old look everywhere, wrap the app in `I18nProvider locale="en-GB"` from
  `react-aria-components`, or give one field `locale="en-GB"`.
- A `hint` that spells the order ("DD/MM/YYYY") is now wrong for some readers: drop it, or set
  `locale` to the order it names.
- A test that types digits into a field types them in the order the browser's locale puts them.
  jsdom and Playwright default to en-US; set the locale the test means.
- The out-of-range message now writes its bound in the field's own order ("The date must be on or
  after 15/10/2026."), where it used the browser's.

New, nothing to change: `DateTimeField` (a `CalendarDateTime`, posted as `YYYY-MM-DDTHH:mm`),
`toISODateTime`, `fromISODateTime` and the `CalendarDateTime` type.

### Forms: errors keep the hint and are announced once

A field's error now draws under its hint, with an alert icon, where it used to replace the hint. The
error is announced through one `aria-live="polite"` region per page (or per open dialog), not a
`role="alert"` on each field. The control names its drawn error in `aria-describedby`. TypeScript
flags nothing. Check these in your app:

- A test that asks for the `alert` of a field finds nothing. Find the error by its text, or by the
  control's `aria-describedby`.
- A field error is polite, so a screen reader waits for a pause. A message that must interrupt is a
  `Callout tone="danger"`, which is still `role="alert"`.
- A test that expected the hint to disappear on error now sees both the hint and the error.
- `FormGrid` and `FormRow` stack by the width they have (a 36rem container query), so a grid in a
  `Dialog` or a side column stacks.
- A small choice (`Checkbox`, `Radio`, a `Switch` `sm`) grows its hit area to 44px under a coarse
  pointer (a finger). A test that clicks by pixel position on a desktop viewport is unaffected.

### Forms: submit, Escape and the search field

- `FieldDialog` and `ChatComposer` no longer disable submit on an empty field. An empty submit marks
  the field invalid, shows `emptyReason` as its error (`ChatComposer` defaults to "Write a message
  first.") and keeps focus there. A test that expected a disabled submit submits and reads the error.
- After a `Dialog` form's `onSubmit` settles (sync, resolved or rejected), focus moves to the first
  field with `aria-invalid="true"`.
- In an `Input type="search"` with a value, Escape empties the field and fires `onChange`, and the
  focus stays. The key does not bubble past the field, so a `Dialog` around it stays open. A caller's
  `onKeyDown` that calls `preventDefault` stops the clear.

### AppShell's phone menu is a popover

The phone menu is the browser's popover (`popovertarget`), not a `<details>`. The nav and
`menuControls` render once, inside the panel, and fold into the menu together. From `md` the panel
draws no box and its parts sit in the header row. The subnav is its own row from `md` and never
folds; below `md` its phone copy is hidden, so there is one `nav` with that name at every width.

A test or stylesheet that targets the `<details>` menu, or that finds the nav twice (once in the
header, once in the menu), finds it once now.

### The docs left the site

The hack-cove.com site lives in its own repository. This repo keeps the docs tooling as
`@slashsuite/docs` (`tools/docs`), and the site's `apps/hack-cove-site` is gone. No package API
changes. Three things can reach an app:

- An app that imported `apps/hack-cove-site/src/content/ui.ts` imports `packages/ui-react/docs/ui.ts`.
  Only that file's header comment changed.
- A caller of the `ui-review.yml` reusable workflow pinned to an older ref keeps the old site build.
  Move the pin to a ref that has `tools/docs` to build `llms.txt` with `docs:llms`.
- `ui-review-self.yml` is removed. It reviewed the site as consumer code, and no consumer code is
  left in this repo.

### Also visible in 0.13, not breaking

- The colour scheme follows the system live when nothing is stored. `ColourSchemeToggle`'s `onChange`
  gets a second argument, `followsSystem`, and choosing the system's scheme forgets the stored choice.
  Add `<meta name="color-scheme" content="light dark">` (the README's "Light and dark").
- `StackedBar` and its `Legend` swatch take a `quiet` tone that draws no fill, for the remainder
  that matters least.

### A tab's `controls` is gone: give it its `panel`

A button tab took `controls`, the id of a `tabpanel` the caller drew and wired by hand. A tab now
takes its `panel`, and `Tabs` renders it: `role="tabpanel"`, labelled by the tab, its id in the
tab's `aria-controls`, hidden while another tab is current (find in page still reaches it and
switches to its tab). TypeScript flags every `controls`. Move the view into the tab's `panel` and
delete the hand-drawn `tabpanel`:

```tsx
// before
<Tabs items={[{ value: "a", label: "A", controls: "panel" }]} value={v} onChange={setV} label="Views" />
<div id="panel" role="tabpanel">{v === "a" && <ViewA />}</div>

// after
<Tabs items={[{ value: "a", label: "A", panel: <ViewA /> }]} value={v} onChange={setV} label="Views" />
```

Every tab's panel is now mounted, the hidden ones too, so find in page can reach them. A view that
fetches or subscribes as it mounts now does so on page load, for every tab. To mount only the
current view, give the others `null`: `panel: v === "a" ? <ViewA /> : null`. Its tab is still wired
to its panel, but find in page no longer reaches that view's text.

### ListRow's `revealOnHover` is gone

A static row's `actions` are always shown. An action that appears only on hover is one a touch or
keyboard user cannot find. TypeScript flags every `revealOnHover`: delete it. Where the row now
looks busy, keep one action in view and put the rest in a `Menu` in `actions`.

### CopyLine takes a required `label`

`CopyLine`'s button was named "Copy" on every line, so two lines on a page could not be told apart.
`label` says what the line is, and the button is named "Copy " and it; it still reads "Copy".
TypeScript flags every `CopyLine` without one: `<CopyLine text="bun add x" label="install command" />`.
A test that finds the button by the name "Copy" finds it by "Copy install command".

### Dialog has its own close button

Every `Dialog` now has a close button in its top corner, named "Close" (`closeLabel` renames it).
A footer whose only button was a Close or Done that just closes the dialog is now a second way out:
drop it. Keep a footer whose button does something (Save, Delete).

### CopyButton shows a failed copy

A refused or missing clipboard now shows "Failed" for two seconds and announces it, where it showed
nothing; `failedLabel` renames it. The button is at least 24px square, so a row of small text may
grow by a few pixels. It renders no `<style>` element any more, so it works under a strict CSP.
A test that finds the `data-copied` attribute finds the copied label's visibility instead.

### ToastRegion reads toasts as text, and waits for a modal

A toast that leaves on its own now stays eight seconds, not five. Its status reads the title and
body as one line of text, and a toast with `actions` adds "Actions available" (`actionsLabel`), so
the buttons are no longer inside the `role="status"`: a test that finds a toast's title or button
within the status finds it in the region instead. While a `Dialog`, `Drawer` or `Lightbox` is open,
new toasts wait and show once it closes. Dismissing a toast moves the focus to the next toast's
close button, or back to where it was.

### One word for one job

Several parts named the same job differently. Each now takes the word the rest of the library uses,
with no alias. TypeScript flags every old name, and `--to-0.13` (below) makes most swaps.

| Old | New |
| --- | --- |
| `ListRow divided` | gone: put the rows in a `Stack divided`, which draws the line between them |
| `SubsectionHeading truncate`, `TableCell truncate` | `lines={1}`, as on `Text` |
| a `Menu` item's `onSelect` | `onClick` |
| a `Menu` item's `disabled` | `disabledReason`: the words under the label that say why it cannot be chosen yet |
| `ToastRegion toasts` | `items` |
| a toast's `body` | `description` |
| `DocsLayout navLabel` | `asideLabel`, as on `SidebarLayout` |

`ListRow divided` drew the line from the row, so a row on its own or the last in a list could not
know whether to draw one. The `Stack` that holds the rows draws it:

```tsx
// before
<Card flush>
  {rows.map((row) => <ListRow key={row.id} divided>{row.name}</ListRow>)}
</Card>
// after
<Card flush>
  <Stack divided>
    {rows.map((row) => <ListRow key={row.id}>{row.name}</ListRow>)}
  </Stack>
</Card>
```

A dimmed `Menu` item says why: `disabledReason` is a muted line under its label and the item's
description for a screen reader. An item with no reason to give is left out of `items`.

### Cluster wraps its list items

`Cluster as="ul"` and `as="ol"` now put each child in its own `<li>`, as `CardGrid as="ul"` does.
TypeScript flags nothing. An app that wrote the `<li>`s gets an `<li>` in an `<li>`: drop its own.
The codemod unwraps the plain ones and reports the rest.

```tsx
// before
<Cluster as="ul" aria-label="Tags">
  <li><Pill>Vintage</Pill></li>
</Cluster>
// after
<Cluster as="ul" aria-label="Tags">
  <Pill>Vintage</Pill>
</Cluster>
```

### A danger toast interrupts

A `danger` toast is read through a `role="alert"`, so a screen reader reads it at once; the rest
stay polite. A test that finds a danger toast's words in the `status` finds them in the `alert`.

### SiteFooter links its brand to the app's home

`SiteFooter`'s brand links to the nearest `LinkProvider`'s `home` when `brandHref` is left out,
where it always linked to `/`. An app with no `home` set sees no change. `links` and `notes` take
readonly arrays.

### Text and the headings take no element props

`Text`, `Caption`, `Overline`, `Lead`, `Display`, `PageHeading`, `SectionHeading` and
`SubsectionHeading` took every attribute of the element `as` picked. They now take `id`, `data-*` and
`aria-*`, and `Text` and `Caption` also take `title` (the full text on hover of a run that `lines` cuts).
TypeScript flags every other prop: `role`, `htmlFor`, `onClick` and the rest. Put the element that
needs it around the text:

```tsx
// before
<Text id="panel" role="tabpanel">Shots for this build.</Text>
// after
<div id="panel" role="tabpanel">
  <Text>Shots for this build.</Text>
</div>
```

An `Overline as="label" htmlFor` is a `Field`'s label: use the `Field`.

### Containers and rows take `id`, `data-*` and `aria-*`

These took every attribute of their element and now take `id`, `data-*` and `aria-*`, plus the few
props listed. TypeScript flags the rest; move a handler or attribute to an element you own around or
inside the part.

| Part | Still takes |
| --- | --- |
| `Container`, `CodeBlock`, `OutlineRegion` | nothing more |
| `Card` with `href` | `download`, `rel`, `onClick` (`external` is the one way to open a new tab, so `target` is gone) |
| `ListRow` with neither `href` nor `onClick` | `onPointerEnter`, `onPointerLeave`, `onFocus`, `onBlur`, which set `highlighted` |
| `Stack as="form"` | `onSubmit`, `action`, `method`, `noValidate`, `name`, `autoComplete` |
| `Stack as="ul"`, `Stack as="ol"` | `empty` |

### RegionFrame's `loading` is the skeleton's

`RegionFrame` took the `<img>`'s attributes, so `loading` was the browser's `"lazy"` or `"eager"`.
`loading` is now the skeleton's boolean, as on `Image`: with no `src` yet it draws a bone of its
shape. `src` may be `undefined`. Of the `<img>`'s own props it keeps `alt` and `onLoad`, plus `id`,
`data-*` and `aria-*`. TypeScript flags `loading="lazy"`: delete it. A screenshot in a frame is
drawn when it is shown, so it has nothing to defer. TypeScript also flags every other `<img>` prop,
such as `decoding`, `srcSet` and `title`: delete it.

### Markdown's headings follow the page outline

`Markdown` always drew `## ` as an `h2` and `### ` as an `h3`. `## ` is now one level below the
heading that holds the Markdown, and `### ` one below that, stopping at `h6`. On the page they are
still `h2` and `h3`. In a `Section` they are `h3` and `h4`, and in a titled `Card` in a `Section`
`h4` and `h5`. They look the same as before. TypeScript flags nothing. A test that finds such a
heading by `level` passes the new level.

### Every built-in word has a prop

The English words a part draws on its own now each have a `*Label` prop, for an app in another
language: `FieldDialog` `cancelLabel`; `DateField` (with `calendar`) `clearLabel`; `DateRangePicker`
`startLabel`, `endLabel`, `toLabel` and `clearLabel`; `ColourSchemeToggle` `darkLabel` and
`lightLabel`; `SiteSearch` `buttonLabel`, `placeholder`, `hintLabel`, `noResultsLabel` and
`countLabel` (a function of the count, for plurals, as `Pagination`'s `pageLabel`); `NotFound`,
`ErrorPage`, `Offline` and `Forbidden` `homeLabel`; `ErrorPage` and `Offline` `retryLabel`;
`ErrorPage` `detailLabel`; `SortableSection` `endLabel`; `SortableItem` `reorderLabel`. Each
defaults to the word it drew before, so nothing changes. `Pill`'s `removeLabel` is optional now: left
out, the remove button is named "Remove" and the pill's text.

New, nothing to change: `Menu` takes `open` and `onOpenChange` to hold the menu open from the app's
state, and `DocsLayout` takes `loading` and `loadingLabel`. `Drawer` takes `onSubmit` and `error` as `Dialog` does. `ProseLayout`'s
`width` is typed from `StackWidth` (`narrow`, `wide`, `full`, as before). These types are now
exported: `HeadingLevel`, `SelectItem`, `EmptySize`, `CellAlign` (a table cell's `align`),
`CategoryTone`, `KeyValueAlign`, `SwitchButton` and `SwitchLink`.

### SortableList drags by its handle

A pointer now drags a `SortableItem` by its grip handle only; a drag that starts anywhere else on
the row starts nothing, so text in a row can be selected and a scroll on a phone is not taken for a
drag. The keyboard is unchanged. TypeScript flags nothing. A test that drags a row by its body
drags it by the button named "Reorder " and its title. A moved row now slides to its new place,
and does not under `prefers-reduced-motion`.

### SideColumn folds only with `fold`

`SideColumn`'s `asideLabel` now only names the `<aside>` landmark. Folding the aside behind a
disclosure below `lg` is its own choice, `fold`, which needs `asideLabel` to name the disclosure.
TypeScript flags nothing: an aside that folded now shows below `lg`. Add `fold` to keep it folded.

```tsx
// before
<SideColumn aside={agent} asideLabel="Ask the reply agent">{thread}</SideColumn>
// after
<SideColumn aside={agent} asideLabel="Ask the reply agent" fold>{thread}</SideColumn>
```

### Steps md reads at the body size

`Steps size="md"` sets each step's title and detail at the body size (1rem on a 1.5rem line), as
running text is, in place of the small size. Nothing changes in the code; each step is taller, so
a page with a `Steps` moves down. `size="lg"` is unchanged.

### Image's `framed` is `mat="white"`

`Image` took `framed` for a white mat under a QR code. It now takes `mat`: `"white"` is that mat,
and the new `"page"` sets a screenshot on a mat in the page's own tone. TypeScript flags `framed`:
write `mat="white"` for `framed`, and delete `framed={false}`. An own theme that remaps the palette
adds the page mat, as `.your-scope .bg-zinc-50 { background-color: <your page tone>; }`.

Every `Image` now loads lazily, and every `Video` too where the browser supports it, so one far
down the page is fetched only when it comes near. Give the one picture at the top of the page
`priority`, so it loads first. `Video` now holds a fixed shape, 16:9 unless `aspect` says another,
and a clip of another shape is letterboxed in it.
`ImageAspect` has a new `16:10` and `ImageWidth` a new `xl` (448px): a `Record` keyed by either needs
the new key.

### Card's `as` is gone: a titled Card is an article

A panel Card (no `href` or `onPress`) with a `title` or an `aria-label` is now an `<article>`, in
place of a `<section>`, and any other Card a `<div>`. `as` is gone: TypeScript flags it. Delete `as="article"` from a titled Card.
An untitled Card that was an `article` gets a `title` (with `titleStyle="name"` for a thing with a
name) or an `aria-label`. A test that finds a Card by `getByRole("region")` finds it by
`getByRole("article")`.

### A link card is named by its title

A Card with `href` was one link named by all of its text: the title, the body and the `badge`. Its
link is now named by the title alone, and an untitled link card by the card's text. Nothing changes
in the code. A test that finds the link by its whole text, as `getByRole("link", { name: "Home Your
home page" })`, finds it by the title, `{ name: "Home" }`.

### Card takes `hue`, `dashed`, `onPress`, `more` and `width`

These are new; nothing breaks, but Card's props are now a union of a panel, a link card (`href`)
and a button card (`onPress`), so a value typed `ComponentProps<typeof Card>` that passes `href` and `onPress` together, or
`more` on a panel, is flagged. `dashed` was removed in 0.11 in favour of `EmptyState`, and comes back
with another meaning: a card for something not real yet, such as a plan beside a measured result. An
empty state is still an `EmptyState`. An own theme that remaps the palette adds the six peer hues
`hue` paints: `bg-orange-100`, `bg-violet-100`, `bg-sky-100`, `bg-emerald-100`, `bg-amber-100` and
`bg-blue-100`, with their `-300` borders.

### A cut one-line run shows its text in a tooltip

`Code lines={1}`, `TableCell lines={1}` and a cut `Breadcrumbs` parent showed their whole text in a
native `title`. Where the browser has anchor positioning they now show it in the library's tooltip,
on hover, keyboard focus and a tap, and a plain run is a focus stop while it is cut; elsewhere they
keep the `title`. Nothing changes in the code. A browser test that read the `title` of a cut run
hovers it and reads the tooltip.

### Running the codemod for 0.13

A third codemod step makes the renames 0.13 ships. It runs alone, on 0.12 code, never with
`--unpin`, and reads imports from `@hackcove/ui-react` and `@slashsuite/ui-react` alike:

```bash
bun <checkout>/tools/codemod/src/run.ts src --to-0.13           # a dry run
bun <checkout>/tools/codemod/src/run.ts src --to-0.13 --write   # rewrites the files
```

| Old | New | |
| --- | --- | --- |
| `ListRow divided` | gone: put the rows in a `Stack divided` | codemod removes it and reports the row, so a person adds the `Stack` |
| `SubsectionHeading truncate`, `TableCell truncate` | `lines={1}` | codemod for a bare `truncate` or `{true}`, and removes `{false}`; one set to an expression is reported |
| `Menu items`: an action's `onSelect` | `onClick` | codemod in an inline array of object literals, and in a literal the same file types `MenuAction` (or an array of it) from the package; a `Menu` whose `items` the file does not write out in full is reported |
| `ToastRegion toasts` | `items` | codemod |
| a toast's `body` | `description` | codemod in an inline `items` array and in a literal the same file types `Toast` (or an array of it) from the package; a `ToastRegion` whose toasts the file does not write out in full is reported once |
| `DocsLayout navLabel` | `asideLabel` | codemod |
| a `Menu` item's `disabled` | `disabledReason` | by hand: every one is reported, since only a person can write the reason |
| `Cluster as="ul"` or `as="ol"` with an `<li>` round each child | the children alone: the Cluster wraps each one in an `<li>` | codemod unwraps an `<li>` with no attribute but `key` round one element, and moves its `key` onto that element; any other `<li>` (another attribute, the element has its own `key`, more than one child, one inside a `map`) is reported |

## 0.9 → 0.10: Avatar `2xl` is 64px, the old 96px is `3xl`

`Avatar` gained a 64px size. The sizes keep their order (`xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl`),
so the new one is `2xl` and the 96px one moved up to `3xl`. There is no alias, and **TypeScript does
not flag it**: `size="2xl"` still compiles and now draws 64px, not 96px.

1. Find every `size="2xl"` on an `Avatar` or an `AvatarStack` and write `size="3xl"`.
2. Where a 64px avatar was wanted all along (a local one drawn with `size-16`), use `size="2xl"`.

New, nothing to change: `Avatar` takes `onClick` (the whole avatar becomes one button, named by `name`);
`MediaTile` takes `aspect="natural"` and `onRemove`; `Image` takes `aspect="natural"` and `framed`
(a white mat that stays white in every theme). A theme of your own needs one rule for the mat, as
the `@slashsuite/themes` files have:
`.your-scope .bg-white\/100 { background-color: #ffffff; }`.

`AppShell` renders its own `<main>`, so a page inside it must not render another; a page's root is a `<div>` or a fragment.

`ColourSchemeToggle` is named by its content now, so it is right before hydration with no script: a
test that reads its `aria-label` attribute reads the name instead (`getByRole("button", { name })`,
`toHaveAccessibleName`). The name is the same; `title` appears only after hydration.

## 0.7 → 0.8: `@hackcove/ui` is now `@hackcove/ui-react`

Nothing else changed: 0.8.0 is the 0.7.1 components under a new name, so the React package pairs
with the React Native one that comes later (`@hackcove/ui-react-native`). There is no alias package
and no re-export, so the old name stays at 0.7.1.

1. Swap the dependency: `bun remove @hackcove/ui && bun add @hackcove/ui-react`.
2. Find and replace the import specifier `"@hackcove/ui"` with `"@hackcove/ui-react"` (and any
   `@hackcove/ui/…` path with `@hackcove/ui-react/…`).
3. Change the Tailwind `@source` path to `node_modules/@hackcove/ui-react/dist`.

## 0.6 → 0.6.1: ListRow active on a panel, notices in a column, OutlineRegion

Nothing breaks; a consumer changes only what it had built for itself.

- `ListRow active` now fills the row one step deeper than hover (`bg-slate-100`), so it shows on a
  `bg-slate-50` surface such as a `FullBleedLayout` panel. A local row drawn only to get a visible
  focus is now `<ListRow size="sm" divided active={focused}>`.
- `Callout banner` is for the top of a `Card flush` only. A notice in a page's column (a
  `FullBleedLayout`, padded or not) is a plain `Callout`, first in the column's `Stack`:
  `<FullBleedLayout padded …><Stack gap="sm"><Callout tone="danger" role="alert">…</Callout>…</Stack></FullBleedLayout>`.
- New: `RegionFrame` and `OutlineRegion` mark areas of a picture. Draw the picture as
  `<RegionFrame src={…} alt={…}>` (any `<img>` prop, such as `onLoad` or `loading`, passes on) and put
  `<OutlineRegion rect={{ x, y, width, height }} within={{ width, height }} label="…" hatched />` inside
  it, in the picture's own pixels. It replaces a hand-drawn box with an arbitrary colour.

## 0.5 → 0.6: one Text role, paired parts folded

`Body` is now `Text`, and `Text strong` takes over from `BodyStrong`. `Subtitle`, `Empty` and
`ModalHeading` were near-copies of other parts and are gone with no alias: each is one of the
remaining parts with a prop. TypeScript names every use; the swaps are mechanical.

| Removed or renamed | Write instead |
| --- | --- |
| `<Body>…</Body>` | `<Text>…</Text>` (same props: `as`, `color`, `tone`, `numeric`, `mono`, `truncate`, `preserveNewlines`) |
| `<BodyStrong>…</BodyStrong>` | `<Text strong>…</Text>` |
| `<Subtitle>…</Subtitle>` | `<Text as="p">…</Text>` |
| `<Empty>…</Empty>` | `<Text as="p" color="muted">…</Text>` |
| `<ModalHeading>…</ModalHeading>` | `<SectionHeading>…</SectionHeading>` |

A block of `Text` stops at a readable line length (`max-w-[72ch]`), as `Body` did. `Subtitle` and
`BodyStrong` had no such measure, so a long line in a wide column now wraps at about 72 characters.
`PageHeader` and `Dialog` draw their own subtitle and description, and keep the full width.

The small labels of `Card`, `FilterGroup` and `StatTile` now render as an `Overline`. The `Card`
title looks the same; a `FilterGroup` legend is semibold (it was medium) and a `StatTile` label's
letter spacing is `tracking-wide` (it was `tracking-wider`).

### Paired parts folded into one (HC-169)

Each pair below was one look drawn by two exports. The survivor takes a prop, the other is gone with
no alias, and the class-string helpers are no longer exported: a router link is drawn through
`render`, never by copying a class. A swap keeps the look unless its row says otherwise.

| Removed or renamed | Write instead |
| --- | --- |
| `<ButtonLink href="/new">New</ButtonLink>` | `<Button href="/new">New</Button>` (same `variant`, `size`, `tone`, `external`) |
| `<ButtonLink render={(p) => <Link to="/new" {...p} />}>New</ButtonLink>` | `<Button render={(p) => <Link to="/new" {...p} />}>New</Button>` |
| `<DatePicker label="Due" value={d} onChange={setD} />` | `<DateField calendar label="Due" value={d} onChange={setD} />` (`defaultOpen` opens the calendar on mount) |
| `type DatePickerProps` | `type DateFieldProps` |
| `<InlineLinks>{links}</InlineLinks>` | `<MetaList nowrap>{links}</MetaList>` |
| `<InlineLinks separator="•">{links}</InlineLinks>` | `<MetaList nowrap separator="•">{links}</MetaList>` (`"none"` as before) |
| `type InlineLinksSeparator` | `type MetaListSeparator` |
| `<NavTabs label="Main" items={nav} />` | `<Tabs variant="pill" label="Main" items={nav} />` (each item `{ label, href \| render, active? }`, as before) |
| `<NavTabs orientation="vertical" label="Docs" items={nav} />` | `<Tabs variant="pill" orientation="vertical" label="Docs" items={nav} />` |
| `type NavTab` | none: let the `items` array infer, or type it as `Tab[]` only for buttons |
| `navTabClass(active)` on a router link | a link item with `render={(p) => <Link to="/x" {...p} />}` |
| `<PageTitle title="Builds" subtitle="…" />` | `<PageHeader title="Builds" subtitle="…" />` (adds `PageHeader`'s bottom margin, none as a `Stack` child) |
| `<ToggleChip pressed={on} onClick={flip}>Open</ToggleChip>` | `<Button variant="outline" size="sm" pressed={on} onClick={flip}>Open</Button>` (the chip keeps its colours, neutral off and filled on; only the corner radius changes, to a `Button`'s; `dot` has no swap, name the category in the label) |
| `buttonClass(variant, opts)` on a router link | `<Button variant={variant} render={(p) => <Link to="/x" {...p} />}>…</Button>` |
| `crumbLinkClass` on a router link | a crumb `{ label, href }` or `{ label, render }` |
| `<Link className={rowLinkClass}>` in a row's first cell | `<TextLink stretch render={(p) => <Link to="/x" {...p} />}>…</TextLink>` |
| `<Link className={linkClass}>` | `<TextLink render={(p) => <Link to="/x" {...p} />}>…</TextLink>` |
| `<Link className={cx(linkClass, linkStretchClass)}>` | `<TextLink stretch render={(p) => <Link to="/x" {...p} />}>…</TextLink>` |
| `<html className={cx(schemeClass(s), appShellRootClass)}>` | `<html className={appShellRootClassFor(s)}>` (or `appShellRootClassFor("light")` for no scheme) |

`SegmentedControl` stays. `startPageTransition` stays exported: `PageFade` pages call it.

## 0.4 → 0.5: one size scale

Every `size` is now `sm`, `md` or `lg`, and `md` is the default (README, "Sizes"). TypeScript finds
each renamed value for you; the changed defaults it cannot, so read the second table and pin the old
value where the old look was the point.

### Renamed values

| Component | Old | New |
| --- | --- | --- |
| `TextLink` | `size="xs"` | `size="sm"` |
| `TextLink` | `size="sm"` | `size="md"` |
| `SubsectionHeading` | `size="base"` | `size="md"` |
| `Stack`, `Section`, `ProseLayout` gap | `gap="section"` | `gap="xl"` |

### Changed defaults

| Component | Old default | New default | To keep the old look |
| --- | --- | --- | --- |
| `SubsectionHeading` | `sm` | `md` (`text-base/6 font-semibold`) | `size="sm"` |
| `Section` gap | `sm` (`gap-4`) | `md` (`gap-6`) | `gap="sm"` |
| `Cluster` gap | `sm` (`gap-4`) | `xs` (`gap-2`) | `gap="sm"` |
| `ProgressBar` | `sm` | `md` | `size="sm"` |
| `SplitBar`, `StackedBar` | `lg` | `md` | `size="lg"` |
| `Avatar` `md` | 28px | 32px (`size-8`) | none; `sm` is 24px |
| `IconButton`, `ColourSchemeToggle` | 36px | 38px, the `md` control height | `size="sm"` (26px) for a row |
| `NavTabs`, `Tabs variant="pill"` | 32px | 38px, the `md` control height | `size="sm"` |

### New sizes

- `lg` on `Button`, `ButtonLink`, `Input` (also `type="search"`), `Select`, `Textarea`, `Checkbox`,
  `Card`, `ListRow`, `FileDrop` and `TextLink`; `lg` on `Dialog` is 640px wide.
- A `size` prop on `RadioGroup`, `DatePicker`, `DateField`, `IconButton`, `ColourSchemeToggle`,
  `SegmentedControl`, `NavTabs` and `Tabs variant="pill"`.
- `ToggleChip` takes `size` and defaults to `sm`, its look before; `md` and `lg` match a `Button`.
- `Size` is exported; `ControlSize` is now an alias of it.
