import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(import.meta.dirname, "..", path), "utf8");

type Step = {
  name?: string;
  run?: string;
  uses?: string;
  "working-directory"?: string;
  "continue-on-error"?: boolean;
};
type Job = { steps: Step[]; if?: string; "continue-on-error"?: boolean };

function workflow<K extends string>(file: string, job: K) {
  const data = Bun.YAML.parse(read(`.github/workflows/${file}.yml`)) as {
    on: unknown;
    permissions: unknown;
    jobs: Record<K, Job>;
  };
  return { ...data, job: data.jobs[job] };
}

const ci = workflow("ci", "gate");
const audit = workflow("audit", "audit");
const local = JSON.parse(read("gate.json")) as Job;
const install = "bun install --frozen-lockfile";
const tests = "bunx moon run --concurrency 3 :typecheck :lint :test :build :pack-check";
const report = "bun run audit";

// The cache write check only runs on pushes to main. Setup actions have no shell command.
function commands(job: Job) {
  return job.steps.filter(
    (step): step is Step & { run: string } =>
      step.run !== undefined && step.name !== "Check main can write the remote cache",
  );
}

test("gate.json runs what CI's gate job runs, in the same order", () => {
  const steps = commands(ci.job);
  for (const step of steps) expect(step["working-directory"]).toBeUndefined();
  expect(local.steps.map((s) => s.run)).toEqual(steps.map((s) => s.run.trim()));
});

// Stub shell exits only. GitHub delivers events and evaluates the main branch guard.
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
    expect(commands(job).map((s) => s.run.trim())).toEqual([
      install,
      tests,
      "git diff --exit-code packages/ui-react/docs",
      "bun run format:check",
      "bunx knip",
    ]);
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
