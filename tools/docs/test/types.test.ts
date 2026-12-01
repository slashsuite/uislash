import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { generateTypes, internalTypeNames, TYPES_JSON } from "../scripts/generate-props";
import { componentPages } from "../../../packages/ui-react/docs/components/index";
import propsJson from "../../../packages/ui-react/docs/props.json";
import typesJson from "../../../packages/ui-react/docs/types.json";
import { renderLlms } from "../src/llms";
import { llmsSection } from "./llms";

const exported = Object.keys(typesJson);
const listed = componentPages.flatMap((page) => page.types ?? []);

describe("types.json", () => {
  // generateTypes builds the same TypeScript program as generateProps; the budget covers that.
  test("is current: it equals what the checker reads from packages/ui-react now", () => {
    const onDisk: unknown = JSON.parse(readFileSync(TYPES_JSON, "utf8"));
    expect(onDisk).toEqual(generateTypes());
  }, 30_000);

  test("every type export is on exactly one page, and a page names only type exports", () => {
    expect(
      exported.filter((name) => !listed.includes(name)),
      "on no page",
    ).toEqual([]);
    expect(
      listed.filter((name) => !exported.includes(name)),
      "not a type export",
    ).toEqual([]);
    expect(
      listed.filter((name, i) => listed.indexOf(name) !== i),
      "on two pages",
    ).toEqual([]);
  });

  test("describes every type: no description is empty", () => {
    const empty = Object.values(typesJson).filter((type) => type.description.trim() === "");
    expect(empty.map((type) => type.name)).toEqual([]);
  });
});

describe("props.json and types.json: no internal type names", () => {
  // A name `src/index.ts` does not export is defined on no page, so a reader cannot look it up.
  const printed: [string, string][] = [
    ...Object.values(propsJson).flatMap((doc) =>
      ("signature" in doc && typeof doc.signature === "string"
        ? [[doc.name, doc.signature] as [string, string]]
        : []
      ).concat(
        doc.props.map((prop): [string, string] => [`${doc.name}.${prop.name}`, prop.type ?? ""]),
      ),
    ),
    ...Object.values(typesJson).map((type): [string, string] => [type.name, type.definition]),
  ];

  test("no type, signature or definition names a type src/index.ts does not export", () => {
    const internal = internalTypeNames();
    expect(internal.length).toBeGreaterThan(0);
    const leaks = printed.flatMap(([owner, text]) =>
      internal
        .filter((name) => new RegExp(`\\b${name}\\b`).test(text))
        .map((name) => `${owner}: ${name}`),
    );
    expect(leaks).toEqual([]);
  }, 30_000);
});

describe("/ui/llms.txt: types", () => {
  const text = renderLlms();

  const withTypes = componentPages.flatMap(({ name, types = [] }) =>
    types.length > 0 ? [{ name, types }] : [],
  );

  test.each(withTypes)("$name: its types print under Types, after the props", ({ name, types }) => {
    const section = llmsSection(text, name);
    const at = section.indexOf("\n### Types\n");
    expect(at).toBeGreaterThan(section.indexOf("\n### Props\n"));
    for (const type of types) expect(section.slice(at)).toContain(`- ${type}: `);
  });
});

describe("/ui/llms.txt: function examples", () => {
  const text = renderLlms();
  const examples = componentPages.flatMap((page) =>
    (page.functions ?? []).flatMap((fn) =>
      fn.example === undefined ? [] : [{ page: page.name, name: fn.name, example: fn.example }],
    ),
  );

  test("some functions have an example", () => {
    expect(examples.length).toBeGreaterThan(0);
  });

  test.each(examples)("$name: its example is fenced as tsx in $page", ({ page, example }) => {
    expect(llmsSection(text, page)).toContain(`\`\`\`tsx\n${example}\n\`\`\``);
  });
});
