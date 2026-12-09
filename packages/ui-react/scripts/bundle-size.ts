/**
 * Re-records `bundle-size.json` from the packed tarball: `--update` every entry, `--update=button`
 * only the named ones, so other drift is not reset. Without a flag it checks, as pack-check does.
 * Commit the JSON diff with the change that moved the size.
 */
import { writeFileSync } from "node:fs";
import { updatedBaseline, updateEntries } from "./bundleSize";
import {
  baselineFile,
  checkBundles,
  measureBundles,
  readBaseline,
  withPackedConsumer,
} from "./packedConsumer";

const update = updateEntries(Bun.argv.slice(2));

await withPackedConsumer(async (app) => {
  const measured = await measureBundles(app);
  if (update.length === 0) {
    checkBundles(measured);
    return;
  }
  if (measured.problems.length > 0) throw new Error(measured.problems.join("\n"));
  const next = updatedBaseline(readBaseline(), measured.sizes, update);
  writeFileSync(baselineFile, `${JSON.stringify(next, null, 2)}\n`);
  process.stdout.write(`bundle-size: re-recorded ${update.join(", ")} in bundle-size.json\n`);
});
