# Spike: iGrow's component library and UISlash

Read only. iGrow's library was read at commit `6022a0a9` of `igrow-ui-component-library`; UISlash at `63b8909` (origin/main). In this doc, **iGrow** paths are relative to the iGrow repo root and **UISlash** paths to this repo. "Not found" means a search turned nothing up, not that the thing cannot exist.

iGrow's library is private and proprietary. This doc quotes token values and export names only, no source.

## 1. The two libraries

| | iGrow (`@igrow-wealth-investments/igrow-ui-component-library`, `packages/ui/package.json`) | UISlash (`@slashsuite/ui-react`, `packages/ui-react/package.json`) |
| --- | --- | --- |
| Version | 0.12.0 | 0.18.10 |
| Licence | UNLICENSED, published to GitHub Packages (restricted) | MIT, npm |
| Repo | pnpm monorepo, one package, tsup to ESM and CJS | moon and Bun workspaces, tsc to ESM |
| Peers | react and react-dom >=18 <20, tailwindcss >=4 | react and react-dom >=19, tailwindcss ^4 |
| Runtime deps | Radix (accordion, slot, switch, tabs, toast, tooltip and more), @tanstack/react-table, @tanstack/react-virtual, @xyflow/react, cva, clsx, tailwind-merge, d3-force, elkjs, lucide-react, react-markdown, remark-gfm, recharts | react-aria-components (with @internationalized/date), @dagrejs/dagre |
| Size | 313 PascalCase exports in `packages/ui/src/index.ts` (llms.txt also says "313 components"), 351 story files, about 6695 committed PNG baselines (7097 PNGs in all) | 151 component exports (255 PascalCase names with types) in `packages/ui-react/src/index.ts` |
| Entry points | `.`, `./utilities`, `./charts`, `./components/*`, tokens.json, manifest.json, ai-schema.json, theme.css, flow.css, accessibility.css, accessibility-boot.js, `./assets/*`, `./media-assets` | `.` only; themes ship separately as `@slashsuite/themes` |
| Styling | Components take `className`, merged with `cn` (clsx plus tailwind-merge), variants by cva | No `className` or `style` on any export (`packages/ui-react/src/noStyling.test.tsx`) |
| Theming | One `packages/ui/src/styles/theme.css` (6977 lines): `data-brand` (15 brands) times `data-theme` (light, dark), plus a contrast axis | One CSS file per theme in `themes/`, each remapping the utilities in `packages/ui-react/palette.json` under its scope class |

**iGrow** is a broad product kit for one company's family of brands: primitives, app shells, forms with South African field types (ID number, phone, rand), data tables, about 25 charts on recharts, a React Flow editor, AI chat and provenance parts, and financial-services compliance blocks (FSP disclosure, POPIA-style privacy forms). Its brand guide is the source of its tokens (`packages/ui/src/styles/theme.css`, the header of the igrow block). Its spec is `SPEC.md`, its agent rules `AGENTS.md` and `packages/ui/AGENTS.md`, and a generated `manifest.json` and `llms.txt` describe the API to agents.

**UISlash** is a smaller, strict kit: components take props only, every theme remaps every palette utility, and the library ships whole pages and layouts so an app writes no CSS (`AGENTS.md`, "Purpose").

## 2. Overlap

One row per concept, grouped by iGrow's barrel sections (`packages/ui/src/index.ts`). "none" or "not found" means the library has no export for it. Helpers, hooks and types sit in the row of the concept they serve. Every iGrow barrel export and every UISlash export appears in some row here or in sections 3 and 4.

### Primitives

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Button | Button | Button, ButtonGroup | iGrow pill shape (radius-button 99px) and `className`; UISlash tone and variant props only |
| Icon button | IconButton | IconButton | Same idea |
| Icon | Icon, ICON_NAMES (lucide-react) | Icon, IconName (own set, `packages/ui-react/src/icons.tsx`) | iGrow brings lucide as a dependency; UISlash draws its own |
| Card | Card, CardHeader, CardBody, CardFooter | Card (CardHue) | iGrow composes slots; UISlash one component with props |
| Avatar | Avatar (initials) | Avatar, AvatarStack | UISlash also stacks |
| Badge and chips | Chip, Tag, CountBadge, StatusChip (STATUS_TONES, workStatusPresentation) | Pill, Badge | iGrow splits status from tag; UISlash has one Pill with tones |
| Checkbox | Checkbox | Checkbox | Radix in iGrow, native in UISlash |
| Radio | RadioGroup, RadioGroupItem | RadioGroup, Radio | Same shape |
| Switch | Switch (Radix) | Switch | |
| Select | Select, SelectGroup, SelectItem (Radix) | Select (SelectItem type) | UISlash takes items as data |
| Input, textarea | Input, Textarea | Input, Textarea | |
| Label and field | Label, FormField, useFormField | Field, Fieldset | |
| Link | Link | TextLink, LinkProvider | UISlash routes links through a provider for router adapters |
| Divider | Divider | Divider | |
| Progress | ProgressBar | ProgressBar | |
| Skeleton | Skeleton | none as an export; every component and layout ships its own loading shape (`packages/ui-react/src/loading.*` tests) | UISlash's rule is a skeleton per real shape, not a generic block |
| Spinner | Spinner | none (NavigationProgress covers page loads) | |
| Tooltip | Tooltip, TooltipContent, TooltipProvider (Radix) | not found | Gap in UISlash |
| Accordion | Accordion, AccordionItem | Disclosure | |
| Note | Note | Callout | |
| Visually hidden | VisuallyHidden | not found as an export | |
| Image icon | ImageIcon | Image | |

### Layout and shell

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| App shell | AppShell (RAIL_*), ApplicationLayout, ApplicationSidebar, SideNav, NavItem, NavList, NavAction, NavGroup | AppShell, AppShellBrand, AppShellNavGroup | iGrow exposes the nav parts; UISlash takes the nav as data |
| Workspace layouts | WorkspaceLayout, DetailLayout, ResizablePanels, ContextPanel (Section, Item), ScrollRegion | DetailLayout, SidebarLayout, SideColumn, ListLayout, FormLayout, CenteredLayout, FullBleedLayout, ProseLayout, ArticleLayout, DocsLayout, StickyBar | UISlash names a layout per page kind |
| Stack and columns | Stack, Columns | Stack, Cluster, ClusterGrow, CardGrid, CardGridRow, CardGridSpan, Section, Container, Show | |
| Page header | PageHeader | PageHeader | |
| Hero | HeroBanner | Hero, HeroPause | |
| Promo | PromoBanner | PromoBanner, CallToAction | |
| Footer | Footer | SiteFooter | |
| Site header | SiteHeader | AppShell covers it | |
| Empty state | EmptyState | EmptyState (EmptySize) | |
| Brand mark | BrandMark | AppShellBrand | |
| Theme toggle | ThemeToggle, useThemePreference, browserThemeStorage, THEME_MODES, themeAttributes | ColourSchemeToggle, applyColourScheme, colourSchemeScript, readColourScheme, storeColourScheme, schemeClass | Same job; iGrow writes data attributes, UISlash a scope class |
| Skip link | SkipLink | inside AppShell (not found as an export) | |
| Media | MediaGallery, MediaSplit | MediaTile, ScrollStrip, Lightbox | |
| Chat workspace | ChatWorkspace, ChatWorkspaceHeader, ConversationRail, ChatDayDivider | ChatThread | |
| Error boundary | AsyncBoundary | ErrorPage, Forbidden, Maintenance, NotFound, Offline | UISlash ships whole pages; iGrow a boundary |
| Sign in | SignInPage, SIGN_IN_BACKGROUNDS, pickSignInBackground | not found | |
| Accessibility controls | AccessibilityControls | not found | See section 3 |

### Navigation

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Breadcrumbs | Breadcrumb | Breadcrumbs | |
| Pagination | Pagination, pageItems | Pagination | |
| Tabs | Tabs, Tab, TabList, TabPanel | Tabs (Tab, TabButton types) | UISlash takes tabs as data |
| Tree | TreeView, flat-tree helpers | SortableList, SortableItem, SortableSection | iGrow's is a full tree with indent and outdent |
| Stepper | Stepper, WizardNav | Stepper, Steps, Step | |
| Table of contents | TableOfContents, DocumentOutline, useScrollSpy | TableOfContents | |

### Overlays and feedback

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Dialog | Dialog (+ parts), AlertDialog (+ parts) | Dialog, ConfirmDialog, FieldDialog | |
| Drawer | Drawer (+ parts), ShareDrawer | Drawer, BottomSheet | |
| Menu | Menu, MenuGroup, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger | Menu (MenuAction) | |
| Popover | Popover, PopoverContent, PopoverTrigger | Popover | |
| Toasts | Toaster, toast, createToastStore, useToast | ToastRegion (Toast) | |
| Chat messages | Conversation, Message, MessageActions, ThreadList, ReactionBar | ChatMessage, ChatThread | |
| Agent activity | ReasoningPanel, ToolActivity, ToolApprovalCard | not found | |
| Notifications | NotificationCenter | not found | |
| Presence | CollaboratorPresence | AvatarStack | |
| Batch progress | BatchJobProgress (+ helpers) | not found | |

### Forms

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Combobox | Combobox, MultiCombobox | Combobox | No multi in UISlash |
| Number | NumberField, CurrencyField | NumberField, Price (display) | |
| Dates | DateField, DateRangeField (DATE_RANGE_PRESETS) | DateField, DateRangePicker, DateTimeField, ISO date helpers | |
| Segmented | SegmentedControl | SegmentedControl | |
| Checkbox group | CheckboxGroup | Fieldset with Checkbox | |
| Inline edit | EditableText, EditableCell | InlineEdit, TableEditCell | |
| Composer | MessageComposer, MentionTextarea | ChatComposer | |
| Form layout | Form, useForm, FormSection, RequiredMarker, ErrorSummary | FormGrid, FormRow, FormRowField, FormLayout | iGrow has a form state hook; UISlash layout only |
| Files | FileUpload, FileDropOverlay, FileList, UploadStatus, AttachmentList, formatFileSize | FileDrop | |
| Slider | not found | Slider | |
| Code input | CodeField | not found | |

### Documents and content

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Code | CodeBlock, InlineCode | CodeBlock, Code, CodeExample, CopyButton, CopyLine, copyScript | |
| Markdown | MarkdownContent (react-markdown, remark-gfm), Prose, NotProse | Markdown (own safe renderer), Prose | |
| Typography | Eyebrow, Lede | Overline, Lead, Display, PageHeading, SectionHeading, SubsectionHeading, Text, Caption, Mark, Kbd | |
| Description list | DescriptionList, MetaStrip | KeyValueList, KeyValue, MetaList | |
| Activity | ActivityLog, VersionHistory | Timeline, TimelineItem | |
| Media players | AudioPlayer, VideoPlayer | Audio, Video, EmbedFrame | |

### Stat tiles and cards

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Stat tile | StatTile, TileGrid, AsOfStamp, LiveBadge | StatTile, CardGrid | |
| Media and product cards | MediaCard, PropertyCard | MediaTile, ProductTile, CartButton | |
| Section header | SectionHeader | SectionHeading | |

### Charts (`./charts`)

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Trend | TrendChart, Sparkline, AreaChart | TrendChart | iGrow on recharts; UISlash draws SVG itself |
| Stacked and split bars | SegmentedBar, BarList | StackedBar, SplitBar | |
| Legend | Legend | Legend | |

### Flows

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Flow diagram | FlowCanvas and 25 more Flow* exports, NetworkGraph, layoutFlowDocument (elkjs), flow document helpers | FlowDiagram (dagre), StateMachine, fromXState | iGrow is an editor on @xyflow/react; UISlash a read-only diagram |

### Data

| Concept | iGrow | UISlash | Notable difference |
| --- | --- | --- | --- |
| Table | Table, TableBody, TableHead, Th, Td, Tr, SortableTh, SortResetButton, TableSortProvider, useTableSort, MonoCell, NumericCell, SeverityCell, SeverityChip, STATE_TONES, RowToneLegend | Table, TableBody, TableCell, TableFoot, TableGroupRow, TableHead, TableExpandCell, TableHeaderCell, TableRow (CellTone, RowTone, TableSort) | Close match; both carry row tones |
| List | ItemList, ListItem, RankedList | ListRow, BulletList, BulletItem | |

## 3. Only in iGrow

| Export | Verdict | Where it would go |
| --- | --- | --- |
| Tooltip | Take | UISlash `packages/ui-react`; a real gap, needed across consumers |
| Spinner | Skip | UISlash's rule is a skeleton per shape |
| MultiCombobox | Take | A `multiple` prop on Combobox |
| CurrencyField, PhoneField, IdNumberField, MaskedField, `za` and `sa-id` helpers (luhn, parseSaId, formatPhone) | Adapt | iGrow-side package on top of UISlash's Input and NumberField; locale specific, not core UISlash |
| Form, useForm, ErrorSummary, ConditionalField, RepeatableFieldset, SchemaForm | Adapt ErrorSummary into UISlash (the one right way to list errors); keep form state iGrow-side | |
| DataTable, AiDataTable, FilterBar, TallTable (virtualised), createColumns | Adapt | A sortable, filtered data table is a recurring need; UISlash would take it only without tanstack as a runtime dependency (invariant 3, `AGENTS.md`), so a human decision |
| Charts beyond trend and bars (AreaChart, BarChart, BulletChart, CalendarHeatmap, ComboChart, DonutChart, FunnelChart, GanttChart, Heatmap, Histogram, RadarChart, SankeyChart, ScatterChart, Treemap, Waterfall, WaffleChart; ChartFrame, useChartFrame, token helpers) | Skip for UISlash now | Stay iGrow-side; recharts is a dependency UISlash will not take |
| Property charts (LeaseUpCurve, VacancyGauge, PaceChart, detectPlateau) | Skip | iGrow-side, domain specific |
| Flow editor (FlowEditor, useFlowEditor, FlowPalette, FlowInspector, run views: NodeRunDetails, RunTimeline, WorkflowRunSummary, WorkflowValidationPanel) | Skip | iGrow-side |
| AI and provenance (AiContent, createAiRenderer, AiMedia, AnswerCard, AppContent, CitationLink, DefinitionChip, EvidencePanel, ModelStamp, ProvenancePopover, SourceChip, ReasoningPanel, ToolActivity, ToolApprovalCard; validateAiBlock, AI_BLOCK_LIMITS) | Adapt later | Citation and source chips may suit UISlash's chat parts; the rest iGrow-side |
| Compliance (ComplaintsProcedure, ConsentField, CookieBanner, CookiePreferences, Disclaimer, FeeDisclosure, FspDisclosure, FspStatement, MarketingPreferences, PrivacyNotice, PrivacyRequestForm) | Adapt CookieBanner and CookiePreferences into UISlash; the FSP ones stay iGrow-side | |
| Wizard and documents (ApprovalCard, HumanTaskCard, DocumentChecklist, ResourceBrowser, SourcePickerCard, DocumentWorkspace, DocumentEditorHost, DocumentPreviewHost, DocumentToolbar, ChangeReview, TextDiff, CommentThread, FindingCard, FindingList, PublishBar, ReleaseGate, Transcript, ArtifactCard, EndpointChip, ConnectionCard, ChangePlan, AccessList, PrincipalPicker, StatusPicker, ChecklistEditor, MarkdownEditor, ScheduleField, TemplateVariablesField, WorkflowTriggerEditor, SecretField, CharacterCount) | Skip | iGrow-side app parts |
| Accessibility preferences (AccessibilityControls, accessibility.css, accessibility-boot.js, text size and contrast attributes) | Adapt | A UISlash idea worth a ticket: a high contrast axis per theme |
| Testimonial, IconFeature, TieBack | Skip | |
| SignInPage | Adapt | UISlash ships whole pages; a sign in page fits that rule |
| Hooks (useCopyToClipboard, useDebouncedValue, useMediaQuery) | Skip | UISlash has CopyButton and Show |
| Utilities (cn, format*, date, time, ageing, axis, bounded) | Skip | iGrow-side |
| Committed `manifest.json` and `ai-schema.json` (`scripts/generate-manifest.ts`) | Adapt | UISlash already writes `props.json` and `llms.txt` (`tools/docs`) |

## 4. Only in UISlash

Layouts per page kind (ArticleLayout, DocsLayout, ProseLayout, FullBleedLayout, CenteredLayout, ListLayout, FormLayout), whole status pages (ErrorPage, Forbidden, Maintenance, NotFound, Offline), SiteSearch, BottomSheet, Lightbox, Slider, Kbd, ColourSwatch, Price, ProductTile, CartButton, ScrollStrip, StateMachine and fromXState, OutlineRegion and RegionFrame, PageFade and startPageTransition, Morph and refreshMorphs, NavigationProgress, DateTimeField, CodeExample, Show (`packages/ui-react/src/index.ts`).

Beyond components, UISlash has: a theme per file with contracts any new theme must clear (`themes/themes.test.ts`, `packages/themes-shared/src/contrastRules.ts`, `distinction.ts`); a React Native renderer from shared tables (`packages/core`, `packages/ui-react-native`); lint packages for apps (`packages/oxlint-ui`) and a PR check for consumers (`tools/ui-review`); a no styling rule enforced by test.

## 5. Theming map and an igrow theme sketch

Source: `packages/ui/src/styles/theme.css`, the igrow block (header comment from line 155, rules lines 234 to 1015, selector `:root, [data-brand="igrow"]` and four aliases). Its header cites IGrow Group Brand Guidelines v1: Raspberry Wine #b6364b, Bright Grey #ecedf0, Dusty Grey #d1d0d4, Montserrat.

| UISlash role (`packages/ui-react/palette.json`) | iGrow light | iGrow dark |
| --- | --- | --- |
| canvas (bg-gray-50) | plane #f4f5f7 | plane #101215 |
| surface (bg-white) | surface #ffffff | surface #1a1d21 |
| subtle | chip-neutral #f2f1f2 | chip-neutral #25272c |
| inset | rule #ecedf0 | grid #2b2f35 |
| line | grid #dfe2e6, muted #d1d0d4 | rule #3a3f46 |
| ink 900, 700, 600, 500 | ink #3f3f3f, ink2 #6b6b6b, muted-text #726f7a | ink #ffffff, ink2 #c8ccd2, muted #8b9198 |
| accent (violet) | accent #b6364b, chip-accent #f6e7e9, on-accent #fff | accent #da6489, chip-accent #38222c, on-accent #0b0b0b |
| positive | success #2e7d32, subtle #ecf7ee, strong #1b5e20 | success-text #3ca341, subtle #1d2c24 |
| warn | caution #b26a00, subtle #fdf6e3, strong #7a4700 | caution-text #d17d00, subtle #32291c |
| danger | danger #c53b2c, subtle #fdecee, strong #8e2020 | danger-text #db6c60, subtle #352223 |
| info | info #1d5a8a, subtle #e8f1f8, strong #103b5f | info-text #4095d6, subtle #1b2a36 |
| categorical (8 slots) | cat-1..6 #9b4400 #05496f #06795a #b6810a #d361a0 #0d92de; slots 7 and 8 not found | Okabe-Ito #d55e00 #0072b2 #009e73 #e69f00 #cc79a7 #56b4e9; 7 and 8 not found |
| identity, peer, sky, viz, glow, media-scrim | not found in iGrow; take from slash-suite | same |

iGrow tokens with no UISlash slot: sequential and diverging ramps, ageing buckets, severity ramp, row tones, radii (button 99px, control and tile 15px), shadows, control height 2.625rem, type scale, brand palette. Taking radii and the pill button would need a shape layer UISlash does not have; that is a human decision.

A sketch only, in the format of `themes/slash-suite.css`. Values not yet run through the contrast or distinction contracts.

```css
/* igrow (light). Brand: IGrow Group Brand Guidelines v1. Scope .igrow */
.igrow {
  color-scheme: light;
  background-color: #f4f5f7;
  color: #3f3f3f;
  --font-sans: Montserrat, Arial, system-ui, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.igrow ::selection { background-color: #f6e7e9; color: #3f3f3f; }
.igrow .bg-gray-50 { background-color: #f4f5f7; }
.igrow .bg-white { background-color: #ffffff; }
.igrow .text-slate-900 { color: #3f3f3f; }
.igrow .text-slate-600 { color: #6b6b6b; }
.igrow .text-slate-500 { color: #726f7a; }
.igrow .border-slate-200 { border-color: #dfe2e6; }
.igrow .bg-violet-600 { background-color: #b6364b; }
.igrow .text-violet-700 { color: #b6364b; }
.igrow .bg-violet-50 { background-color: #f6e7e9; }
.igrow .text-emerald-700 { color: #2e7d32; }
.igrow .text-amber-700 { color: #b26a00; }
.igrow .text-red-700 { color: #c53b2c; }
.igrow .text-blue-700 { color: #1d5a8a; }
/* ...every other palette.json utility */

/* igrow-dark. Scope .igrow-dark */
@custom-variant dark (&:where(.igrow-dark, .igrow-dark *));
.igrow-dark {
  color-scheme: dark;
  background-color: #101215;
  color: #ffffff;
}
.igrow-dark .bg-white { background-color: #1a1d21; }
.igrow-dark .bg-violet-600 { background-color: #da6489; }
.igrow-dark .text-violet-50 { color: #0b0b0b; }
/* ... */
```

Fonts: Montserrat is named in the stack, not bundled; iGrow bundles no font in its package (the only font files are Inter and Playfair under `.storybook/public/axiom/fonts`, with their OFL texts). Montserrat is under the SIL OFL, so an app loads it itself. Logos: `packages/ui/assets/icons/*-light.webp` and `*-dark.webp`, under the package's UNLICENSED terms; they must not enter MIT UISlash. No LICENSE file found in the iGrow repo.

## 6. Tooling and gates

| | iGrow (`.github/workflows/ci.yml`) | UISlash (`.github/workflows/ci.yml`) |
| --- | --- | --- |
| Lint and format | lint, format | oxlint type-aware, oxfmt, check-slop |
| Types and tests | typecheck, coverage thresholds | tsc strict, Vitest |
| Tokens | check:tokens, check:manifest (generated, `scripts/generate-tokens.ts`, `scripts/generate-manifest.ts`) | palette coverage and contrast contracts (`themes/themes.test.ts`) |
| Theme contracts | contrast, theme-contrast, cvd, delta-e, theme-shape, theme-structure, token-roles (`packages/ui/src/styles/*.test.ts`) | contrast, distinction (OKLab), selection, utilities, scope (`packages/themes-shared`) |
| Accessibility | axe through the Storybook a11y addon at `test: "error"` (`packages/ui/src/testing/a11y-gate.test.ts`) | e2e in Chromium |
| Visual | Playwright toHaveScreenshot against committed PNGs; `visual-baseline.yml` regenerates on dispatch | PixelSlash server renders and diffs; no committed PNGs |
| Bundle and packing | check:bundle, pack, packed consumer across React versions (check:compat) | pack-check with a consumer typecheck |
| Time | no-wall-clock test | slopRules bans timers |
| Bespoke CSS | `packages/ui/src/examples/no-bespoke-css.test.ts` | noStyling test and `@slashsuite/oxlint-ui` |

Worth taking into UISlash: iGrow's CVD (colour vision) check on themes, and its React version matrix. Worth taking into iGrow: PixelSlash in place of about 6695 committed PNG baselines.

## 7. Consumers in /Users/jacobus/dev/igrow

Found by `rg` over package.json files (node_modules excluded). Size is the count of non-JSON files that import the package: small under 20, medium 20 to 50, large over 50.

| Repo | Pinned version | Files | Size |
| --- | --- | --- | --- |
| igrow-collections-portal | 0.11.1 | 104 | large |
| igrow-developments-register | 0.11.1 | 60 | large |
| igrow-bonds-application | 0.4.1 | 51 | large |
| igrow-irei-web | ^0.11.0 | 40 | medium |
| igrow-vetting-portal | 0.11.1 | 38 | medium |
| igrow-accounting-web | ^0.11.0 | 34 | medium |
| rental-reports | 0.4.1 | 34 | medium |
| igrow-rentals-web | 0.9.0 | 33 | medium |
| igrow-onboarding-platform | 0.11.1 | 28 | medium |
| weekly-rentals-critical-risk-app | 0.4.1 | 23 | medium |
| rentals-portal | 0.4.1 | 18 | small |
| igrow-productivity-dashboard | 0.11.1 | 18 | small |
| igrow-lead-monitor | 0.11.1 | 16 | small |
| land-feasibility-block-programme | 0.11.1 | 13 | small |
| igrow-ai-os | not found | 13 | small |
| tms-application-web | 0.4.1 | 10 | small |
| igrow-component-library-figma-plugin | not found | 2 | small |

None of these uses `@slashsuite/ui-react`. igrow-recruitment does: `igrow-recruitment/apps/web/package.json` depends on `@slashsuite/ui-react`, and its root `package.json` also names the iGrow library, so it is already a mixed app. Four repos are still on 0.4.1, so they face iGrow's own migration first.

## 8. Recommended order and draft tickets

Order: build the igrow theme first (it is a file and nothing else, and it lets one small consumer try UISlash), then close the UISlash gaps a migration hits (Tooltip, multi Combobox, ErrorSummary), then pilot one small app, and only then decide on data tables and charts.

### UISlash side

1. **Add the igrow and igrow-dark themes.** Two CSS files in `themes/` from the section 5 map, through the contrast and distinction contracts. Needs the brand owner's sign off on publishing iGrow colours under MIT.
2. **Add Tooltip.** A props-only tooltip on a trigger, with its story and Gallery entry. The most used iGrow primitive UISlash lacks.
3. **Let Combobox pick many.** A `multiple` prop in place of a second component. Matches iGrow's MultiCombobox.
4. **Add ErrorSummary.** The one way to list a form's errors at its top, linked to each field. Fits FormLayout.
5. **Decide on a data table.** Sorting, filtering and virtual rows without a new runtime dependency, or a human call to take one. Draft only after the pilot.
6. **Add a colour vision check to the theme contracts.** Simulate the common CVD types on categorical and status colours, as iGrow's `cvd.test.ts` does.

### iGrow side

1. **Pilot UISlash in one small app.** tms-application-web (10 files) moves to `@slashsuite/ui-react` with the igrow theme. Reports each gap it hits.
2. **Split South African fields into their own package.** ID number, phone, currency and postal code on top of UISlash's inputs.
3. **Move the visual check to PixelSlash.** Replace the committed PNG baselines with server renders. Cuts repo size and baseline churn.
4. **Bring the 0.4.1 apps onto 0.11.** rentals-portal, rental-reports, weekly-rentals-critical-risk-app, tms-application-web and igrow-bonds-application, before any move to UISlash.
