/**
 * The packed consumer app that `pack-check` checks the tarball in: packs `ui-react` once (the build
 * must already have run), installs the tarball plus react and its types into a throwaway app in the
 * temp dir under bun's isolated linker with the global store, and hands the app to a check. The
 * runtime dependencies resolve from the published ranges, as a consumer gets them. Used by
 * `consumer-types.ts` (types and bundle size) and `bundle-size.ts` (re-recording the baseline).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  type Baseline,
  bundleSizeProblems,
  bundleSizeReport,
  buttonForbidden,
  type Entry,
  external,
  fixtures,
  leakProblems,
  type Sizes,
  tolerance,
} from "./bundleSize";

export const root = resolve(import.meta.dirname, "..");
export const baselineFile = join(root, "bundle-size.json");
type Manifest = { name: string; version: string; devDependencies: Record<string, string> };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** ui-react's package.json, as far as this script reads it. */
function isManifest(value: unknown): value is Manifest {
  if (!isRecord(value)) return false;
  const dev = value["devDependencies"];
  return (
    typeof value["name"] === "string" &&
    typeof value["version"] === "string" &&
    isRecord(dev) &&
    Object.values(dev).every((range) => typeof range === "string")
  );
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

export function run(cmd: string[], cwd: string): void {
  const result = Bun.spawnSync(cmd, { cwd, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) {
    throw new Error(
      `${cmd.join(" ")} failed in ${cwd}\n${result.stdout.toString()}${result.stderr.toString()}`,
    );
  }
}

/** Packs and installs once, runs `check` in the app, and always removes the app. */
export async function withPackedConsumer(
  check: (app: string) => Promise<void> | void,
): Promise<void> {
  const pkg = readJson(join(root, "package.json"));
  if (!isManifest(pkg)) {
    throw new Error("packages/ui-react/package.json has no name, version or devDependencies");
  }
  if (!existsSync(join(root, "dist", "index.d.ts"))) {
    throw new Error("packages/ui-react/dist is missing: run `bunx moon run ui-react:build` first");
  }
  // One dir per checkout, so concurrent worktrees do not collide and the bun global store, which
  // keys its links on the tarball path, does not grow a new entry per run.
  const app = join(
    tmpdir(),
    `slashsuite-ui-react-consumer-${createHash("sha1").update(root).digest("hex").slice(0, 8)}`,
  );
  rmSync(app, { recursive: true, force: true });
  mkdirSync(join(app, "src"), { recursive: true });
  try {
    // --ignore-scripts: `prepack` would rebuild dist, which the caller (moon) has just built.
    run(["npm", "pack", "--ignore-scripts", "--pack-destination", app], root);
    const tarball = join(app, `${pkg.name.slice(1).replace("/", "-")}-${pkg.version}.tgz`);
    writeFileSync(
      join(app, "package.json"),
      JSON.stringify({
        name: "consumer",
        private: true,
        type: "module",
        dependencies: {
          "@slashsuite/ui-react": `file:${tarball}`,
          react: pkg.devDependencies["react"],
          "react-dom": pkg.devDependencies["react-dom"],
          "@types/react": pkg.devDependencies["@types/react"],
          "@types/react-dom": pkg.devDependencies["@types/react-dom"],
        },
      }),
    );
    writeFileSync(join(app, "bunfig.toml"), '[install]\nlinker = "isolated"\nglobalStore = true\n');
    run(["bun", "install", "--prefer-offline"], app);
    // A stale tarball (another version in the store) would measure the wrong code.
    const installed = readJson(
      join(app, "node_modules", "@slashsuite", "ui-react", "package.json"),
    );
    const version = isRecord(installed) ? installed["version"] : undefined;
    if (version !== pkg.version) {
      throw new Error(`the consumer app installed ui-react ${String(version)}, not ${pkg.version}`);
    }
    await check(app);
  } finally {
    rmSync(app, { recursive: true, force: true });
  }
}

export type Measured = { sizes: Sizes; problems: string[] };

/** Bundles one fixture in the app and gzips its output at level 9. */
async function measure(app: string, entry: Entry): Promise<{ bytes: number; problems: string[] }> {
  const source = join(app, "src", `bundle-${entry}.tsx`);
  writeFileSync(source, fixtures[entry]);
  const result = await Bun.build({
    entrypoints: [source],
    minify: true,
    target: "browser",
    external,
    metafile: true,
  });
  if (!result.success) {
    throw new Error(`bundling "${entry}" failed:\n${result.logs.map(String).join("\n")}`);
  }
  const outputs = await Promise.all(
    result.outputs
      .filter((output) => output.path.endsWith(".js"))
      .map((output) => output.arrayBuffer()),
  );
  const bytes = outputs.reduce(
    (sum, buffer) => sum + Bun.gzipSync(new Uint8Array(buffer), { level: 9 }).byteLength,
    0,
  );
  if (entry !== "button") return { bytes, problems: [] };
  const inputs = Object.keys(result.metafile?.inputs ?? {});
  if (inputs.length === 0) throw new Error('bundling "button" gave no metafile inputs');
  return { bytes, problems: leakProblems(entry, inputs, buttonForbidden) };
}

/** Bundles each fixture on its own, so shared code is not split into a common chunk. */
export async function measureBundles(app: string): Promise<Measured> {
  const [all, button] = await Promise.all([measure(app, "all"), measure(app, "button")]);
  return {
    sizes: { all: all.bytes, button: button.bytes },
    problems: [...all.problems, ...button.problems],
  };
}

const isBaseline = (value: unknown): value is Baseline =>
  isRecord(value) &&
  Object.values(value).every((entry) => isRecord(entry) && typeof entry["gzipBytes"] === "number");

export function readBaseline(): Baseline {
  if (!existsSync(baselineFile)) return {};
  const value: unknown = JSON.parse(readFileSync(baselineFile, "utf8"));
  if (!isBaseline(value)) throw new Error("bundle-size.json is not a map of { gzipBytes } entries");
  return value;
}

/** Prints the size table and throws one error listing every problem. */
export function checkBundles(measured: Measured): void {
  const baseline = readBaseline();
  for (const line of bundleSizeReport(measured.sizes, baseline)) process.stdout.write(`${line}\n`);
  const problems = [
    ...measured.problems,
    ...bundleSizeProblems(measured.sizes, baseline, tolerance),
  ];
  if (problems.length > 0) throw new Error(`bundle size check failed:\n${problems.join("\n")}`);
}
