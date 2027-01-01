/**
 * The decisions `--upload` makes, as pure functions with git and the PixelSlash server injected, so
 * `visual-upload.test.ts` needs neither.
 *
 * An upload never builds or captures main. On a branch it sends the branch alone and the server
 * diffs it against the main build it already holds (the merge-base and up to 200 first-parent
 * ancestors are sent; the server picks the newest accepted `main` build among them). A branch
 * behind origin/main's tip needs no rebase: nothing newer than its merge-base is picked, so its
 * diff shows only its own changes. On a checkout
 * at origin/main's tip it sends that commit as branch `main`, which is the post-merge step that
 * keeps those main builds there.
 */
import { inOrder } from "./inOrder.js";
import { isRecord } from "./visual-index.js";
import { lookupFailure, type LookupMiss, type LookupResult } from "./visual-lookup.js";

/** The command that puts a main build on the server, quoted by every failure that needs one. */
const MAIN_COMMAND = "bunx moon run storybook:visual-upload";

export type UploadState = {
  /** The checked-out branch; empty for a detached HEAD. */
  branch: string;
  head: string;
  /** origin/main's tip. */
  tip: string;
  mergeBase: string;
  dirty: boolean;
};

/** What an upload sends: the branch alone, or this commit as `main`. */
export type UploadMode = "branch" | "main";

/**
 * Which upload this checkout does, or why it cannot. HEAD at origin/main's tip with a clean tree
 * (a detached HEAD counts: the architect runs it in a throwaway worktree) uploads as `main`; any
 * other commit on `main` is refused, since the server would auto-accept it as the baseline. A
 * commit already on origin/main but behind its tip (a detached main checkout that a later push
 * overtook) is refused too: it is not a branch, and main is re-seeded at the tip instead. Any
 * other committed branch uploads, behind origin/main's tip or not.
 */
export function decideUpload(state: UploadState): UploadMode {
  const { branch, head, tip, mergeBase, dirty } = state;
  if (dirty) throw new Error("uncommitted changes: the upload names HEAD; commit first");
  if (head === tip) return "main";
  if (branch === "main")
    throw new Error(
      "on main, but not at origin/main's tip: the server would auto-accept this commit as the " +
        "baseline; check out origin/main's tip (git fetch origin) and re-run",
    );
  if (mergeBase === head)
    throw new Error(
      "this commit is on origin/main, behind its tip: it is not uploaded as a branch; upload " +
        `main from a checkout at origin/main's tip (${MAIN_COMMAND})`,
    );
  return "branch";
}

/** A subproject's recent `main` build shas, or why the server gave none. */
export type MainShas = { kind: "ok"; shas: string[] } | Exclude<LookupResult, { kind: "ok" }>;

/** How a branch upload asks the server what it holds, and git whether a commit is in reach. */
export type BaselineDeps = {
  /**
   * The shas of `subproject`'s recent `main` builds, newest first, or why the server gave none:
   * the subproject is missing (or the token cannot see it), or the server did not answer.
   */
  mainShas: (subproject: string) => Promise<MainShas>;
  /** `git merge-base --is-ancestor sha mergeBase`: a sha the checkout does not have is `false`. */
  isAncestor: (sha: string) => Promise<boolean>;
};

/**
 * The subprojects that hold `main` builds but none at the merge-base or one of its ancestors, the
 * ones that hold no `main` build at all (new: every shot reads as new until main's upload sets
 * the baselines), the ones the server does not have, and the ones it did not answer for.
 */
async function baselineGaps(
  subprojects: string[],
  deps: BaselineDeps,
): Promise<{ missing: string[]; fresh: string[]; misses: LookupMiss[] }> {
  const missing: string[] = [];
  const fresh: string[] = [];
  const misses: LookupMiss[] = [];
  // Order matters: one subproject's lookups at a time, each kept in the order given.
  await inOrder(subprojects, async (subproject) => {
    const result = await deps.mainShas(subproject);
    if (result.kind !== "ok") {
      misses.push({ subproject, result });
      return;
    }
    if (result.shas.length === 0) {
      fresh.push(subproject);
      return;
    }
    if ((await firstAncestor(result.shas, deps.isAncestor)) === undefined) missing.push(subproject);
  });
  return { missing, fresh, misses };
}

/** The first of `shas` that is an ancestor, asked one at a time in order. */
export async function firstAncestor(
  shas: readonly string[],
  isAncestor: BaselineDeps["isAncestor"],
): Promise<string | undefined> {
  const [sha, ...rest] = shas;
  if (sha === undefined) return undefined;
  return (await isAncestor(sha)) ? sha : firstAncestor(rest, isAncestor);
}

/**
 * The failure for `baselineGaps`, or `undefined` when every subproject has its baseline or is new:
 * one line per kind, server failures first, then subprojects the server does not have, then
 * missing baselines. A branch upload with a baseline gap reads "new" on every shot that main
 * already holds, so it stops here, before any capture. `fresh` names the new subprojects.
 */
export async function baselineFailure(
  subprojects: string[],
  deps: BaselineDeps,
): Promise<{ failure: string | undefined; fresh: string[] }> {
  const { missing, fresh, misses } = await baselineGaps(subprojects, deps);
  const lines: string[] = [];
  const lookup = lookupFailure(misses);
  if (lookup !== undefined) lines.push(lookup);
  if (missing.length > 0)
    lines.push(
      `no main build at the merge-base or its ancestors in ${missing.join(", ")}; ` +
        `upload main first: run \`${MAIN_COMMAND}\` on a checkout at origin/main`,
    );
  return { failure: lines.length > 0 ? lines.join("\n") : undefined, fresh };
}

/** How old a baseline may be. CI's browser fonts come from the runner image, which changes weekly. */
const MAX_BASELINE_AGE_MS = 7 * 24 * 60 * 60_000;

/** Whether a baseline made at `baseline` is too old to keep for main's commit at `head` (ISO dates). */
export const isStale = (baseline: string, head: string): boolean =>
  Date.parse(head) - Date.parse(baseline) > MAX_BASELINE_AGE_MS;

/** Statuses of a build the server cannot diff against: it holds no finished shots yet, or none. */
const NO_BASELINE = new Set(["errored", "uploading", "processing"]);

/**
 * The `commit_sha` of each build in a builds listing, in the order given. A build that
 * errored or has not finished is no baseline (the server diffs only against an accepted one), so
 * it does not count.
 */
export function shasOf(listing: unknown): string[] {
  const builds = isRecord(listing) && Array.isArray(listing["builds"]) ? listing["builds"] : [];
  return builds.flatMap((build: unknown) =>
    isRecord(build) &&
    typeof build["commit_sha"] === "string" &&
    !NO_BASELINE.has(text(build["status"]))
      ? [build["commit_sha"]]
      : [],
  );
}

/**
 * A build's counts. `changed` and the rest diff against the branch's previous upload (or main, on a
 * first upload or a main upload); `againstMain` and `toReview` are the server's counts against main,
 * left out when the server sends none (a main upload, an older server, the local compare).
 */
export type Counts = {
  changed: number;
  unchanged: number;
  new: number;
  removed: number;
  againstMain?: { changed: number; new: number };
  unmeasured?: number;
  toReview?: number;
};

/** A build as a builds listing has it, reduced to what the run needs. */
export type BuildState = {
  id: string;
  status: string;
  error: string;
  url: string;
  counts: Counts;
};

const COUNT_KEYS = ["changed", "unchanged", "new", "removed"] as const;

/** The server's `against_main` counts, or `undefined` when it sends none. */
function readAgainstMain(value: unknown): Counts["againstMain"] {
  if (!isRecord(value)) return undefined;
  const { changed, new: added } = value;
  return typeof changed === "number" && typeof added === "number"
    ? { changed, new: added }
    : undefined;
}

/** The four counts of a build's `counts` object, or `undefined` when one is missing. */
function readCounts(counts: unknown): Counts | undefined {
  if (!isRecord(counts)) return undefined;
  const [changed, unchanged, added, removed] = COUNT_KEYS.map((key) => counts[key]);
  if (
    typeof changed !== "number" ||
    typeof unchanged !== "number" ||
    typeof added !== "number" ||
    typeof removed !== "number"
  )
    return undefined;
  const againstMain = readAgainstMain(counts["against_main"]);
  const unmeasured = counts["unmeasured"];
  const toReview = counts["to_review"];
  return {
    changed,
    unchanged,
    new: added,
    removed,
    ...(againstMain === undefined ? {} : { againstMain }),
    ...(typeof unmeasured === "number" ? { unmeasured } : {}),
    ...(typeof toReview === "number" ? { toReview } : {}),
  };
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");

/** Reads the build out of a `{build}` reply; `undefined` when the reply is not one. */
export function readBuild(reply: unknown): BuildState | undefined {
  const build = isRecord(reply) ? reply["build"] : undefined;
  if (!isRecord(build)) return undefined;
  const counts = readCounts(build["counts"]);
  const id = text(build["id"]);
  const status = text(build["status"]);
  if (counts === undefined || id === "" || status === "") return undefined;
  return {
    id,
    status,
    error: text(build["error"]),
    url: text(build["web_url"]),
    counts,
  };
}

/** The build `id` in a builds listing, as `readBuild` reads it. */
export function buildIn(listing: unknown, id: string): BuildState | undefined {
  const builds = isRecord(listing) && Array.isArray(listing["builds"]) ? listing["builds"] : [];
  const entry: unknown = builds.find((build: unknown) => isRecord(build) && build["id"] === id);
  return readBuild({ build: entry });
}

const DIFFED = new Set(["changes", "passed", "failed"]);

/**
 * The server is done diffing: the build reached a status it ends diffing on (like PixelSlash's own
 * `outcomeOf`, a status it does not know is not done). Not `counts.pending`, which counts shots
 * whose review is pending (a finished build has every shot so until a human accepts it), nor a
 * wait for that review.
 */
const isSettled = (build: BuildState): boolean => DIFFED.has(build.status);

export type PollDeps = {
  read: () => Promise<BuildState>;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  timeoutMs: number;
  intervalMs: number;
};

const isCeiling = (build: BuildState) =>
  build.status === "errored" && build.error.startsWith("diff ceiling:");
const STALL_MS = 120_000;

function remaining(build: BuildState): number | undefined {
  if (build.counts.unmeasured !== undefined) return build.counts.unmeasured;
  const left = /\((\d+) left\)/.exec(build.error);
  return left ? Number(left[1]) : undefined;
}

/** A diff ceiling pauses measurement between batches. Only a new low proves progress. */
export async function settle(id: string, deps: PollDeps): Promise<BuildState> {
  const deadline = deps.now() + deps.timeoutMs;
  let stallDeadline: number | undefined;
  let lowest: number | undefined;
  function recordProgress(left: number | undefined, now: number) {
    if (left !== undefined) {
      if (lowest !== undefined && left < lowest) stallDeadline = now + STALL_MS;
      lowest = Math.min(lowest ?? left, left);
    }
  }
  function checkStall(build: BuildState, now: number): number {
    if (!isCeiling(build)) {
      if (stallDeadline !== undefined && now < stallDeadline && build.status === "processing")
        recordProgress(build.counts.unmeasured, now);
      return deadline;
    }
    const left = remaining(build);
    stallDeadline ??= now + STALL_MS;
    if (now >= stallDeadline)
      throw new Error(
        `build ${id} stalled for ${STALL_MS / 1000}s (${left ?? lowest ?? "unknown"} left): ${build.error}`,
      );
    recordProgress(left, now);
    return Math.min(stallDeadline, deadline);
  }
  const poll = async (last?: BuildState): Promise<BuildState> => {
    const build = await deps.read();
    const why = build.error ? `: ${build.error}` : "";
    const ceiling = isCeiling(build);
    if (
      !ceiling &&
      build.status === "errored" &&
      last?.status === "errored" &&
      last.error === build.error
    )
      throw new Error(`build ${id} errored on the server${why}`);
    if (isSettled(build)) return build;
    const now = deps.now();
    if (now >= deadline)
      throw new Error(
        `build ${id} was still ${build.status} after ${Math.round(deps.timeoutMs / 1000)}s${why}`,
      );
    const wake = checkStall(build, now);
    await deps.sleep(Math.min(deps.intervalMs, wake - now));
    return poll(build);
  };
  return poll();
}

/** One group's finished run: its counts, the build's status and where to read it. */
export type GroupResult = { counts: Counts; status?: string; where: string };

const countsLine = (c: Counts): string =>
  `${c.changed} changed, ${c.unchanged} unchanged, ${c.new} new, ${c.removed} removed`;

/**
 * A branch upload's counts are against main, which is what a reviewer reads: the top-level counts
 * diff against the branch's previous upload, so a second upload would show 0 changed.
 */
const againstMainLine = (against: { changed: number; new: number }, toReview: number): string =>
  `against main: ${against.changed} changed, ${against.new} new; ${toReview} to review`;

/** One group's summary line. */
export function uploadSummaryLine(
  slug: string,
  result: GroupResult,
  mode: UploadMode | null,
): string {
  const { counts, status, where } = result;
  if (mode === "branch" && counts.againstMain !== undefined) {
    const parts = [againstMainLine(counts.againstMain, counts.toReview ?? 0)];
    if (status !== undefined && status !== "") parts.push(status);
    return `${slug}: ${[...parts, where].join("; ")}`;
  }
  return `${slug}: ${countsLine(counts)}; ${where}`;
}

/** The total over every group that ran. */
export function uploadTotalLine(results: GroupResult[], mode: UploadMode | null): string {
  if (mode === "branch") {
    let changed = 0;
    let added = 0;
    let toReview = 0;
    for (const { counts } of results) {
      changed += counts.againstMain?.changed ?? 0;
      added += counts.againstMain?.new ?? 0;
      toReview += counts.toReview ?? 0;
    }
    return `total: ${againstMainLine({ changed, new: added }, toReview)}`;
  }
  const total: Counts = { changed: 0, unchanged: 0, new: 0, removed: 0 };
  for (const { counts } of results) {
    total.changed += counts.changed;
    total.unchanged += counts.unchanged;
    total.new += counts.new;
    total.removed += counts.removed;
  }
  return `total: ${countsLine(total)}`;
}

/**
 * The build id `pixelslash upload --bundle` prints (`build: <id> (<sha7> on <branch>)`), or
 * `undefined` when it printed none. A bundle upload writes no `build.json`: it sends the Storybook
 * build as it is, and writing into it would change the next bundle.
 */
export function bundleBuildId(stdout: string): string | undefined {
  return /^build: (\S+) \(/m.exec(stdout)?.[1];
}
