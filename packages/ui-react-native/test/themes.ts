/** Every theme's generated `<id>.native.json`, read from `themes/` as the web's switcher reads the CSS. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { NativeTheme } from "@slashsuite/core";

const dir = join(import.meta.dirname, "../../../themes");

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;

/** The shape of a generated theme, field by field at the top; core's generator writes the rest. */
function isNativeTheme(value: unknown): value is NativeTheme {
  if (!isObject(value)) return false;
  const at = (key: string): unknown => Reflect.get(value, key);
  return (
    typeof at("id") === "string" &&
    typeof at("scope") === "string" &&
    (at("scheme") === "light" || at("scheme") === "dark") &&
    (at("statusBar") === "light-content" || at("statusBar") === "dark-content") &&
    ["base", "selection", "utilities", "states", "within", "headings"].every((key) =>
      isObject(at(key)),
    ) &&
    Array.isArray(at("compounds"))
  );
}

function read(name: string): NativeTheme {
  const theme: unknown = JSON.parse(readFileSync(join(dir, name), "utf8"));
  if (!isNativeTheme(theme)) throw new Error(`${name} is not a native theme`);
  return theme;
}

export const nativeThemes: NativeTheme[] = readdirSync(dir)
  .filter((name) => name.endsWith(".native.json"))
  .toSorted()
  .map(read);
