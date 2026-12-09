import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  composite,
  luminance,
  parseColour,
  type Rgb,
} from "../packages/themes-shared/src/colour.js";
import {
  missingFromNative,
  nativeTheme,
  nativeThemeJson,
} from "../packages/core/src/themeNative.js";
import { contrastFailures } from "../packages/themes-shared/src/contrast.js";
import { unmappedUtilities } from "../packages/themes-shared/src/coverage.js";
import { cvdFailures } from "../packages/themes-shared/src/cvd.js";
import { distanceOf, distinctionFailures } from "../packages/themes-shared/src/distinction.js";
import { declaresDark, themeScope } from "../packages/themes-shared/src/scope.js";
import {
  highContrastFailures,
  scopingFailures,
} from "../packages/themes-shared/src/highContrast.js";
import {
  highContrastCss,
  splitContrastBlock,
} from "../packages/themes-shared/src/contrastBlock.js";
import { selectionFailures } from "../packages/themes-shared/src/selection.js";
import { utilitiesOf } from "../packages/themes-shared/src/utilities.js";

const dir = import.meta.dirname;
const read = (file: string): string => readFileSync(`${dir}/${file}`, "utf8");
const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");
/** A parsed JSON object, its values unread. */
function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null) throw new Error("expected a JSON object");
  return Object.fromEntries(Object.entries(value));
}
const pkg = record(JSON.parse(read("package.json")));
/** palette.json's shape: each role names its utilities. */
const isRoles = (value: unknown): value is Record<string, string[]> =>
  typeof value === "object" &&
  value !== null &&
  Object.values(value).every(
    (list) => Array.isArray(list) && list.every((item) => typeof item === "string"),
  );
const parsedPalette: unknown = JSON.parse(read("../packages/ui-react/palette.json"));
if (!isRoles(parsedPalette)) throw new Error("palette.json is not a map of role to utilities");
const palette = parsedPalette;
const escapeRe = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The plain-disabled marker of a solid Button, which a theme that restyles one flattens (HC-148). */
const DISABLED = /\.disabled\\:opacity-50:disabled:is\(/;
/** The families of a custom property's stack, in order. */
const families = (block: string, name: string): string[] =>
  new RegExp(`--${name}:\\s*([^;]+);`)
    .exec(block)?.[1]
    ?.split(",")
    .map((family) => family.trim())
    .filter((family) => family !== "") ?? [];

/**
 * What a theme's scope block is missing of the type faces. A theme chooses its own faces, so this
 * asks only for a real stack in each property and the page font set from `--font-sans`; a block with
 * no `--font-sans` at all fails.
 */
function typeFaceFailures(block: string): string[] {
  const failures: string[] = [];
  if (families(block, "font-sans").at(-1) !== "sans-serif") {
    failures.push("--font-sans: a stack ending in sans-serif");
  }
  if (families(block, "font-mono")[0] !== "ui-monospace") {
    failures.push("--font-mono: a stack starting with ui-monospace");
  }
  if (!/font-family:\s*var\(--font-sans\)/.test(block)) {
    failures.push("font-family: var(--font-sans)");
  }
  return failures;
}

// Every CSS file here is its own theme with its own scope class, and each meets the same contract.
// The scope and the dark flag are read from the file, so this names no theme.
const files = readdirSync(dir)
  .filter((file) => file.endsWith(".css"))
  .toSorted();

it("is one package, and lists no theme", () => {
  expect(pkg.name).toBe("@slashsuite/themes");
  expect(pkg.license).toBe("MIT");
  const exports = record(pkg.exports);
  expect(Object.keys(exports)).toEqual(["./*.css", "./*.native.json", "./package.json"]);
  expect(exports["./*.css"]).toBe("./*.css");
  expect(exports["./*.native.json"]).toBe("./*.native.json");
  expect(pkg.files).toEqual(["*.css", "*.native.json", "NOTICE", "LICENSE"]);
  expect(Object.keys(record(pkg.peerDependencies))).toEqual(["tailwindcss"]);
  expect(pkg.dependencies).toBeUndefined();
});

it("carries a licence and the upstream notice", () => {
  expect(existsSync(`${dir}/LICENSE`)).toBe(true);
  expect(read("NOTICE")).toContain("Copyright (c)");
  expect(read("NOTICE")).toContain("Permission is hereby granted");
});

it("gives every theme its own scope class", () => {
  const scopes = files.map((file) => themeScope(read(file)));
  expect(scopes.every((scope) => scope !== undefined)).toBe(true);
  expect(new Set(scopes).size).toBe(files.length);
});

it("keeps the plain-disabled Button flattened in at least one theme", () => {
  // A theme that restyles a plain-disabled solid Button must flatten it (HC-148), which the per-file
  // contract checks. If no theme keeps the rule at all, the behaviour has silently gone.
  expect(files.filter((file) => DISABLED.test(read(file))).length).toBeGreaterThan(0);
});

it("gives a link a visible step apart from the primary fill in at least one theme", () => {
  // A theme may paint a link in the primary button's fill (the Tailwind default, and Mocha's): one
  // accent is a palette choice, not a defect, so this is not a rule for every theme. At least one
  // theme keeps a link ink a reader can see is not the button, so a page of links stays quieter than
  // the one primary button somewhere, and that cannot quietly vanish; the plain-disabled rule above
  // is kept the same way. A step under 0.08 reads as the fill's colour.
  const spans = files.map((file) => distanceOf(read(file), "text-violet-600", "bg-violet-600"));
  expect(
    Math.max(...spans),
    "no theme gives a link its own ink, 0.08 apart from the primary fill",
  ).toBeGreaterThanOrEqual(0.08);
});

it("fails a theme with another at-rule, or an unscoped rule inside its prefers-contrast: more block", () => {
  // The scoping check above is only worth having if it rejects these.
  const base = ".x { color: #000000; }\n.x .bg-white { background-color: #ffffff; }\n";
  expect(
    scopingFailures(
      `${base}@media (prefers-contrast: more) { .x .bg-white { background-color: #ffffff; } }`,
    ),
  ).toEqual([]);
  expect(
    scopingFailures(
      `${base}@media (min-width: 1px) { .x .bg-white { background-color: #ffffff; } }`,
    ),
  ).not.toEqual([]);
  expect(
    scopingFailures(
      `${base}@media (prefers-contrast: more) { .bg-white { background-color: #ffffff; } }`,
    ),
  ).not.toEqual([]);
});

it("fails a theme block that sets no type-face stack", () => {
  // The check above is only worth having if it rejects: a scope block with no `--font-sans` must
  // fail, and the two faces of a block that has them must pass whatever families the theme chose.
  const complete =
    '--font-sans: "DM Sans", sans-serif; --font-mono: ui-monospace, monospace; font-family: var(--font-sans);';
  expect(typeFaceFailures(complete)).toEqual([]);
  expect(
    typeFaceFailures("--font-mono: ui-monospace, monospace; font-family: var(--font-sans);"),
  ).toEqual(["--font-sans: a stack ending in sans-serif"]);
  expect(
    typeFaceFailures('--font-sans: "DM Sans", sans-serif; font-family: var(--font-sans);'),
  ).toEqual(["--font-mono: a stack starting with ui-monospace"]);
  expect(
    typeFaceFailures('--font-sans: "DM Sans", sans-serif; --font-mono: ui-monospace, monospace;'),
  ).toEqual(["font-family: var(--font-sans)"]);
});

it("at least one theme has a prefers-contrast: more block", () => {
  // The high-contrast contracts below run on every theme's block; with no block anywhere they
  // would pass on nothing. No theme is named: any one with a block holds the floor.
  expect(
    files.filter((file) => splitContrastBlock(read(file)).more !== undefined).length,
  ).toBeGreaterThan(0);
});

describe.each(files)("%s", (file) => {
  const css = read(file);
  const rules = strip(css);
  const scope = themeScope(css) ?? "";

  // What the theme paints a utility, composited over `over` (an opaque colour).
  const utilities = utilitiesOf(css);
  const painted = (utility: string, property: string, over: Rgb): Rgb => {
    const colour = parseColour(utilities.get(utility)?.[property] ?? "");
    if (!colour) throw new Error(`${utility} sets no ${property}`);
    return composite(colour, over);
  };
  const canvas = painted("bg-gray-50", "background-color", [0, 0, 0]);

  it("names a scope class and declares the dark variant only if it is dark", () => {
    expect(scope).not.toBe("");
    expect(css.includes("@custom-variant dark")).toBe(declaresDark(css));
    // A dark theme's variant targets its own scope; a light one has no variant to check.
    const variant = new RegExp(`@custom-variant dark[^;]*\\.${escapeRe(scope)}`);
    expect(!declaresDark(css) || variant.test(css)).toBe(true);
  });

  it("scopes every rule under its own class, apart from @custom-variant and one prefers-contrast: more block", () => {
    // An unscoped rule (a bare `.link`) would restyle a consumer's page whatever theme it picked.
    expect(scopingFailures(css)).toEqual([]);
  });

  it("leaves the Tailwind import to the consumer", () => {
    expect(rules).not.toMatch(/@import\s+["']tailwindcss/);
  });

  it("opens with a banner a minifier keeps", () => {
    expect(css).toMatch(/^\/\*! /);
  });

  it("remaps every utility in @slashsuite/ui-react's palette", () => {
    expect(unmappedUtilities(css, palette)).toEqual([]);
  });

  // The native map beside the CSS (`bunx moon run themes:theme-native`, committed) is the same theme for a
  // React Native renderer: current, carrying every rule, and holding every palette utility.
  it("has a current native map that carries every rule and palette utility", () => {
    const id = file.slice(0, -".css".length);
    const { theme, unmapped } = nativeTheme(css, id);
    expect(unmapped).toEqual([]);
    expect(missingFromNative(theme, [...new Set(Object.values(palette).flat())])).toEqual([]);
    expect(read(`${id}.native.json`)).toBe(nativeThemeJson(theme));
    expect(theme.statusBar).toBe(declaresDark(css) ? "light-content" : "dark-content");
  });

  it("paints selected text from its own palette, at AA", () => {
    // Without a `::selection` rule the browser's highlight shows, which no theme chose; the rule
    // covers the scope element and everything in it, opaque, its text at 4.5:1 on its background.
    expect(selectionFailures(css)).toEqual([]);
  });

  it("meets the contrast contract: every pair measured on every surface at WCAG AA", () => {
    // packages/themes-shared/src/contrastRules.ts says which pairs and which bar; a failure names
    // the pair, both colours, the ratio and the bar.
    expect(contrastFailures(css, palette)).toEqual([]);
  });

  it("meets the contracts in its prefers-contrast: more block, if it has one: text at 7:1, edges at 4.5:1", () => {
    // packages/themes-shared/src/highContrast.ts measures the base rules with the block's over them:
    // contrast at the raised bars, distinction, colour vision, and selection at 7:1 if restated.
    expect(highContrastFailures(css, palette)).toEqual([]);
  });

  it("meets the distinction contract: the tones a page must tell apart, told apart", () => {
    // packages/themes-shared/src/distinction.ts says which pairs two colours must read apart as, and
    // by how much in OKLab; a failure names the pair, both colours, the distance and the bar.
    expect(distinctionFailures(css, palette)).toEqual([]);
  });

  it("meets the colour vision contract: status tones stay apart under protanopia, deuteranopia and tritanopia", () => {
    // packages/themes-shared/src/cvd.ts simulates each kind and says which tones must stay 0.04 apart
    // in OKLab; a failure names the kind, the pair, both colours, the distance and the bar.
    expect(cvdFailures(css)).toEqual([]);
  });

  it("owns the page canvas and the type faces", () => {
    // AppShell paints `bg-gray-50` (the palette's canvas role) and sets `font-sans`. Which faces the
    // theme chooses is the theme's own call; that it sets a real stack for each is not.
    expect(rules).toMatch(
      new RegExp(
        `\\.${escapeRe(scope)} \\.bg-gray-50\\s*\\{\\s*background-color:\\s*#[0-9a-f]{6};`,
      ),
    );
    const block =
      new RegExp(`^\\.${escapeRe(scope)}\\s*\\{([^{}]*)\\}`, "m").exec(rules)?.[1] ?? "";
    expect(typeFaceFailures(block)).toEqual([]);
  });

  it("paints a page outside AppShell: the scope's own canvas and ink are the shell's", () => {
    // The scope class sits on `<html>`, where no `.<scope> .<utility>` rule reaches, so the scope
    // block itself paints a bare page (a CenteredLayout sign-in): the canvas `bg-gray-50` paints and
    // the ink `text-slate-900` paints (`--hc-ink`).
    const block =
      new RegExp(`^\\.${escapeRe(scope)}\\s*\\{([^{}]*)\\}`, "m").exec(rules)?.[1] ?? "";
    const own = (property: string) =>
      new RegExp(`(?:^|;|\\s)${property}:\\s*(#[0-9a-f]{6})`).exec(block)?.[1];
    expect(own("background-color")).toBe(
      new RegExp(
        `\\.${escapeRe(scope)} \\.bg-gray-50\\s*\\{\\s*background-color:\\s*(#[0-9a-f]{6});`,
      ).exec(rules)?.[1],
    );
    expect(own("color")).toBe(/--hc-ink:\s*(#[0-9a-f]{6})/.exec(block)?.[1]);
  });

  it("keeps the media scrim dark", () => {
    // Lightbox paints `bg-black/90` over the page; it must stay near-black on a light theme too.
    // Its text and focus ring are measured on it by the contrast contract.
    expect(luminance(painted("bg-black/90", "background-color", canvas))).toBeLessThan(0.05);
  });

  it("exposes the fourteen colours of chrome the kit cannot draw, each the value its utility paints", () => {
    // A map popup or marker reads these with var(--hc-…) (README, "Colours for chrome the kit cannot
    // draw"). Each must equal the hex its utility's rule sets under this scope, so a palette edit
    // that forgets one fails here. The utilities are read by selector; no value or theme is listed.
    // The high-contrast view (the base with the block's rules over them) is held to the same: a
    // block that changes a utility restates its --hc-* value, and the scope rules read in order, so
    // the block's `.<scope> { … }` wins over the base's.
    const scopeRule = new RegExp(`^\\s*\\.${escapeRe(scope)}\\s*\\{([^{}]*)\\}`, "gm");
    const exposedIn = (view: string) =>
      new Map(
        [...strip(view).matchAll(scopeRule)].flatMap((rule) =>
          [...(rule[1] ?? "").matchAll(/--hc-([\w-]+)\s*:\s*([^;]+);/g)].map(
            (match): [string, string] => [match[1] ?? "", (match[2] ?? "").trim().toLowerCase()],
          ),
        ),
      );
    const chrome: Record<string, [utility: string, property: string]> = {
      surface: ["bg-white", "background-color"],
      subtle: ["bg-slate-50", "background-color"],
      line: ["border-slate-200", "border-color"],
      ink: ["text-slate-900", "color"],
      mute: ["text-slate-500", "color"],
      accent: ["text-violet-600", "color"],
      "cat-1": ["text-indigo-600", "color"],
      "cat-2": ["text-orange-600", "color"],
      "cat-3": ["text-teal-600", "color"],
      "cat-4": ["text-pink-600", "color"],
      "cat-5": ["text-lime-600", "color"],
      "cat-6": ["text-fuchsia-600", "color"],
      "cat-7": ["text-rose-600", "color"],
      "cat-8": ["text-yellow-600", "color"],
    };
    const more = highContrastCss(css);
    const { base } = splitContrastBlock(css);
    const views: [string, string][] =
      more === undefined
        ? [["base", base]]
        : [
            ["base", base],
            ["prefers-contrast: more", more],
          ];
    for (const [label, view] of views) {
      const exposed = exposedIn(view);
      const paints = utilitiesOf(view);
      expect([...exposed.keys()].toSorted()).toEqual(Object.keys(chrome).toSorted());
      for (const [name, [utility, property]] of Object.entries(chrome)) {
        const value = paints.get(utility)?.[property] ?? "";
        expect(value, `${label}: ${utility} sets a hex ${property}`).toMatch(/^#[0-9a-f]{6}$/i);
        expect(exposed.get(name), `${label}: --hc-${name} equals ${utility}`).toBe(
          value.toLowerCase(),
        );
      }
    }
  });

  it("keeps the media matte white", () => {
    // Image `mat="white"` paints `bg-white/100` under a QR code, which is scanned off a dark page: it must
    // stay white on a dark theme too, unlike `bg-white`, the surface.
    expect(luminance(painted("bg-white/100", "background-color", canvas))).toBeGreaterThan(0.99);
  });

  it("flattens a plain-disabled solid Button instead of fading it, where it restyles one", () => {
    // Half opacity on a saturated fill is muddy under the label (HC-148). The rule is keyed on the
    // plain-disabled marker, so busy (keeps its colour) and blocked (already flat) are untouched.
    // The fill and the label are checked too: resetting the opacity alone still fades a solid fill.
    const rule = new RegExp(
      `\\.${escapeRe(scope)} \\.disabled\\\\:opacity-50:disabled:is\\(([^)]*)\\)\\s*\\{([^}]*)\\}`,
    ).exec(rules);
    if (rule === null) return;
    expect(rule[1]).toBe(".bg-violet-600, .bg-emerald-600, .bg-red-600");
    expect(rule[2]).toMatch(/opacity:\s*1;/);
    expect(rule[2]).toMatch(/background-color:\s*#[0-9a-f]{6};/);
    expect(rule[2]).toMatch(/(^|[\s;])color:\s*#[0-9a-f]{6};/);
  });
});
