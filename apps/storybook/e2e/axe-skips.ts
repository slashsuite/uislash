/**
 * Axe violations the axe spec (`axe.spec.ts`) lets pass, each until its ticket fixes it.
 *
 * An entry matches one rule in one story, or in every story with `story: "*"`. The spec filters
 * violations after axe runs; it never turns a rule off. An entry whose rule no longer fails in its
 * story, or whose story is not in the index, fails the run, so the list only shrinks.
 *
 * `fonts: true` marks an entry whose rule fails or passes with the fonts the machine has: a target a
 * pixel short of 24px with Inter, and clear of it with CI's fallback font. The spec does not hold such
 * an entry to the stale check.
 */
type AxeSkip = { story: string; rule: string; reason: string; fonts?: true };

export const axeSkips: AxeSkip[] = [
  {
    story: "actions-iconbutton--dont-label",
    rule: "button-name",
    reason: "UI-779: a Don't story that leaves out the name on purpose",
  },
  {
    story: "data-table--row-tones",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "forms-segmentedcontrol--with-counts",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "forms-switch--busy",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "forms-switch--disabled",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "forms-switch--do-disabled-reason",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "forms-switch--dont-disabled-reason",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "navigation-pagination--first-page",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "navigation-pagination--last-page",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "navigation-tabs--do-count",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "navigation-tabs--in-page-header",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "navigation-tabs--with-counts",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "overview-gallery-sections--choices",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "overview-gallery-sections--navigation",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "overview-gallery-sections--tables",
    rule: "color-contrast",
    reason: "UI-776: text under 4.5:1 in the reference theme",
  },
  {
    story: "overview-palette--roles",
    rule: "color-contrast",
    reason: "UI-776: the palette page shows every raw text colour as a swatch, on purpose",
  },
  {
    story: "forms-checkbox--dont-label",
    rule: "label",
    reason: "UI-779: a Don't story that leaves out the name on purpose",
  },
  {
    story: "actions-iconbutton--badged",
    rule: "label-content-name-mismatch",
    reason: "UI-777: the accessible name does not hold the visible text",
  },
  {
    story: "actions-menu--disabled-item",
    rule: "label-content-name-mismatch",
    reason: "UI-777: the accessible name does not hold the visible text",
  },
  {
    story: "content-avatar--interactive",
    rule: "label-content-name-mismatch",
    reason: "UI-777: the accessible name does not hold the visible text",
  },
  {
    story: "data-statemachine--human-state-with-item",
    rule: "label-content-name-mismatch",
    reason: "UI-777: the accessible name does not hold the visible text",
  },
  {
    story: "overview-gallery-sections--pills-and-bars",
    rule: "label-content-name-mismatch",
    reason: "UI-777: the accessible name does not hold the visible text",
  },
  {
    story: "content-producttile--dont-grid",
    rule: "link-name",
    reason: "UI-779: a Don't story that leaves out the name on purpose",
  },
  {
    story: "layout-appshell--dont-brand",
    rule: "link-name",
    reason: "UI-779: a Don't story that leaves out the name on purpose",
  },
  {
    story: "feedback-dialog--full",
    rule: "scrollable-region-focusable",
    reason: "UI-778: a scrolling region with no keyboard stop",
  },
  {
    story: "page-layouts-articlelayout--do-post",
    rule: "scrollable-region-focusable",
    reason: "UI-778: a scrolling region with no keyboard stop",
  },
  {
    story: "content-pill--removable",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
  },
  {
    story: "data-listrow--list-row-with-controls",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
  },
  {
    story: "forms-datefield--sizes",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
    fonts: true,
  },
  {
    story: "forms-daterangepicker--sizes",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
    fonts: true,
  },
  {
    story: "forms-datetimefield--calendar",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
    fonts: true,
  },
  {
    story: "forms-datetimefield--do-moment",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
    fonts: true,
  },
  {
    story: "forms-datetimefield--empty",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
  },
  {
    story: "forms-datetimefield--external-error",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
    fonts: true,
  },
  {
    story: "forms-datetimefield--in-dialog",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
    fonts: true,
  },
  {
    story: "forms-datetimefield--locale",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
    fonts: true,
  },
  {
    story: "forms-datetimefield--sizes",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
  },
  {
    story: "overview-gallery-sections--fields",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
    fonts: true,
  },
  {
    story: "overview-gallery-sections--navigation",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
  },
  {
    story: "overview-gallery-sections--pills-and-bars",
    rule: "target-size",
    reason: "UI-775: a control under the 24px target size",
  },
];
