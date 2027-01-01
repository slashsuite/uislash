/**
 * Main's baseline made from the build its pull request already passed. A squash merge onto an
 * unmoved main has the same files as the pull request's head, so capturing it again shows nothing
 * new.
 */
import { PIXELSLASH_PROJECT } from "./visual-lookup.js";
import { VisualError, git, log, pixelslashCli, repoRoot, run } from "./visual-tools.js";
import { tokenPathFlags } from "./visual-remote.js";
import { phase } from "./visual-timing.js";
import { isStale } from "./visual-upload.js";

/** The pull request a squash merge names at the end of its subject, as `fix(ui): a thing (#12)`. */
const pullOf = (subject: string): string | undefined => /\(#(\d+)\)$/.exec(subject)?.[1];

/** Runs git in the checkout, and returns what it printed. */
type Git = (...args: string[]) => Promise<string>;

/**
 * The head of the pull request `HEAD` merged, when it holds the same files and is not too old to
 * be a baseline, or why there is none to reuse. GitHub keeps `refs/pull/<n>/head` after the branch
 * is deleted.
 */
export async function mergedHead(read: Git): Promise<{ head: string } | { why: string }> {
  const pull = pullOf(await read("show", "-s", "--format=%s", "HEAD"));
  if (pull === undefined) return { why: "this commit names no pull request" };
  await read("fetch", "--quiet", "origin", `refs/pull/${pull}/head`);
  const head = await read("rev-parse", "FETCH_HEAD");
  const [files, headFiles, date, headDate] = await Promise.all([
    read("rev-parse", "HEAD^{tree}"),
    read("rev-parse", `${head}^{tree}`),
    read("show", "-s", "--format=%cI", "HEAD"),
    read("show", "-s", "--format=%cI", head),
  ]);
  if (files !== headFiles) return { why: `this commit's files differ from #${pull}'s` };
  if (isStale(headDate, date)) return { why: `#${pull}'s head is over 7 days old` };
  return { head };
}

/** `step`, or `undefined` after logging why it failed: a capture can always take its place. */
async function attempt<T>(step: () => Promise<T>): Promise<T | undefined> {
  try {
    return await step();
  } catch (error) {
    if (!(error instanceof VisualError)) throw error;
    log(error.message);
    return undefined;
  }
}

async function findHead(): Promise<string | undefined> {
  const found = await attempt(() => mergedHead((...args) => git(repoRoot, ...args)));
  if (found === undefined) return undefined;
  if ("head" in found) return found.head;
  log(`no pull request build to reuse: ${found.why}`);
  return undefined;
}

let headOnce: Promise<string | undefined> | undefined;

/**
 * Makes the subproject's `main` build from its pull request's passed one, sending no shot. `false`
 * when there is none to reuse (the pull request did not reach the group, say), so the caller
 * captures it.
 */
export async function reuseBuild(subproject: string): Promise<boolean> {
  headOnce ??= findHead();
  const head = await headOnce;
  if (head === undefined) return false;
  const cmd = ["bun", pixelslashCli, "upload", "--reuse", head, "--branch", "main"];
  const target = ["--project", PIXELSLASH_PROJECT, "--subproject", subproject];
  const done = await attempt(async () => {
    await phase(subproject, "reuse", () => run([...cmd, ...target, ...tokenPathFlags()], repoRoot));
    return true;
  });
  return done ?? false;
}
