/**
 * The files a change touches, as the visual plan reads them. Two files reach every story, so their
 * own change is read first: the `@slashsuite/ui-react` barrel stands for the modules whose exports
 * it changed, and a new PixelSlash pin in the Visual workflow counts only when PixelSlash's capture
 * code differs between the pins. Anything that cannot be read stays in the list and reaches all.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { barrelChanges, UI_BARREL } from "./import-graph.js";
import { git, log, pixelslashDir, repoRoot } from "./visual-tools.js";

const WORKFLOW = ".github/workflows/visual.yml";
const PIN = /(repository: madangryscientist\/pixelslash\n\s+ref: )([0-9a-f]{40})\n/;

/** The old and new PixelSlash pin, when the pin and comments are all that changed in the workflow. */
export function pinChange(before: string, now: string): [string, string] | undefined {
  const [from, to] = [before, now].map((text) => PIN.exec(text)?.[2]);
  const [old, current] = [before, now].map((text) =>
    text
      .replace(PIN, "$1\n")
      .replaceAll(/^\s*#.*\n/gm, "")
      .trim(),
  );
  return from !== undefined && to !== undefined && old === current ? [from, to] : undefined;
}

// PixelSlash's server, docs and tests, and the engine's upload modules. Capture code imports
// `upload-client.ts`, so it is not one of them.
const NOT_CAPTURE = [
  /^(apps|docs)\//,
  /^packages\/[^/]+\/test\//,
  /\.(test\.ts|md)$/,
  /^packages\/engine\/src\/upload(?!-client\.ts)(-[a-z-]+)?\.ts$/,
];

/** Whether a change to these PixelSlash files can change a screenshot. */
export const changesCapture = (files: string[]) =>
  files.some((path) => !NOT_CAPTURE.some((pattern) => pattern.test(path)));

const lines = (text: string) => text.split("\n").filter(Boolean);

/** The PixelSlash files that differ between two commits. CI's checkout is shallow, so it fetches. */
async function pixelslashDiff(from: string, to: string): Promise<string[]> {
  if ((await git(pixelslashDir, "rev-parse", "--is-shallow-repository")) === "true")
    await git(pixelslashDir, "fetch", "--depth", "1", "origin", from, to);
  return lines(await git(pixelslashDir, "diff", "--name-only", "--no-renames", from, to));
}

const readNow = (path: string) => {
  const file = join(repoRoot, path);
  return existsSync(file) ? readFileSync(file, "utf8") : undefined;
};

/** What a change to `path` since `sha` stands for: `path` itself unless its change says less. */
async function standsFor(path: string, sha: string): Promise<string[]> {
  if (path !== UI_BARREL && path !== WORKFLOW) return [path];
  try {
    const before = await git(repoRoot, "show", `${sha}:${path}`);
    if (path === UI_BARREL) return barrelChanges(before, readNow) ?? [path];
    const pins = pinChange(before, readNow(path) ?? "");
    if (pins === undefined || changesCapture(await pixelslashDiff(...pins))) return [path];
    log("the new PixelSlash pin changes no capture code");
    return [];
  } catch {
    return [path];
  }
}

/** What the working tree changed against `sha`, untracked files included; `undefined` if git fails. */
export async function changedSince(sha: string): Promise<string[] | undefined> {
  try {
    const [tracked, untracked] = await Promise.all([
      git(repoRoot, "diff", "--name-only", "--no-renames", sha),
      git(repoRoot, "ls-files", "--others", "--exclude-standard"),
    ]);
    const files = [...new Set([...lines(tracked), ...lines(untracked)])];
    return [...new Set((await Promise.all(files.map((path) => standsFor(path, sha)))).flat())];
  } catch {
    return undefined;
  }
}
