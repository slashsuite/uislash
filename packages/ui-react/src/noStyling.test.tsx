import { describe, expect, expectTypeOf, it } from "vitest";
import * as ui from "./index.js";
import type { PageHeading, Prose, Text } from "./index.js";

type TypographyProps<E extends "p" | "a" | "h2"> = Parameters<typeof PageHeading<E>>[0];
type TextProps<E extends "p" | "a" | "span"> = Parameters<typeof Text<E>>[0];

// Components take no `className` and no `style`: a consumer composes the parts and never restyles
// them. This is the type-level guard: every exported component's props must lack both keys.

type Ui = typeof ui;

/** The styling keys a props type accepts, over every member of a union of props. */
type Styling<P> = P extends unknown ? Extract<keyof P, "className" | "style"> : never;

/** The exported components (capitalised functions) whose props accept `className` or `style`. */
type Offenders = {
  [
    K in keyof Ui as K extends Capitalize<K & string>
      ? Ui[K] extends (props: infer P) => unknown
        ? [Styling<P>] extends [never]
          ? never
          : K
        : never
      : never
  ]: Styling<Ui[K] extends (props: infer P) => unknown ? P : never>;
};

/** A forwardRef component is an object at runtime, but its type has a call signature. */
const isForwardRef = (value: unknown): boolean =>
  typeof value === "object" && value !== null && "$$typeof" in value && "render" in value;

/** The exported components (capitalised names) that are neither a function nor a forwardRef. */
const notCallable = Object.entries(ui)
  .filter(([name]) => /^[A-Z]/.test(name))
  .filter(([, value]) => typeof value !== "function" && !isForwardRef(value))
  .map(([name]) => name);

describe("components take no className or style", () => {
  it("no exported component's props accept either", () => {
    expectTypeOf<Offenders>().toEqualTypeOf<{}>();
  });

  it("the polymorphic typography props accept neither, whatever element `as` picks", () => {
    expectTypeOf<Styling<TypographyProps<"p">>>().toEqualTypeOf<never>();
    expectTypeOf<Styling<TypographyProps<"a">>>().toEqualTypeOf<never>();
    expectTypeOf<Styling<TypographyProps<"h2">>>().toEqualTypeOf<never>();
    expectTypeOf<Styling<TextProps<"span">>>().toEqualTypeOf<never>();
    expectTypeOf<Styling<TextProps<"a">>>().toEqualTypeOf<never>();
  });

  it("Prose accepts neither, and only the Passthrough props", () => {
    expectTypeOf<Styling<Parameters<typeof Prose>[0]>>().toEqualTypeOf<never>();
    // @ts-expect-error no className on Prose
    expectTypeOf(() => <ui.Prose className="x" />).toBeFunction();
    // @ts-expect-error no style on Prose
    expectTypeOf(() => <ui.Prose style={{ color: "red" }} />).toBeFunction();
  });

  it("every component is callable (a function, or a forwardRef component), so the check above covers it", () => {
    expect(notCallable).toEqual([]);
  });
});
