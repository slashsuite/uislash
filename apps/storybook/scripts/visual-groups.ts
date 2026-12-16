import { spawnSync } from "node:child_process";
import { pickGroups, readPlan, savedPlanFrom } from "./visual-args.js";
import { git, repoRoot, stepFailure, VisualError } from "./visual-tools.js";

const visual = ["bunx", "moon", "run", "storybook:visual", "--"];

function execute(argv: string[]): number {
  const [command, ...args] = argv;
  if (!command) throw new VisualError("missing executable");
  const result = spawnSync(command, args, { cwd: repoRoot, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.signal) throw new VisualError(stepFailure(command, repoRoot, result.signal));
  return result.status ?? 1;
}

export async function runGroups(
  prefix: string[],
  run = execute,
  load = readPlan,
  head = () => git(repoRoot, "rev-parse", "HEAD"),
): Promise<number> {
  function step(label: string, argv: string[]) {
    try {
      const status = run(argv);
      if (status !== 0) console.error(`visual: ${label} exited with status ${status}`);
      return status;
    } catch (error) {
      throw new VisualError(`${label}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const status = step("plan", [...visual, "--all", "--plan-only"]);
  if (status) return status;
  const plan = savedPlanFrom(load());
  const groups = pickGroups(plan, {
    upload: false,
    all: true,
    head: await head(),
    slugs: plan.groups.map((g) => g.slug),
  });
  if (!groups.length) throw new VisualError("expected a full plan with at least one group");
  for (const { slug } of groups) {
    const code = step(slug, [...prefix, ...visual, "--all", "--group", slug]);
    if (code) return code;
  }
  return step("summary", [...visual, "--summary-only"]);
}

if (import.meta.main) {
  try {
    // Bun consumes the separator after the script name. Keep every subsequent token.
    process.exitCode = await runGroups(process.argv.slice(2));
  } catch (error) {
    console.error(`visual: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
