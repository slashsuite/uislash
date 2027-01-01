/**
 * What an upload sends: which groups a branch's change reaches, and which groups main changed since
 * their baselines. An upload takes a group whole or not at all. Pure, like `visual-plan.ts`, whose
 * plan it builds on.
 */
import { referenceOf } from "./theme-reach.js";
import {
  capturesOf,
  list,
  planCapture,
  type Group,
  type GroupPick,
  type Grouping,
  type Plan,
  type PlanInput,
  type Repo,
} from "./visual-plan.js";
import type { UploadMode } from "./visual-upload.js";

/**
 * An upload's plan: the groups `plan` reached, each one whole (every story in the reference theme,
 * the Gallery sections in every other), and the rest skipped. The server reads a story missing from
 * a build as removed, so a group it is sent is never partial; a group it is sent nothing for has no
 * build on the commit, and the project's status counts only the groups that have one.
 */
function wholeGroups(plan: Plan, themes: string[]): Plan {
  if (plan.all) return plan;
  const reference = referenceOf(themes);
  return {
    ...plan,
    picked: plan.picked.map((group) => ({
      ...capturesOf(group, group.files, reference, themes.slice(1)),
      why: group.why,
    })),
  };
}

/**
 * What main changed since a group's newest baseline. `files` is `undefined` when the group is sent
 * whatever changed, and `why` then says why.
 */
export type Since = { files: string[] | undefined; why: string };

/**
 * Files that reach no story but change what a baseline holds: the workflow pins the browser CI
 * captures with, and the docs sections say which group a story file is in.
 */
const RESEEDS = /^(\.github\/workflows\/visual\.yml$|packages\/ui-react\/docs\/components\/)/;

/**
 * What main sends: each group a change since its own newest baseline reaches, whole. The diff starts
 * at that baseline and not at the previous commit, so a run that failed or was cancelled leaves its
 * groups for the next one. A group in no `since` entry has no baseline and is sent.
 */
function mainPlan(repo: Repo, grouping: Grouping, since: Map<string, Since>): Plan {
  // Groups seeded by the same run share one `files` array, and so one plan.
  const plans = new Map<string[], Plan>();
  const planOf = (files: string[]) => {
    const plan =
      plans.get(files) ??
      planCapture({ repo, grouping, changed: files, everything: false }, { overviewAlways: false });
    plans.set(files, plan);
    return plan;
  };
  const whyOf = (slug: string): string[] | undefined => {
    const { files, why } = since.get(slug) ?? { files: undefined, why: "it has no baseline yet" };
    if (files === undefined) return [why];
    const reseed = files.find((path) => RESEEDS.test(path));
    if (reseed !== undefined) return [`${reseed} changes what every baseline holds`];
    const plan = planOf(files);
    if (plan.all) return [list(plan.notes)];
    return plan.picked.find((group) => group.slug === slug)?.why;
  };
  const picked: GroupPick[] = [];
  const skipped: Group[] = [];
  for (const group of grouping.groups) {
    const why = whyOf(group.slug);
    if (why === undefined) skipped.push(group);
    else
      picked.push({
        ...capturesOf(group, group.files, referenceOf(repo.themes), repo.themes.slice(1)),
        why,
      });
  }
  return {
    all: skipped.length === 0,
    notes: ["main uploads each group changed since its newest baseline"],
    picked,
    skipped,
  };
}

/**
 * What an upload sends. Main sends each group changed since its newest baseline (`mainPlan`), or
 * every group with `everything`. PixelSlash diffs a branch against the newest main build at or
 * before its merge-base, so a group main skipped keeps its older baseline. A branch sends
 * each group the change reaches, whole, and nothing for the rest: the server reads a story missing
 * from a build as removed, but a subproject with no build on the commit as not run, and the
 * project's status counts only the subprojects that have one. Overview is one of those groups on a
 * branch, not always sent: it is the slowest to render (its All themes sections draw every theme),
 * and a change that reaches none of its stories and no theme cannot change it. A local compare
 * (`mode` null) takes what `planCapture` picks, Overview always.
 */
export function uploadPlan(
  mode: UploadMode | null,
  input: PlanInput,
  since = new Map<string, Since>(),
): Plan {
  if (mode === "main" && !input.everything) return mainPlan(input.repo, input.grouping, since);
  const plan = planCapture(input, { overviewAlways: mode !== "branch" });
  return mode === "branch" ? wholeGroups(plan, input.repo.themes) : plan;
}
