/**
 * One table of cases both copies of `splitContrastBlock` are tested against (core's for the native
 * maps, themes-shared's for the contracts), so the two cannot drift apart.
 */
export type ContrastBlockCase = {
  name: string;
  css: string;
  base: string;
  more: string | undefined;
  problems: number;
};

export const CONTRAST_BLOCK_CASES: readonly ContrastBlockCase[] = [
  {
    name: "plain",
    css: ".a {\n  color: #111111;\n}\n@media (prefers-contrast: more) {\n  .a .x { color: #000000; }\n}\n.a .y { color: #222222; }\n",
    base: ".a {\n  color: #111111;\n}\n\n.a .y { color: #222222; }\n",
    more: "\n  .a .x { color: #000000; }\n",
    problems: 0,
  },
  {
    name: "minified",
    css: "@custom-variant dark (&:where(.a, .a *));.a{color:#111}@media (prefers-contrast:more){.a .x{color:#000}}",
    base: "@custom-variant dark (&:where(.a, .a *));.a{color:#111}",
    more: ".a .x{color:#000}",
    problems: 0,
  },
  {
    name: "none",
    css: ".a{color:#111}.a .x{color:#222}",
    base: ".a{color:#111}.a .x{color:#222}",
    more: undefined,
    problems: 0,
  },
  {
    name: "a brace in a comment or a string",
    css: '.a{color:#111}/* } { */@media (prefers-contrast: more){.a .x{content:"}"}}',
    base: ".a{color:#111}/* } { */",
    more: '.a .x{content:"}"}',
    problems: 0,
  },
  {
    name: "nested",
    css: ".a{}@media (prefers-contrast: more){@media (min-width: 1px){.a .x{color:#000}}}",
    base: ".a{}",
    more: "@media (min-width: 1px){.a .x{color:#000}}",
    problems: 1,
  },
  {
    name: "another media query",
    css: ".a{}@media (min-width: 1px){.a .x{color:#000}}",
    base: ".a{}",
    more: undefined,
    problems: 1,
  },
  {
    name: "two blocks",
    css: ".a{}@media (prefers-contrast: more){.a .x{color:#000}}@media (prefers-contrast: more){.a .y{color:#000}}",
    base: ".a{}",
    more: ".a .x{color:#000}",
    problems: 1,
  },
];
