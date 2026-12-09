import { readFileSync } from "node:fs";
import { chartCvdWarnings } from "../../../packages/themes-shared/src/cvd.js";
import { readPalette, statusWarnings, themeFailures } from "./build.js";

/**
 * `bun tools/theme-builder/src/check.ts <file.css>...`: measures theme files kept anywhere, inside
 * this repo or outside it, against the contracts every theme in themes/ meets. It writes nothing.
 * Each failure goes to stderr as `<path>: <failure>`, each status distance and each chart pair that collapses under a colour vision simulation as a warning, and a
 * passing file prints `<path>: passes`. Exits 1 when any file fails, 2 on no file or one it cannot
 * read, else 0.
 */
const out = (line: string): void => void process.stdout.write(`${line}\n`);
const err = (line: string): void => void process.stderr.write(`${line}\n`);
const message = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const paths = process.argv.slice(2);
if (paths.length === 0) {
  err("usage: bun tools/theme-builder/src/check.ts <file.css>...");
  process.exit(2);
}

const read = paths.map((path) => {
  try {
    return { path, css: readFileSync(path, "utf8") };
  } catch (error) {
    err(`${path}: cannot read: ${message(error)}`);
    return { path, css: undefined };
  }
});
if (read.some(({ css }) => css === undefined)) process.exit(2);

const palette = readPalette();
let failed = false;
for (const { path, css = "" } of read) {
  let failures: string[];
  let warnings: string[] = [];
  try {
    failures = themeFailures(css, palette);
    warnings = [
      ...statusWarnings(css).map((w) => `status, ${w}`),
      ...chartCvdWarnings(css, palette).map((w) => `chart, ${w}`),
    ];
  } catch (error) {
    failures = [message(error)];
  }
  for (const warning of warnings) err(`${path}: warning: ${warning}`);
  for (const failure of failures) err(`${path}: ${failure}`);
  if (failures.length > 0) failed = true;
  else out(`${path}: passes`);
}
process.exit(failed ? 1 : 0);
