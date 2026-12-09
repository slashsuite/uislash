import { composite, contrastRatio, parseColour, toHex, type Colour, type Rgb } from "./colour.js";
import { highContrastCss } from "./contrastBlock.js";
import { EXEMPTIONS, MORE_BARS, rulesFor, type Palette, type Rule } from "./contrastRules.js";
import { utilitiesOf, type Declarations } from "./utilities.js";

export {
  EXEMPTIONS,
  HC_TEXT_BAR,
  HC_UI_BAR,
  TEXT_BAR,
  UI_BAR,
  type Palette,
} from "./contrastRules.js";

const PROPERTIES: readonly (readonly [RegExp, string])[] = [
  [/^bg-/, "background-color"],
  [/^text-/, "color"],
  [/^border-/, "border-color"],
  [/^outline-/, "outline-color"],
  [/^accent-/, "accent-color"],
];

/** The CSS property a palette utility sets, from its own name (`hover:bg-x` → `background-color`). */
export function propertyOf(utility: string): string | undefined {
  const base = utility.slice(utility.lastIndexOf(":") + 1);
  return PROPERTIES.find(([pattern]) => pattern.test(base))?.[1];
}

/** Read the colour a theme gives a utility; throws a message naming the utility if it cannot. */
export function colourOf(utilities: Map<string, Declarations>, utility: string): Colour {
  const property = propertyOf(utility);
  const value = property === undefined ? undefined : utilities.get(utility)?.[property];
  if (value === undefined) throw new Error(`${utility}: the theme sets no ${property ?? "colour"}`);
  const colour = parseColour(value);
  if (!colour) throw new Error(`${utility}: cannot read the colour "${value}"`);
  return colour;
}

/** A background a pair is measured on: how to name it, and the opaque colour the eye sees. */
type Backdrop = { label: string; rgb: Rgb };

/** A stack laid over a base surface, bottom layer first. A solid first layer needs no base. */
function backdropsOf(
  utilities: Map<string, Declarations>,
  stack: string[],
  bases: string[],
): Backdrop[] {
  const layers = stack.map((utility) => colourOf(utilities, utility));
  const paint = (start: Rgb, from: number): Rgb =>
    layers.slice(from).reduce((under, layer) => composite(layer, under), start);
  const first = layers[0];
  if (first?.alpha === 1) return [{ label: stack.join(" + "), rgb: paint(first.rgb, 1) }];
  return bases.map((base) => ({
    label: `${stack.join(" + ")} over ${base}`,
    rgb: paint(colourOf(utilities, base).rgb, 0),
  }));
}

/** Two decimals, rounded down, so "4.50:1" is never printed for a ratio that missed 4.5. */
const shown = (ratio: number): string => (Math.floor(ratio * 100) / 100).toFixed(2);

/**
 * The colour of a foreground on one stack. A scoped rule reads the theme's `.<scope> .<tint> .<fg>`
 * value when the stack starts on that tint (a Callout's text), else the global utility.
 */
function inkOn(
  utilities: Map<string, Declarations>,
  rule: Rule,
  fg: string,
  stack: string[],
): Colour {
  const scoped = rule.scoped ? utilities.get(`${stack[0]} ${fg}`)?.color : undefined;
  const colour = scoped === undefined ? undefined : parseColour(scoped);
  return colour ?? colourOf(utilities, fg);
}

/** The failing pairs of one foreground over every backdrop of a rule. */
function measureOne(utilities: Map<string, Declarations>, rule: Rule, fg: string): string[] {
  return rule.on.flatMap((stack) => {
    const ink = inkOn(utilities, rule, fg, stack);
    return backdropsOf(utilities, stack, rule.base).flatMap((backdrop) => {
      const seen = composite(ink, backdrop.rgb);
      const ratio = contrastRatio(seen, backdrop.rgb);
      if (ratio >= rule.bar) return [];
      return [
        `${rule.name}: ${fg} ${toHex(seen)} on ${backdrop.label} ${toHex(backdrop.rgb)} is ${shown(ratio)}:1, needs ${rule.bar}:1`,
      ];
    });
  });
}

const measure = (utilities: Map<string, Declarations>, rule: Rule): string[] =>
  rule.fg.flatMap((fg) => measureOne(utilities, rule, fg));

/** Palette utilities that no rule measures and no exemption lists: a gap in the contract. */
function unmeasured(palette: Palette, rules: Rule[]): string[] {
  const covered = new Set(rules.flatMap((rule) => [...rule.fg, ...rule.on.flat()]));
  return Object.entries(palette).flatMap(([role, utilities]) =>
    utilities
      .filter((utility) => !covered.has(utility))
      .filter(
        (utility) =>
          !EXEMPTIONS.some((e) => (e.role === "any" || e.role === role) && e.match.test(utility)),
      )
      .map(
        (utility) =>
          `${role}: ${utility} has no contrast rule; measure it in contrastRules.ts or exempt it with a reason`,
      ),
  );
}

/**
 * Every pair of the contrast contract the theme CSS breaks, one readable line each: the rule, the
 * foreground utility and colour, the background and its colour, the ratio and the bar. Empty when
 * the theme is green. `palette` is `packages/ui-react/palette.json`; `css` is the theme's text, not
 * a path, so a theme split over several files is checked from their concatenation.
 */
export function contrastFailures(css: string, palette: Palette): string[] {
  const rules = rulesFor(palette);
  return [...unmeasured(palette, rules), ...measureAll(utilitiesOf(css), rules)];
}

/**
 * The pairs a theme's `prefers-contrast: more` block breaks, measured on the base rules with the
 * block's rules over them, every text pair at 7:1 and every edge at 4.5:1. Each line opens with
 * `prefers-contrast: more:`. Empty when the theme has no block. The coverage gap is the base
 * check's to report, so it is not repeated here.
 */
export function contrastMoreFailures(css: string, palette: Palette): string[] {
  const more = highContrastCss(css);
  if (more === undefined) return [];
  return measureAll(utilitiesOf(more), rulesFor(palette, MORE_BARS)).map(
    (line) => `prefers-contrast: more: ${line}`,
  );
}

function measureAll(utilities: Map<string, Declarations>, rules: Rule[]): string[] {
  const failures: string[] = [];
  for (const rule of rules) {
    try {
      failures.push(...measure(utilities, rule));
    } catch (error) {
      failures.push(`${rule.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return failures;
}
