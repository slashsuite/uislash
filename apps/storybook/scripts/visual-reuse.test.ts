import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mergedHead } from "./visual-reuse.js";

let root: string;
let origin: string;
let clone: string;

const git = (cwd: string, args: string[], date = "2027-01-02T10:00:00Z") =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  }).trim();

function commit(content: string, subject: string, date?: string) {
  writeFileSync(join(origin, "a.txt"), content);
  git(origin, ["add", "a.txt"]);
  git(origin, ["commit", "-q", "-m", subject], date);
  return git(origin, ["rev-parse", "HEAD"]);
}

/** Pull request 7, whose branch is deleted: GitHub keeps only its `refs/pull/7/head`. */
function pullRequest(content: string, date?: string) {
  git(origin, ["switch", "-q", "-c", "work"]);
  const head = commit(content, "wip", date);
  git(origin, ["update-ref", "refs/pull/7/head", head]);
  git(origin, ["switch", "-q", "main"]);
  git(origin, ["branch", "-q", "-D", "work"]);
  return head;
}

const inClone = (...args: string[]) => Promise.resolve(git(clone, args));

/** Main's checkout after `content` is merged with `subject`. */
function merge(content: string, subject: string) {
  commit(content, subject);
  git(root, ["clone", "-q", origin, clone]);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "visual-reuse-"));
  origin = join(root, "origin");
  clone = join(root, "clone");
  git(root, ["init", "-q", "-b", "main", origin]);
  commit("one", "first");
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("mergedHead", () => {
  it("finds the pull request's head when the merge has the same files", async () => {
    const head = pullRequest("two");
    merge("two", "fix(ui): a thing (#7)");
    expect(await mergedHead(inClone)).toEqual({ head });
  });

  it("finds none when main moved under the pull request", async () => {
    pullRequest("two");
    merge("three", "fix(ui): a thing (#7)");
    expect(await mergedHead(inClone)).toEqual({ why: "this commit's files differ from #7's" });
  });

  it("finds none when the pull request's head is too old to be a baseline", async () => {
    pullRequest("two", "2026-12-20T10:00:00Z");
    merge("two", "fix(ui): a thing (#7)");
    expect(await mergedHead(inClone)).toEqual({ why: "#7's head is over 7 days old" });
  });

  it("finds none when the subject does not end with a pull request", async () => {
    merge("two", 'chore(release): 1.2.0, after "a thing (#7)"');
    expect(await mergedHead(inClone)).toEqual({ why: "this commit names no pull request" });
  });
});
