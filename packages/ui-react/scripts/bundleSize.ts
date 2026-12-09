/**
 * The bundle size check's pure half, run by `bundle-size.ts` and `consumer-types.ts`, tested in
 * `bundleSize.test.ts`. A consumer app bundles each fixture below from the packed tarball, with the
 * react peers external; its gzip size must stay within `tolerance` of the baseline in
 * `bundle-size.json`, so a heavy dependency cannot slip into the package unnoticed.
 */

/** The fixtures, written into the consumer app at run time. Each is bundled on its own. */
export const entries = ["all", "button"] as const;
export type Entry = (typeof entries)[number];

export const fixtures: Record<Entry, string> = {
  // The whole entry, every runtime dependency included.
  all: 'export * from "@slashsuite/ui-react";\n',
  // One component, mounted so it does not tree-shake away.
  button: [
    'import { createRoot } from "react-dom/client";',
    'import { Button } from "@slashsuite/ui-react";',
    "",
    'const root = document.getElementById("root");',
    "if (root) createRoot(root).render(<Button>Save</Button>);",
    "",
  ].join("\n"),
};

/** The react peers: a consumer already ships them, so they would only bury the library's weight. */
export const external = ["react", "react-dom", "react/jsx-runtime", "react-dom/client"];

/** Growth past the baseline that fails, as a fraction. */
export const tolerance = 0.05;

export const updateCommand = "bun scripts/bundle-size.ts --update";

export type Baseline = Partial<Record<string, { gzipBytes: number }>>;
export type Sizes = Record<Entry, number>;

export const ceiling = (baseline: number, tol: number): number => Math.ceil(baseline * (1 + tol));

/** Every entry over its ceiling or with no baseline, one line each. */
export function bundleSizeProblems(sizes: Sizes, baseline: Baseline, tol: number): string[] {
  const percent = Math.round(tol * 100);
  return entries.flatMap((entry) => {
    const recorded = baseline[entry]?.gzipBytes;
    const size = sizes[entry];
    if (recorded === undefined) {
      return [
        `ui-react bundle "${entry}" has no baseline in bundle-size.json: run \`${updateCommand}=${entry}\` in packages/ui-react and commit bundle-size.json.`,
      ];
    }
    const max = ceiling(recorded, tol);
    if (size <= max) return [];
    return [
      `ui-react bundle "${entry}" is ${size} B gzip, over its ceiling of ${max} B (baseline ${recorded} B + ${percent}%). If the rise is intended (a new dependency, a dependency or Bun bump), run \`${updateCommand}=${entry}\` in packages/ui-react and commit bundle-size.json in the same change.`,
    ];
  });
}

/** One line per entry: size, baseline, drift; a shrink says to re-record. */
export function bundleSizeReport(sizes: Sizes, baseline: Baseline): string[] {
  return entries.map((entry) => {
    const recorded = baseline[entry]?.gzipBytes;
    if (recorded === undefined)
      return `bundle-size: ${entry}: ${sizes[entry]} B gzip (no baseline)`;
    const drift = ((sizes[entry] - recorded) / recorded) * 100;
    const note = sizes[entry] < recorded ? " (smaller: re-record to lock in the gain)" : "";
    return `bundle-size: ${entry}: ${sizes[entry]} B gzip, baseline ${recorded} B (${drift >= 0 ? "+" : ""}${drift.toFixed(1)}%)${note}`;
  });
}

/** Packages a lone Button must never pull in: the date picker's and FlowDiagram's dependencies. */
export const buttonForbidden = [
  "react-aria-components",
  "@react-aria/",
  "@react-stately/",
  "@internationalized/",
  "@dagrejs/",
];

/** The bundle's input paths (Bun.build's metafile) that come from a forbidden package. */
export function leakProblems(entry: Entry, inputs: string[], forbidden: string[]): string[] {
  const leaks = [
    ...new Set(forbidden.filter((name) => inputs.some((path) => path.includes(name)))),
  ];
  return leaks.map(
    (name) =>
      `ui-react bundle "${entry}" pulls in ${name}: a component import leaks a heavy dependency.`,
  );
}

/**
 * The entries an `--update` flag re-records: every entry for a bare `--update`, the named ones for
 * `--update=a,b`, none without the flag. Throws on an unknown name.
 */
export function updateEntries(argv: string[]): Entry[] {
  const flag = argv.find((arg) => arg === "--update" || arg.startsWith("--update="));
  if (flag === undefined) return [];
  if (flag === "--update") return [...entries];
  const names = flag.slice("--update=".length).split(",").filter(Boolean);
  const unknown = names.filter((name) => !entries.some((entry) => entry === name));
  if (unknown.length > 0 || names.length === 0) {
    throw new Error(
      `unknown bundle entry: ${unknown.join(", ") || "(none)"}; known: ${entries.join(", ")}`,
    );
  }
  return entries.filter((entry) => names.includes(entry));
}

/** The baseline with the named entries re-recorded and the rest left as they were. */
export function updatedBaseline(baseline: Baseline, sizes: Sizes, update: Entry[]): Baseline {
  const next: Baseline = { ...baseline };
  for (const entry of update) next[entry] = { gzipBytes: sizes[entry] };
  return Object.fromEntries(
    Object.keys(next)
      .toSorted()
      .map((key) => [key, next[key]]),
  );
}
