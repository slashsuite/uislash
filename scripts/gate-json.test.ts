import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(import.meta.dirname, "..", path), "utf8");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown) {
  if (!isRecord(value)) throw new Error("Expected a mapping");
  return value;
}

function parseJob(value: unknown) {
  const job = record(value);
  if (!Array.isArray(job.steps)) throw new Error("Expected job steps");
  return {
    steps: job.steps.map(record),
    strategy: job.strategy,
    needs: job.needs,
    if: job.if,
    "continue-on-error": job["continue-on-error"],
  };
}

type Job = ReturnType<typeof parseJob>;

function workflow(file: string, job: string) {
  const data = record(Bun.YAML.parse(read(`.github/workflows/${file}.yml`)));
  return { on: data.on, permissions: data.permissions, job: parseJob(record(data.jobs)[job]) };
}

const ci = workflow("ci", "gate");
const audit = workflow("audit", "audit");
const local = parseJob(JSON.parse(read("gate.json")));
const install = "bun install --frozen-lockfile";
const tests = "bunx moon run --concurrency 3 :typecheck :lint :test :build :pack-check";
const report = "bun run audit";

// The cache write check only runs on pushes to main. Setup actions have no shell command.
function commands(job: Job) {
  return job.steps.filter(
    (step): step is Record<string, unknown> & { run: string } =>
      typeof step.run === "string" && step.name !== "Check main can write the remote cache",
  );
}

test("gate.json runs what CI's gate job runs, in the same order", () => {
  const steps = commands(ci.job);
  for (const step of steps) expect(step["working-directory"]).toBeUndefined();
  expect(local.steps.map((s) => s.run)).toEqual(steps.map((s) => s.run.trim()));
});

// Stub shell exits and literal continue-on-error flags only. GitHub delivers events and evaluates the main branch guard.
function run(job: Job, exits: Record<string, number>) {
  for (const step of commands(job)) {
    const exit = exits[step.run.trim()] ?? 0;
    if (exit && !step["continue-on-error"]) return job["continue-on-error"] ? 0 : exit;
  }
  return 0;
}

for (const [name, job] of [
  ["pull request", ci.job],
  ["local", local],
] as const) {
  test(`${name} gate excludes audit and blocks on install or test failure`, () => {
    expect(job.if).toBeUndefined();
    for (const step of commands(job)) {
      expect(step.if).toBeUndefined();
      expect(step.run).not.toMatch(/\bbun (?:run )?audit\b/);
    }
    expect(run(job, { [report]: 1 })).toBe(0);
    expect(run(job, { [install]: 2 })).toBe(2);
    expect(run(job, { [tests]: 3 })).toBe(3);
  });
}

test("daily and manual audit on main reports failures", () => {
  expect(audit.on).toEqual({ schedule: [{ cron: "37 5 * * *" }], workflow_dispatch: null });
  expect(audit.permissions).toEqual({ contents: "read" });
  expect(audit.job.if).toBe("github.ref == 'refs/heads/main'");
  expect(audit.job.steps).toEqual([
    ...ci.job.steps.filter((s) => s.uses),
    { run: install },
    { name: "audit", run: report },
  ]);
  expect(run(audit.job, {})).toBe(0);
  expect(run(audit.job, { [install]: 2 })).toBe(2);
  expect(run(audit.job, { [report]: 1 })).toBe(1);
});

test("one independent e2e job runs the full suite and propagates failures", () => {
  const { job } = workflow("ci", "e2e");
  const command = "bunx moon run storybook:e2e";
  expect(job.strategy).toBeUndefined();
  expect(job.needs).toBeUndefined();
  expect(job.if).toBeUndefined();
  expect(commands(job).filter((step) => step.run.includes("storybook:e2e"))).toEqual([
    { run: command },
  ]);
  expect(run(job, { [install]: 2 })).toBe(2);
  expect(run(job, { [command]: 3 })).toBe(3);
});
