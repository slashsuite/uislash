/**
 * A theme may carry one `@media (prefers-contrast: more) { … }` block: the rules a reader who asks
 * for more contrast sees on top of the base rules. The contracts read the base rules and the block
 * apart, so a value in the block never stands in for a base value.
 *
 * themes-shared keeps the same code (`packages/themes-shared/src/contrastBlock.ts`): core has no
 * dependency, and themes-shared does not depend on core. Both are tested against `contrastBlock.cases.ts`.
 */

/** The base text with the block cut out, the block's inner rules, and what the file breaks. */
export type ContrastSplit = { base: string; more: string | undefined; problems: string[] };

const MORE = /^@media\s*\(\s*prefers-contrast\s*:\s*more\s*\)$/;

/** The index after a comment or a quoted string that opens at `at`, else `at` itself. */
function skipOpaque(css: string, at: number): number {
  if (css.startsWith("/*", at)) {
    const end = css.indexOf("*/", at + 2);
    return end < 0 ? css.length : end + 2;
  }
  const quote = css[at];
  if (quote !== '"' && quote !== "'") return at;
  let i = at + 1;
  while (i < css.length && css[i] !== quote) i += css[i] === "\\" ? 2 : 1;
  return i + 1;
}

/** The index just after the `}` that closes the `{` at `open`. */
function closeOf(css: string, open: number): number {
  let depth = 0;
  let i = open;
  while (i < css.length) {
    const next = skipOpaque(css, i);
    if (next !== i) {
      i = next;
      continue;
    }
    if (css[i] === "{") depth += 1;
    if (css[i] === "}") depth -= 1;
    i += 1;
    if (depth === 0) return i;
  }
  return css.length;
}

/** The block at-rule starting at `at` (top level), or undefined for a statement at-rule. */
function blockAt(
  css: string,
  at: number,
): { prelude: string; open: number; end: number } | undefined {
  let i = at;
  while (i < css.length && css[i] !== "{" && css[i] !== ";")
    i = Math.max(i + 1, skipOpaque(css, i));
  if (css[i] !== "{") return undefined;
  return { prelude: css.slice(at, i).replace(/\s+/g, " ").trim(), open: i, end: closeOf(css, i) };
}

/**
 * Take one top-level block at-rule: the first `prefers-contrast: more` block becomes the block; any
 * other, or a second one, is a problem. Returns the block's rules so far.
 */
function placeBlock(
  prelude: string,
  inner: string,
  more: string | undefined,
  problems: string[],
): string | undefined {
  if (!MORE.test(prelude)) {
    problems.push(
      `${prelude}: the one block at-rule a theme may hold is @media (prefers-contrast: more)`,
    );
    return more;
  }
  if (more !== undefined) {
    problems.push("@media (prefers-contrast: more): a theme holds one such block, not two");
    return more;
  }
  if (/@/.test(inner.replace(/\/\*[\s\S]*?\*\//g, ""))) {
    problems.push(
      "@media (prefers-contrast: more): the block holds an at-rule; it holds plain rules only",
    );
  }
  return inner;
}

/**
 * Split a theme's CSS into its base rules and its `prefers-contrast: more` block. Plain or minified
 * input reads the same. Every top-level block at-rule is cut from `base`, so a flat reader never
 * takes its inner rules for base rules; a block at-rule that is not the one block, a second block,
 * and an at-rule nested inside the block are each named in `problems`.
 */
export function splitContrastBlock(css: string): ContrastSplit {
  const problems: string[] = [];
  let base = "";
  let more: string | undefined;
  let from = 0;
  let depth = 0;
  let i = 0;
  while (i < css.length) {
    const next = skipOpaque(css, i);
    if (next !== i) {
      i = next;
      continue;
    }
    const char = css[i];
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    const block = char === "@" && depth === 0 ? blockAt(css, i) : undefined;
    if (block === undefined) {
      i += 1;
      continue;
    }
    base += css.slice(from, i);
    more = placeBlock(block.prelude, css.slice(block.open + 1, block.end - 1), more, problems);
    from = block.end;
    i = block.end;
  }
  return { base: base + css.slice(from), more, problems };
}

/**
 * The CSS a reader who asks for more contrast gets: the base rules with the block's rules after
 * them, so a block value wins per property and a utility it does not restate keeps its base value.
 * Undefined when the theme has no block.
 */
export function highContrastCss(css: string): string | undefined {
  const { base, more } = splitContrastBlock(css);
  return more === undefined ? undefined : `${base}\n${more}`;
}
