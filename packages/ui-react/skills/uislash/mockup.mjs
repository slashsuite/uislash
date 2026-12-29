import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [bundle, output, height] = process.argv.slice(2);
if (
  process.argv.length > 5 ||
  !bundle ||
  !output ||
  (height !== undefined && (!/^\d+$/.test(height) || !Number.isSafeInteger(+height) || +height < 1))
) {
  throw new Error(
    "Usage: node mockup.mjs BUNDLE_DIR NEW_OUTPUT_DIR [positive integer height in CSS px]",
  );
}

const names = new Set(["screen.js", "screen.css", "notices.txt"]);
for (const name of readdirSync(bundle)) {
  if (!names.has(name))
    throw new Error(`Unexpected ${name}. Inline assets and chunks and disable source maps.`);
}
/** @param {string} name */
const read = (name) => {
  const content = readFileSync(join(bundle, name), "utf8");
  if (!content.trim())
    throw new Error(`Empty ${name}. Supply the browser bundle, styles and required notices.`);
  return content;
};
const script = read("screen.js");
const css = read("screen.css");
const notices = read("notices.txt").replaceAll("&", "&amp;").replaceAll("<", "&lt;");
if (/<\/script|<!--/i.test(script) || /<\/style/i.test(css)) {
  throw new Error(
    "Configure the bundler to escape HTML end tags and comment openers in JS and CSS.",
  );
}
if (/sourceMappingURL/i.test(css + script) || /\bimport\s*\(/.test(script)) {
  throw new Error("Disable source maps and bundle dynamic imports into one classic script.");
}
// Mask CSS strings and comments without moving the offsets into the original.
// A quoted URL argument still needs checking, but URL-like text in content does not.
const syntax = css.replace(
  /\\[\s\S]|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/g,
  (token) => " ".repeat(token.length),
);
if (/\bimage-set\(/i.test(syntax)) {
  throw new Error("Replace image-set with a single permitted data URL for this mockup.");
}
for (const match of syntax.matchAll(/@import\b|\burl\(/gi)) {
  const source = css.slice(match.index, match.index + 80);
  if (!/^url\(\s*["']?(?:data:|#)/i.test(source)) {
    throw new Error("Inline CSS imports and permitted assets first: " + source);
  }
}

/** @param {string} styles */
function page(styles) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${styles}</style></head>
<body><div id="root"></div><pre hidden>${notices}</pre>
<script>${script}</script></body></html>`;
}

// Only numeric height declarations in compiled CSS. Tailwind selectors and JS can
// contain the very same units and must continue to agree on class names.
let changes = 0;
let offset = 0;
let inline = "";
if (height !== undefined) {
  for (const declaration of syntax.matchAll(/[;{}]\s*(?:min-|max-)?height\s*:[^;{}]*/gi)) {
    for (const unit of declaration[0].matchAll(/(?<![\w.-])([+-]?\d*\.?\d+)[dsl]?vh\b/gi)) {
      const start = declaration.index + unit.index;
      inline += css.slice(offset, start) + String((Number(unit[1]) * Number(height)) / 100) + "px";
      offset = start + unit[0].length;
      changes++;
    }
  }
}
inline += css.slice(offset);
mkdirSync(output);
writeFileSync(join(output, "reference.html"), page(css));
writeFileSync(join(output, "inline.html"), page(inline));
process.stdout.write(
  `Inline copy: ${changes} height substitutions${height ? " at " + height + " CSS px" : ""}. Check the diff and test both files offline.\n`,
);
