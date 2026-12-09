/**
 * The component schema: every component and helper `@slashsuite/ui-react` exports, with its props,
 * types, defaults (as source text) and allowed values, as JSON a program can read. Built from `props.json` and `types.json` by
 * `renderAgentDocs`, so it ships as `agent-docs/schema.json` and is never committed.
 */
import propsJson from "../../../packages/ui-react/docs/props.json";
import typesJson from "../../../packages/ui-react/docs/types.json";
import type { PropsJson, TypesJson } from "./types.js";

type SchemaValue = string | number | boolean;

export type SchemaProp = {
  type: string;
  required: boolean;
  default?: string;
  /** The literal arms of `type`, with each bare alias of literals expanded. */
  values?: SchemaValue[];
  /** Some arm is not a literal, so `values` is not the whole set. */
  open?: true;
};

type SchemaExport =
  | { kind: "component"; props: Record<string, SchemaProp> }
  | { kind: "helper"; signature: string };

export type Schema = { exports: Record<string, SchemaExport> };

const opens = new Set(["(", "<", "{", "["]);
const closes = new Set([")", ">", "}", "]"]);

/** How a character moves the bracket depth; the `>` of an arrow (`=>`) is not a bracket. */
function depthStep(type: string, i: number): number {
  const char = type.charAt(i);
  if (opens.has(char)) return 1;
  return closes.has(char) && !(char === ">" && type.charAt(i - 1) === "=") ? -1 : 0;
}

const isArrow = (type: string, i: number) => type.charAt(i) === ">" && type.charAt(i - 1) === "=";

/**
 * The arms of a union, split on `|` only outside brackets; `undefined` is left out. A top-level
 * arrow makes the whole type one arm, since the union after it is its return type.
 */
function armsOf(type: string): string[] {
  const arms: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < type.length; i++) {
    if (depth === 0 && isArrow(type, i)) return [type.trim()];
    depth += depthStep(type, i);
    if (depth === 0 && type.charAt(i) === "|") {
      arms.push(type.slice(start, i));
      start = i + 1;
    }
  }
  arms.push(type.slice(start));
  return arms.map((arm) => arm.trim()).filter((arm) => arm !== "" && arm !== "undefined");
}

/** The members of a type when it is a union of string literals only, else nothing. */
export function allLiterals(type: string): string[] | undefined {
  const arms = armsOf(type);
  return arms.every((arm) => /^"[^"]*"$/.test(arm))
    ? arms.map((arm) => arm.slice(1, -1))
    : undefined;
}

/** One arm as a literal value, or nothing when it is not one. */
function literalOf(arm: string): SchemaValue[] | undefined {
  if (/^"[^"]*"$/.test(arm)) return [arm.slice(1, -1)];
  if (/^-?\d+(\.\d+)?$/.test(arm)) return [Number(arm)];
  if (arm === "boolean") return [true, false];
  if (arm === "true" || arm === "false") return [arm === "true"];
  return undefined;
}

/** The literal arms of a type, bare `types.json` aliases expanded; `open` when any arm is not one. */
function literalArms(
  type: string,
  types: TypesJson = typesJson,
  seen: ReadonlySet<string> = new Set(),
): { values: SchemaValue[]; open: boolean } {
  const values: SchemaValue[] = [];
  let open = false;
  for (const arm of armsOf(type)) {
    const literal = literalOf(arm);
    const alias = types[arm];
    if (literal !== undefined) values.push(...literal);
    else if (alias !== undefined && !seen.has(arm)) {
      const inner = literalArms(alias.definition, types, new Set([...seen, arm]));
      values.push(...inner.values);
      open ||= inner.open;
    } else open = true;
  }
  return { values: [...new Set(values)], open };
}

export function buildSchema(props: PropsJson = propsJson, types: TypesJson = typesJson): Schema {
  const exports: Record<string, SchemaExport> = {};
  for (const [name, doc] of Object.entries(props)) {
    if (doc.signature !== undefined) {
      exports[name] = { kind: "helper", signature: doc.signature };
      continue;
    }
    const entries = doc.props.map((prop): [string, SchemaProp] => {
      const { values, open } = literalArms(prop.type, types);
      return [
        prop.name,
        {
          type: prop.type,
          required: prop.required,
          ...(prop.default === undefined ? {} : { default: prop.default }),
          ...(values.length === 0 ? {} : { values }),
          ...(values.length > 0 && open ? { open: true as const } : {}),
        },
      ];
    });
    exports[name] = { kind: "component", props: Object.fromEntries(entries) };
  }
  return { exports };
}

/** `agent-docs/schema.json`: the schema as pretty JSON. */
export function renderSchema(): string {
  return `${JSON.stringify(buildSchema(), null, 2)}\n`;
}
