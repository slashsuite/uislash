/**
 * The contrast contract, as data: which palette utilities are measured against which, and the
 * bar each pair must clear. Everything is chosen by the palette's role (`ink`, `accent`, `danger`,
 * …) and by the utility's own shape, never by a theme's name, so a new theme is held to it with
 * no edit here. A utility the contract neither measures nor exempts fails the check
 * (`contrast.ts`), so a palette change cannot slip past it unmeasured.
 */

/** Role name to the Tailwind utilities `packages/ui-react/palette.json` lists for it. */
export type Palette = Record<string, readonly string[]>;

/** WCAG 2.x AA for text. */
export const TEXT_BAR = 4.5;
/** WCAG 2.x AA for large text, and for the parts of a control or graphic that identify it. */
export const UI_BAR = 3;
/** WCAG 2.x AAA for text: the bar of a theme's `prefers-contrast: more` block. */
export const HC_TEXT_BAR = 7;
/** The bar of a control edge or graphic in a `prefers-contrast: more` block. */
export const HC_UI_BAR = 4.5;

/** The two bars a set of rules is measured at. */
export type Bars = { text: number; ui: number };
/** The bars of the base rules (WCAG AA). */
const AA_BARS: Bars = { text: TEXT_BAR, ui: UI_BAR };
/** The bars of a `prefers-contrast: more` block. */
export const MORE_BARS: Bars = { text: HC_TEXT_BAR, ui: HC_UI_BAR };

/**
 * One family of pairs. Every `fg` is painted on every `on` stack; a stack is a list of background
 * utilities, bottom layer first (`["bg-black/90", "hover:bg-white/10"]`). A stack that starts
 * translucent is laid over each of `base` in turn, so a tint is measured on every surface it can
 * sit on.
 */
export type Rule = {
  name: string;
  bar: number;
  fg: string[];
  on: string[][];
  base: string[];
  /** The foreground may be lifted only where it is drawn on a tint: `.<scope> .<tint> .<fg>` in the theme. */
  scoped?: boolean;
};

/** A group of palette utilities held to no bar, and why. */
export type Exemption = { role: string; match: RegExp; why: string };

/**
 * What the contract does not measure, by role, with the reason. WCAG 1.4.3 and 1.4.11 bind text and
 * the parts of a control that identify it; they do not bind decoration or a disabled control.
 */
export const EXEMPTIONS: readonly Exemption[] = [
  {
    role: "scrim",
    match: /^/,
    why: "the dimming veil behind a modal: a decorative wash, not text or a control edge",
  },
  {
    role: "media-matte",
    match: /^/,
    why: "the white mat under a QR code or a logo: it carries no text, the picture on it is the consumer's own, and a scanner needs it white (themes.test.ts keeps it white in every theme)",
  },
  {
    role: "media-mat",
    match: /^/,
    why: "the mat under a screenshot: it carries no text; the picture on it is the consumer's own",
  },
  {
    role: "peer",
    match: /^border-/,
    why: "the edge of a peer hue card: decoration, the card's title and fill carry it (WCAG 1.4.11 binds the edge of a control, and a card is not one)",
  },
  {
    role: "ink",
    match: /^text-slate-300$/,
    why: "dimmed text of an inactive item (a calendar day outside the month, a disabled day): WCAG 1.4.3 exempts inactive components",
  },
  {
    role: "line",
    match: /^border-slate-(?:50|100|200)(?:\/\d+)?$/,
    why: "hairline dividers and card edges: decorative, the content and the fills carry the structure (WCAG 1.4.11 asks 3:1 only of the edge that identifies a control, which is border-slate-300)",
  },
  {
    role: "subtle",
    match: /^border-slate-50$/,
    why: "the avatar-stack ring takes the page colour on purpose; it is a gap, not an edge",
  },
  {
    role: "any",
    match: /^border-(?:emerald|amber|blue)-200$/,
    why: "the tinted edge of a callout or an outline button: its words and fill carry the meaning (the invalid field's edge, border-red-200, is held to 3:1 below)",
  },
  {
    role: "skeleton",
    match: /^/,
    why: "a loading bone: aria-hidden decoration with no text or control edge, so WCAG 1.4.3 and 1.4.11 do not bind it; the distinction contract holds it apart from what it sits on",
  },
  {
    role: "identity",
    match: /^bg-/,
    why: "an avatar's fill is identified by its initials, which are held to AA on it; the fill itself needs no edge contrast",
  },
];

const isBackground = (utility: string): boolean => /^(?:[\w-]+:)*bg-/.test(utility);
const roleOf = (palette: Palette, ...roles: string[]): string[] =>
  roles.flatMap((role) => palette[role] ?? []);
const stacks = (utilities: string[]): string[][] => utilities.map((utility) => [utility]);

/**
 * The surfaces page content sits on. `inset` is a hover, pressed or active fill, and `peer` the fill
 * of a peer hue card, so each carries neutral ink (`wide`) but not tone text, muted text or a
 * control edge (`narrow`).
 */
function surfaces(palette: Palette) {
  const wide = roleOf(palette, "canvas", "surface", "header", "subtle", "inset", "peer").filter(
    isBackground,
  );
  const narrow = roleOf(palette, "canvas", "surface", "header", "subtle").filter(isBackground);
  return { wide, narrow };
}

const TONES = ["accent", "positive", "warn", "danger", "info", "sky"] as const;

/** The rules for one tone role: its text, its labels, its edges, measured on what they sit on. */
function toneRules(palette: Palette, role: string, narrow: string[], bars: Bars): Rule[] {
  const own = roleOf(palette, role);
  const pick = (pattern: RegExp): string[] => own.filter((utility) => pattern.test(utility));
  const text = pick(/^(?:hover:)?text-[a-z]+-(?:600|700|800|900)$/);
  const soft = stacks(pick(/^(?:hover:)?bg-[a-z]+-50$/));
  const solid = stacks(pick(/^(?:hover:)?bg-[a-z]+-(?:600|700)$/));
  const edges = pick(/^(?:[\w-]+:)?border-[a-z]+-(?:400|600)$/);
  const label = pick(/^text-[a-z]+-50$/);
  return [
    { name: `${role} text`, bar: bars.text, fg: text, on: stacks(narrow), base: narrow },
    { name: `${role} text on its tint`, bar: bars.text, fg: text, on: soft, base: narrow },
    { name: `${role} label on its fill`, bar: bars.text, fg: label, on: solid, base: narrow },
    { name: `${role} control edge`, bar: bars.ui, fg: edges, on: stacks(narrow), base: narrow },
    {
      name: `${role} focus ring and native control`,
      bar: bars.ui,
      fg: pick(/(?:^|:)(?:outline|accent)-/),
      on: stacks(narrow),
      base: narrow,
    },
  ];
}

/**
 * The text of an outline or ghost Button, and of a link, drawn inside a Callout. A Callout sits on
 * one of its five tints (`TONE_SURFACE` in `Callout.tsx`: neutral, info, positive, warn, danger), and
 * a Button in it takes the Button's own tone (neutral, positive or danger). Each tone's text is
 * measured on the Callout tints, and on each tint with that tone's own hover fill stacked on top
 * (`Button.tsx`: the accent outline fill, the positive and danger outline and ghost fills, the
 * neutral ghost fill). `toneRules` measures each tone's text only on its own tint, so these rules
 * are the ones that see a Button of one tone inside a Callout of another.
 */
function buttonTintRules(palette: Palette, narrow: string[], bars: Bars): Rule[] {
  const calloutTints = [
    ...roleOf(palette, "subtle").filter((utility) => utility === "bg-slate-50"),
    ...["info", "positive", "warn", "danger"].flatMap((role) =>
      roleOf(palette, role).filter((utility) => /^bg-[a-z]+-50$/.test(utility)),
    ),
  ];
  const tints = [...new Set(calloutTints)];
  const hoverOf = (role: string): string[] =>
    roleOf(palette, role).filter((utility) => /^hover:bg-[a-z]+-50$/.test(utility));
  const onFor = (fills: string[]): string[][] => [
    ...stacks(tints),
    ...tints.flatMap((tint) => fills.map((fill) => [tint, fill])),
  ];
  const textOf = (role: string, pattern: RegExp): string[] =>
    roleOf(palette, role).filter((utility) => pattern.test(utility));
  const rule = (fg: string[], fills: string[]): Rule => ({
    name: "button text on a tone tint",
    bar: bars.text,
    fg: [...new Set(fg)],
    on: onFor(fills),
    base: narrow,
  });
  return [
    rule(textOf("accent", /^text-[a-z]+-(?:600|700)$/), hoverOf("accent")),
    // A link is accent text with no fill: its hover text sits on the Callout tint alone.
    {
      name: "button text on a tone tint",
      bar: bars.text,
      fg: textOf("accent", /^hover:text-[a-z]+-700$/),
      on: stacks(tints),
      base: narrow,
    },
    rule(
      roleOf(palette, "ink").filter((utility) => utility === "text-slate-600"),
      roleOf(palette, "inset").filter((utility) => utility === "hover:bg-slate-100"),
    ),
    rule(textOf("positive", /^(?:hover:)?text-[a-z]+-700$/), hoverOf("positive")),
    { ...rule(textOf("danger", /^(?:hover:)?text-[a-z]+-700$/), hoverOf("danger")), scoped: true },
  ];
}

/**
 * The invalid field's edge is the one tinted edge that must be seen: nothing else marks it. It is
 * the edge of an errored `DateField`, and of an `aria-invalid` `Input`, `Select`, `Textarea` or
 * `FileDrop` (the `aria-invalid:` and `has-aria-invalid:` forms), and of one the person left invalid
 * by the browser's own check (the `user-invalid:` and `has-user-invalid:` forms).
 */
function invalidEdge(palette: Palette, narrow: string[], bars: Bars): Rule {
  const danger = roleOf(palette, "danger");
  return {
    name: "invalid field edge",
    bar: bars.ui,
    fg: danger.filter((utility) =>
      /^(?:(?:has-)?(?:aria|user)-invalid:)?border-[a-z]+-200$/.test(utility),
    ),
    on: stacks(narrow),
    base: narrow,
  };
}

/** The media scrim is dark in every theme; its light text and focus ring are measured on it. */
function scrimRules(palette: Palette, narrow: string[], bars: Bars): Rule[] {
  const own = roleOf(palette, "media-scrim");
  const scrim = own.filter((utility) => utility.startsWith("bg-"));
  const lit = own.filter((utility) => utility.startsWith("hover:bg-"));
  const on = [
    ...scrim.map((fill) => [fill]),
    ...scrim.flatMap((fill) => lit.map((tint) => [fill, tint])),
  ];
  return [
    {
      name: "media scrim text",
      bar: bars.text,
      fg: own.filter((utility) => utility.startsWith("text-")),
      on,
      base: narrow,
    },
    {
      name: "media scrim focus ring",
      bar: bars.ui,
      fg: own.filter((utility) => /outline-/.test(utility)),
      on,
      base: narrow,
    },
  ];
}

/**
 * The hero's text over its glow (`Hero`). The glow is decoration, a translucent wash with no text or
 * edge of its own, so it is never held to a bar itself: it is measured only as what the hero's text
 * sits on. Its title (`text-slate-900`), lede (`text-slate-600`) and overline (`text-slate-500`),
 * and the accent text of the outline and ghost buttons and links in its actions, are held to AA
 * over the page canvas and a card's surface (what a page's top block sits on) with each
 * ribbon on it, and with all of them stacked, where they overlap. Each is taken at the full strength
 * the theme gives it; the blur only softens it.
 */
function glowRules(palette: Palette, bars: Bars): Rule[] {
  const glow = roleOf(palette, "glow").filter(isBackground);
  if (glow.length === 0) return [];
  return [
    {
      name: "hero text over the glow",
      bar: bars.text,
      fg: [
        ...roleOf(palette, "ink").filter((utility) => /^text-slate-(?:900|600|500)$/.test(utility)),
        ...roleOf(palette, "accent").filter((utility) =>
          /^(?:hover:)?text-[a-z]+-(?:600|700)$/.test(utility),
        ),
      ],
      on: glow.length > 1 ? [...stacks(glow), glow] : stacks(glow),
      base: roleOf(palette, "canvas", "surface").filter(isBackground),
    },
  ];
}

/**
 * Every rule of the contract for this palette, at `bars`: AA for the base rules, `MORE_BARS` for a
 * `prefers-contrast: more` block (every text pair at 7:1, every edge and graphic at 4.5:1).
 */
export function rulesFor(palette: Palette, bars: Bars = AA_BARS): Rule[] {
  const { wide, narrow } = surfaces(palette);
  const ink = roleOf(palette, "ink");
  const identity = roleOf(palette, "identity");
  const accentLabel = roleOf(palette, "accent").filter((utility) =>
    /^text-[a-z]+-50$/.test(utility),
  );
  return [
    {
      name: "ink text",
      bar: bars.text,
      fg: ink.filter((utility) => !/slate-(?:400|300)$/.test(utility)),
      on: stacks(wide),
      base: wide,
    },
    {
      name: "muted and placeholder text",
      bar: bars.text,
      fg: ink.filter((utility) => utility.endsWith("slate-400")),
      on: stacks(narrow),
      base: narrow,
    },
    {
      name: "neutral control edge",
      bar: bars.ui,
      fg: roleOf(palette, "line").filter((utility) => /^border-slate-300$/.test(utility)),
      on: stacks(narrow),
      base: narrow,
    },
    {
      name: "avatar initials",
      bar: bars.text,
      fg: accentLabel,
      on: stacks(identity),
      base: narrow,
    },
    {
      name: "chart colour",
      bar: bars.ui,
      fg: roleOf(palette, "viz", "categorical"),
      on: stacks(narrow),
      base: narrow,
    },
    ...TONES.flatMap((role) => toneRules(palette, role, narrow, bars)),
    ...buttonTintRules(palette, narrow, bars),
    invalidEdge(palette, narrow, bars),
    ...scrimRules(palette, narrow, bars),
    ...glowRules(palette, bars),
  ];
}
