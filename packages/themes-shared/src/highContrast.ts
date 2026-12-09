import { highContrastCss, splitContrastBlock } from "./contrastBlock.js";
import { contrastMoreFailures } from "./contrast.js";
import { HC_TEXT_BAR, type Palette } from "./contrastRules.js";
import { cvdFailures } from "./cvd.js";
import { distinctionFailures } from "./distinction.js";
import { themeScope } from "./scope.js";
import { selectionFailures, selectionRule } from "./selection.js";

const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");
const escapeRe = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const selectorsOf = (rules: string): string[] =>
  [...rules.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((rule) =>
    (rule[1] ?? "").split(/,(?![^(]*\))/).map((selector) => selector.trim()),
  );

/**
 * Where a theme's rules may live, one readable line per breach: every rule under the file's own scope
 * class, the only at-rules a `@custom-variant` statement and one `@media (prefers-contrast: more)`
 * block of plain rules, each of them scoped too. An unscoped rule (a bare `.link`) would restyle a
 * consumer's page whatever theme it picked. Empty when the theme is green.
 */
export function scopingFailures(css: string): string[] {
  const scope = themeScope(css);
  if (scope === undefined) return ["the theme names no scope class"];
  // `.<scope>::selection` is the one rule on the scope element itself rather than inside it.
  const scoped = new RegExp(`^\\.${escapeRe(scope)}(\\s|$|::selection$)`);
  const { base, more, problems } = splitContrastBlock(stripComments(css));
  const flat = base.replace(/@custom-variant[^;]*;/g, "");
  const failures = [...problems];
  if (/@/.test(flat)) failures.push("an at-rule other than @custom-variant outside the one block");
  const selectors = selectorsOf(flat);
  if (selectors.length < 2) failures.push("the theme has no rule under its scope class");
  for (const selector of selectors.filter((s) => !scoped.test(s))) {
    failures.push(`${selector}: not under .${scope}`);
  }
  for (const selector of selectorsOf(more ?? "").filter((s) => !scoped.test(s))) {
    failures.push(`prefers-contrast: more: ${selector}: not under .${scope}`);
  }
  return failures;
}

/**
 * Every contract a theme's `prefers-contrast: more` block breaks, measured on the high-contrast view
 * (the base rules with the block's over them): contrast with text at 7:1 and edges at 4.5:1, the
 * distinction and colour vision contracts as for the base, and selected text at 7:1 when the block
 * restates `::selection`. Each line opens with `prefers-contrast: more:`. Empty when the theme has
 * no block, or when it is green.
 */
export function highContrastFailures(css: string, palette: Palette): string[] {
  const view = highContrastCss(css);
  if (view === undefined) return [];
  const scope = themeScope(css) ?? "";
  const restatesSelection = selectionRule(scope).test(
    stripComments(splitContrastBlock(css).more ?? ""),
  );
  return [
    ...contrastMoreFailures(css, palette),
    ...[
      ...distinctionFailures(view, palette),
      ...cvdFailures(view),
      ...(restatesSelection ? selectionFailures(view, HC_TEXT_BAR) : []),
    ].map((line) => `prefers-contrast: more: ${line}`),
  ];
}
