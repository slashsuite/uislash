import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// What `nx release` publishes (nx.json `release.projects`) goes out through `npm publish`, which
// rewrites no Bun specifier: Nx's executor refuses a `workspace:` or `file:` one, and a `catalog:`
// one would ship as written. A package that only bundles a private workspace package (ui-react
// vendors @slashsuite/core into its dist) names it as a devDependency by the version on disk, which
// Bun links to the workspace all the same.
const root = fileURLToPath(new URL("../../..", import.meta.url));
type Manifest = {
  name: string;
  version: string;
  private?: boolean;
  nx?: { name?: string };
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};
const read = (path: string) => readFileSync(join(root, path), "utf8");

/** One field of a parsed JSON value, unread; undefined when the value is not an object. */
const field = (value: unknown, key: string): unknown =>
  typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
const isSpecs = (value: unknown): value is Record<string, string> =>
  typeof value === "object" &&
  value !== null &&
  Object.values(value).every((spec) => typeof spec === "string");
const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

function isManifest(value: unknown): value is Manifest {
  const nx = field(value, "nx");
  const isPrivate = field(value, "private");
  return (
    typeof field(value, "name") === "string" &&
    typeof field(value, "version") === "string" &&
    (isPrivate === undefined || typeof isPrivate === "boolean") &&
    (nx === undefined ||
      (typeof nx === "object" &&
        nx !== null &&
        ["string", "undefined"].includes(typeof field(nx, "name")))) &&
    ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"].every(
      (type) => field(value, type) === undefined || isSpecs(field(value, type)),
    )
  );
}

const manifests = new Map<string, Manifest>();
const folders = [
  "themes",
  ...["packages", "tools"].flatMap((dir) =>
    readdirSync(join(root, dir)).map((name) => join(dir, name)),
  ),
];
for (const folder of folders) {
  const path = join(folder, "package.json");
  if (!existsSync(join(root, path))) continue;
  const manifest: unknown = JSON.parse(read(path));
  if (!isManifest(manifest)) throw new Error(`${path} is not a package manifest`);
  manifests.set(manifest.nx?.name ?? manifest.name, manifest);
}
const byName = new Map([...manifests.values()].map((m) => [m.name, m]));
const released = field(field(JSON.parse(read("nx.json")), "release"), "projects");
if (!isStrings(released)) throw new Error("nx.json has no release.projects list");
const depTypes = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const;
const bunOnly = ["workspace:", "file:", "catalog:"];

// The root catalogs hold the one version of each dependency two or more packages share. A released
// package cannot say `catalog:`, so it writes the catalog's version out, and this holds it there. A
// peer written as a range (`>=19`, `^4`) is what consumers may bring, not a version this repo
// installs, so only an exact peer (oxlint's `1.95.0`) is held to it.
const rootManifest: unknown = JSON.parse(read("package.json"));
const named = field(rootManifest, "catalogs") ?? {};
const namedCatalogs: unknown[] =
  typeof named === "object" && named !== null ? Object.values(named) : [named];
const catalogs = [field(rootManifest, "catalog") ?? {}, ...namedCatalogs];
if (!catalogs.every(isSpecs)) throw new Error("package.json: a catalog maps names to versions");
const catalogVersions = new Map<string, string[]>();
for (const catalog of catalogs) {
  for (const [dep, spec] of Object.entries(catalog)) {
    catalogVersions.set(dep, [...(catalogVersions.get(dep) ?? []), spec]);
  }
}
const isExact = (spec: string) => /^\d/.test(spec);

/** A released project's dependencies of one type, as [name, spec]. */
const depsOf = (project: string, type: (typeof depTypes)[number]) =>
  Object.entries(manifests.get(project)?.[type] ?? {});

/** Held to a catalog: a catalogued dependency, and for a peer, only an exact one. */
const heldToCatalog = (type: (typeof depTypes)[number], dep: string, spec: string) =>
  catalogVersions.has(dep) && (type !== "peerDependencies" || isExact(spec));

describe("released manifests", () => {
  it.each(released)("%s names every dependency by a version npm can read", (project) => {
    expect(manifests.get(project), `no package.json for ${project}`).toBeDefined();
    const local = depTypes.flatMap((type) =>
      depsOf(project, type)
        .filter(([, spec]) => bunOnly.some((protocol) => spec.startsWith(protocol)))
        .map(([dep, spec]) => `${type}.${dep}: ${spec}`),
    );
    expect(local).toEqual([]);
  });

  it.each(released)("%s needs no private package to install", (project) => {
    // A private package is not on npm, so only a devDependency, which an app never installs, may
    // name it.
    const unpublished = depTypes
      .filter((type) => type !== "devDependencies")
      .flatMap((type) =>
        depsOf(project, type)
          .map(([dep]) => dep)
          .filter((dep) => byName.get(dep)?.private === true)
          .map((dep) => `${type}.${dep}`),
      );
    expect(unpublished).toEqual([]);
  });

  it.each(released)("%s writes a catalog's version for every catalogued dependency", (project) => {
    const drift = depTypes.flatMap((type) =>
      depsOf(project, type)
        .filter(([dep, spec]) => heldToCatalog(type, dep, spec))
        .filter(([dep, spec]) => !catalogVersions.get(dep)?.includes(spec))
        .map(
          ([dep, spec]) =>
            `${type}.${dep}: ${spec}, catalog ${catalogVersions.get(dep)?.join(" or ")}`,
        ),
    );
    expect(drift).toEqual([]);
  });

  it("releases no private package", () => {
    expect(released.filter((project) => manifests.get(project)?.private === true)).toEqual([]);
  });
});
