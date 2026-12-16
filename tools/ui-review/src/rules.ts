import { shellUses } from "./sidebar.js";
import type { Context } from "./context.js";
import type { AddedLine } from "./diff.js";
import { importedFromUi, stylingProps } from "./jsx.js";
import { inlineColours, rawElements, styleBlocks, uncommentedLines } from "./markup.js";

export type RuleId =
  | "no-private-shell-rail"
  | "no-forced-sidebar-mode"
  | "no-nested-sidenav"
  | "new-css"
  | "style-block"
  | "raw-colour"
  | "dark-variant"
  | "styling-prop"
  | "duplicate-component"
  | "inline-colour"
  | "raw-element";

export type Finding = { rule: RuleId; path: string; line: number; message: string };

/** A file a pull request touches: the lines it adds and, for the JSX rule, its whole new text. */
export type ReviewFile = {
  path: string;
  isNew: boolean;
  added: readonly AddedLine[];
  content: string | undefined;
};

const CODE = /\.(?:[cm]?[jt]sx?|astro|vue|svelte|html|mdx)$/;
const STYLESHEET = /\.(?:css|scss|sass|less|styl|pcss)$/;
const NOT_APP_CODE = /(?:\.(?:test|spec)\.[cm]?[jt]sx?|\.d\.ts)$/;

const isCode = (path: string) => CODE.test(path) && !NOT_APP_CODE.test(path);
const isStylesheet = (path: string) => STYLESHEET.test(path);

/** The stock colour utilities the palette lint (`scripts/slopRules.ts`) looks for, with their variants. */
const COLOUR =
  /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border|outline|ring|accent|fill|stroke|decoration|divide)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?(?:\/\d+)?(?![\w-])/g;
const ARBITRARY_COLOUR =
  /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border|outline|ring|accent|fill|stroke|decoration|divide)-\[(?:#[0-9a-fA-F]{3,8}|(?:rgb|hsl|oklch|oklab|color)\([^\]]*\))\]/g;
const DARK = /(?<![\w-])dark:[\w[\]-]/;
const STYLESHEET_SETUP = /^\s*(?:$|@(?:import|source|plugin|config)\b|\/\/)/;
const CSS_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/g;
const FUNCTION_DECLARATION =
  /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?|class)\s+([A-Z]\w*)\b/;
const CONST_DECLARATION =
  /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Z]\w*)\b[^=\n]*=\s*(?:async\s*)?(?:\(|function\b|memo\(|forwardRef\(|React\.)/;

const found = (rule: RuleId, file: ReviewFile, line: number, message: string): Finding => ({
  rule,
  path: file.path,
  line,
  message,
});

/** A stylesheet that only wires Tailwind and a theme in (`@import`, `@source`) is the one allowed. */
function newCss(file: ReviewFile): Finding[] {
  const [first] = file.added;
  const uncommented = file.added
    .map((added) => added.text)
    .join("\n")
    .replace(CSS_COMMENT, "");
  const setupOnly = uncommented.split("\n").every((text) => STYLESHEET_SETUP.test(text));
  if (!file.isNew || !isStylesheet(file.path) || first === undefined || setupOnly) return [];
  return [
    found(
      "new-css",
      file,
      first.line,
      "New stylesheet. UISlash apps write no CSS of their own: compose @slashsuite/ui-react parts, and ask uislash for a part or variant that is missing.",
    ),
  ];
}

/** The text a colour rule reads on each added line: in code, comments blanked; a stylesheet as written. */
function textsOf(file: ReviewFile): (added: AddedLine) => string {
  if (!isCode(file.path)) return (added) => added.text;
  const lines = uncommentedLines(file);
  return (added) => lines.get(added.line) ?? added.text;
}

function rawColours(file: ReviewFile, ctx: Context): Finding[] {
  if (!isCode(file.path) && !isStylesheet(file.path)) return [];
  const textOf = textsOf(file);
  return file.added.flatMap((added) => {
    const text = textOf(added);
    const used = [...text.matchAll(COLOUR), ...text.matchAll(ARBITRARY_COLOUR)].map(
      (match) => match[0],
    );
    if (used.length === 0) return [];
    const roles = [...new Set(used.flatMap((utility) => ctx.palette.get(utility) ?? []))];
    const role = roles.length === 0 ? "" : ` (the ${roles.join(", ")} role of the palette)`;
    return [
      found(
        "raw-colour",
        file,
        added.line,
        `Raw colour utility ${used.map((u) => `\`${u}\``).join(", ")}${role}. Colour belongs to the theme and to @slashsuite/ui-react parts; use the part that carries it, or ask uislash for one.`,
      ),
    ];
  });
}

function darkVariants(file: ReviewFile): Finding[] {
  if (!isCode(file.path) && !isStylesheet(file.path)) return [];
  const textOf = textsOf(file);
  return file.added
    .filter((added) => DARK.test(textOf(added)))
    .map((added) =>
      found(
        "dark-variant",
        file,
        added.line,
        "`dark:` variant. A theme decides light or dark; an app never branches on it. Remove the variant.",
      ),
    );
}

function stylingPropsRule(file: ReviewFile): Finding[] {
  if (!isCode(file.path) || file.content === undefined) return [];
  const addedAt = new Set(file.added.map((added) => added.line));
  return stylingProps(file.content)
    .filter((use) => addedAt.has(use.line))
    .map((use) =>
      found(
        "styling-prop",
        file,
        use.line,
        `\`${use.prop}\` on <${use.component}>. @slashsuite/ui-react components take no styling props: compose the parts, or ask uislash for the variant you need.`,
      ),
    );
}

function duplicateMessage(name: string): string {
  return `Local component \`${name}\` has the same name as an @slashsuite/ui-react export. If it does the same job, import the UISlash one, and if that one does not fit, ask uislash for what is missing rather than building a look-alike. If it is a different thing, rename it so it is not mistaken for the UISlash one.`;
}

function duplicateComponents(file: ReviewFile, ctx: Context): Finding[] {
  if (!isCode(file.path)) return [];
  const stem = /([^/]+?)(?:\.[^./]+)$/.exec(file.path)?.[1] ?? "";
  const [first] = file.added;
  const byFile =
    file.isNew && first !== undefined && ctx.components.has(stem) && !file.path.endsWith("index.ts")
      ? [found("duplicate-component", file, first.line, duplicateMessage(stem))]
      : [];
  const imported = importedFromUi(file.content ?? "");
  const byDeclaration = file.added.flatMap((added) => {
    const name = (FUNCTION_DECLARATION.exec(added.text) ?? CONST_DECLARATION.exec(added.text))?.[1];
    return name !== undefined && ctx.components.has(name) && !imported.has(name)
      ? [found("duplicate-component", file, added.line, duplicateMessage(name))]
      : [];
  });
  return [...byFile, ...byDeclaration];
}

const shellRules = {
  rail: [
    "no-private-shell-rail",
    "Use AppShell from @slashsuite/ui-react instead of importing AppShellRail.",
  ],
  mode: [
    "no-forced-sidebar-mode",
    "Use sidebarPreference on @slashsuite/ui-react AppShell instead of forcing its mode.",
  ],
  nested: ["no-nested-sidenav", "Group destinations in one @slashsuite/ui-react AppShell sidenav."],
} as const;

function shellComposition(file: ReviewFile): Finding[] {
  const source = file.content;
  if (
    !source ||
    !isCode(file.path) ||
    !/\.[cm]?[jt]sx?$/.test(file.path) ||
    !source.includes("AppShell")
  )
    return [];
  const added = new Set(file.added.map((a) => a.line));
  return shellUses(source, file.path.endsWith("x")).flatMap(({ kind, at }) => {
    const line = source.slice(0, at).split("\n").length;
    const [rule, message] = shellRules[kind];
    return added.has(line) ? [found(rule, file, line, message)] : [];
  });
}

/** Every layer-1 rule over one file. */
export function reviewFile(file: ReviewFile, ctx: Context): Finding[] {
  return [
    ...shellComposition(file),
    ...newCss(file),
    ...styleBlocks(file, isCode(file.path)),
    ...rawColours(file, ctx),
    ...darkVariants(file),
    ...stylingPropsRule(file),
    ...duplicateComponents(file, ctx),
    ...inlineColours(file, isCode(file.path)),
    ...rawElements(file, isCode(file.path)),
  ];
}
