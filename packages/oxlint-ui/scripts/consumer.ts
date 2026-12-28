/**
 * Consumer check: the published tarball works where a consumer installs it. Packs the package
 * (its `prepack` writes `ui-react.json` first), installs the tarball and its exact peer into a
 * throwaway app in the temp dir (bun's isolated linker with the global store, where the package's
 * config, plugin and data live outside the app), and runs the app's own oxlint with a config that
 * extends the package's. One bad component must be reported by the plugin, which proves the
 * config's `jsPlugins` resolve from the installed package and the plugin finds its data; the same
 * code in a test file must not be. Built as `packages/oxlint-testing/scripts/consumer.ts` builds
 * its app. Run by `pack-check`.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

type Manifest = { name: string; version: string; peerDependencies: Record<string, string> };
type Diagnostic = { code: string; filename: string };

/** `value[key]` when `value` is an object, `undefined` otherwise. */
function field(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  const fields: Map<string, unknown> = new Map(Object.entries(value));
  return fields.get(key);
}

const isStringTable = (value: unknown): value is Record<string, string> =>
  typeof value === "object" &&
  value !== null &&
  Object.values(value).every((item) => typeof item === "string");

function isManifest(value: unknown): value is Manifest {
  return (
    typeof field(value, "name") === "string" &&
    typeof field(value, "version") === "string" &&
    isStringTable(field(value, "peerDependencies"))
  );
}

const isDiagnostic = (value: unknown): value is Diagnostic =>
  typeof field(value, "code") === "string" && typeof field(value, "filename") === "string";

/** The diagnostics of oxlint's JSON report; throws when `out` is not one. */
function diagnosticsOf(out: string): Diagnostic[] {
  const report: unknown = JSON.parse(out);
  const diagnostics = field(report, "diagnostics");
  if (!Array.isArray(diagnostics) || !diagnostics.every(isDiagnostic)) {
    throw new Error(`the installed oxlint printed a report this check cannot read:\n${out}`);
  }
  return diagnostics;
}

const root = resolve(import.meta.dirname, "..");
const manifest: unknown = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
if (!isManifest(manifest))
  throw new Error(`${join(root, "package.json")} lacks name, version or peerDependencies`);
const pkg = manifest;

// One dir per checkout, so concurrent worktrees do not collide.
const app = join(
  tmpdir(),
  `slashsuite-oxlint-ui-consumer-${createHash("sha1").update(root).digest("hex").slice(0, 8)}`,
);
rmSync(app, { recursive: true, force: true });
mkdirSync(join(app, "src"), { recursive: true });

function run(cmd: string[], cwd: string): { code: number; out: string; err: string } {
  const result = Bun.spawnSync(cmd, { cwd, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode === null || result.signalCode) {
    throw new Error(
      `${cmd.join(" ")} terminated without an exit code (${result.signalCode ?? "unknown signal"})`,
    );
  }
  return { code: result.exitCode, out: result.stdout.toString(), err: result.stderr.toString() };
}

function mustRun(cmd: string[], cwd: string): void {
  const { code, out, err } = run(cmd, cwd);
  if (code !== 0) throw new Error(`${cmd.join(" ")} failed in ${cwd}\n${out}${err}`);
}

const BAD = [
  "export function Save() {",
  '  return <button className="bg-red-500">Save</button>;',
  "}",
  "",
].join("\n");

try {
  mustRun(["npm", "pack", "--pack-destination", app], root);
  const tarball = join(app, `${pkg.name.slice(1).replace("/", "-")}-${pkg.version}.tgz`);

  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({
      name: "consumer",
      private: true,
      type: "module",
      devDependencies: { "@slashsuite/oxlint-ui": `file:${tarball}`, ...pkg.peerDependencies },
    }),
  );
  writeFileSync(join(app, "bunfig.toml"), '[install]\nlinker = "isolated"\nglobalStore = true\n');
  writeFileSync(
    join(app, ".oxlintrc.json"),
    JSON.stringify({ extends: ["./node_modules/@slashsuite/oxlint-ui/.oxlintrc.json"] }),
  );
  writeFileSync(join(app, "src", "Save.tsx"), BAD);
  writeFileSync(join(app, "src", "Save.test.tsx"), BAD);

  mustRun(["bun", "install", "--prefer-offline"], app);
  for (const rule of ["no-private-shell-rail", "no-forced-sidebar-mode", "no-nested-sidenav"]) {
    const file = "src/Routes.tsx";
    const command = ["node_modules/.bin/oxlint", "-f", "json", file];
    const fixture = (kind: string) =>
      readFileSync(join(root, "fixtures", kind, rule + ".tsx"), "utf8");
    writeFileSync(join(app, file), fixture("good"));
    mustRun(command, app);
    writeFileSync(join(app, file), fixture("bad"));
    const result = run(command, app);
    if (
      result.code !== 1 ||
      !diagnosticsOf(result.out).some((d) => d.code === "uislash(" + rule + ")")
    ) {
      throw new Error(rule + " did not fail consumer lint: " + result.out + result.err);
    }
  }
  // The report is stdout alone; oxlint may print a notice on stderr.
  const { out } = run(["node_modules/.bin/oxlint", "-f", "json", "src"], app);
  const ours = diagnosticsOf(out).filter((d) => d.code.startsWith("uislash("));
  const codes = new Set(ours.filter((d) => d.filename.endsWith("Save.tsx")).map((d) => d.code));
  const missing = ["uislash(raw-element)", "uislash(raw-colour)"].filter((c) => !codes.has(c));
  if (missing.length > 0) {
    throw new Error(`the installed config did not report ${missing.join(", ")}:\n${out}`);
  }
  const inTest = ours.filter((d) => d.filename.endsWith(".test.tsx"));
  if (inTest.length > 0) {
    throw new Error(`the installed config reported a test file:\n${JSON.stringify(inTest)}`);
  }
  process.stdout.write("consumer: ok (the installed config reports the bad component)\n");
} finally {
  rmSync(app, { recursive: true, force: true });
}
