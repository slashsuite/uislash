import { describe, expect, test } from "vitest";
import propsJson from "../../../packages/ui-react/docs/props.json";
import { buildSchema, renderSchema, type SchemaProp } from "../src/schema";

const schema = buildSchema();
const prop = (component: string, name: string): SchemaProp | undefined => {
  const entry = schema.exports[component];
  return entry?.kind === "component" ? entry.props[name] : undefined;
};

describe("renderSchema", () => {
  test("is the schema as pretty JSON", () => {
    expect(renderSchema()).toBe(`${JSON.stringify(schema, null, 2)}\n`);
  });

  test("lists every export props.json has", () => {
    expect(Object.keys(schema.exports)).toEqual(Object.keys(propsJson));
  });

  test("Button.variant lists its values", () => {
    expect(prop("Button", "variant")).toMatchObject({
      values: ["link", "primary", "outline", "ghost", "dashed"],
    });
    expect(prop("Button", "variant")?.open).toBeUndefined();
  });

  test("a Size | ResponsiveSize prop lists sm, md and lg", () => {
    expect(prop("Button", "size")).toMatchObject({ values: ["sm", "md", "lg"], open: true });
  });

  test("number and boolean literals are values", () => {
    expect(prop("CardGrid", "columns")?.values).toEqual(["auto", 2, 3, 4]);
    expect(prop("AppShell", "bleed")?.values).toEqual([true, false, "full"]);
  });

  test("a function prop has no values", () => {
    expect(prop("DateRangePicker", "onChange")).toBeDefined();
    expect(prop("DateRangePicker", "onChange")?.values).toBeUndefined();
  });

  test("a | inside a callback type adds no values", () => {
    expect(prop("Button", "ref")?.values).toBeUndefined();
  });

  test("a union after a top-level arrow adds no values", () => {
    const schema2 = buildSchema({
      X: {
        name: "X",
        description: "",
        props: [
          { name: "f", type: '() => "a" | "b"', required: false, description: "", native: false },
        ],
      },
    });
    expect(schema2.exports["X"]).toEqual({
      kind: "component",
      props: { f: { type: '() => "a" | "b"', required: false } },
    });
  });

  test("a helper carries its signature and no props", () => {
    expect(schema.exports["fromISODate"]).toEqual({
      kind: "helper",
      signature: "fromISODate(iso: string | null | undefined): CalendarDate | null",
    });
  });
});
