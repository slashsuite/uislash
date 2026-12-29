import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, onTestFinished } from "vitest";

const css = ".h-\\[50dvh\\]{min-height:calc(50dvh - 1rem);width:10vw}";
const script = 'document.getElementById("root").textContent = "50dvh";';
const escapedSelector = '.x\\[a\\=\\"b\\"\\]{color:red}';

function fixture() {
  const cwd = mkdtempSync(join(tmpdir(), "mockup-"));
  mkdirSync(join(cwd, "bundle"));
  function put(name: string, value: string) {
    writeFileSync(join(cwd, "bundle", name), value);
  }
  put("screen.css", css);
  put("screen.js", script);
  put("notices.txt", "Copyright <author> & contributors");
  return {
    put,
    run: (...args: string[]) =>
      spawnSync(
        "node",
        [join(import.meta.dirname, "../skills/uislash/mockup.mjs"), "bundle", "out", ...args],
        { cwd, encoding: "utf8" },
      ),
    html: (name: string) => readFileSync(join(cwd, "out", name + ".html"), "utf8"),
    cleanup: () => rmSync(cwd, { recursive: true, force: true }),
  };
}

test("changes only the height value in the inline copy", () => {
  const f = fixture();
  onTestFinished(f.cleanup);
  expect(f.run("844").status).toBe(0);
  const reference = f.html("reference");
  expect(reference).toContain(css);
  expect(reference).toContain(script);
  expect(reference).toContain("Copyright &lt;author> &amp; contributors");
  expect(f.html("inline")).toBe(reference.replace("calc(50dvh", "calc(422px"));
});

test("preserves quoted text and comments while converting signed height terms", () => {
  const f = fixture();
  onTestFinished(f.cleanup);
  const literal = 'a:after{content:"url(example.png); height:50vh"}/* @import {height:50vh} */';
  f.put(
    "screen.css",
    escapedSelector + literal + "b{&:hover{color:red}height:calc(100vh / 2 + -5vh)}",
  );
  expect(f.run("800").status).toBe(0);
  expect(f.html("inline")).toContain(
    escapedSelector + literal + "b{&:hover{color:red}height:calc(800px / 2 + -40px)}",
  );
});

test("leaves both copies identical without a height", () => {
  const f = fixture();
  onTestFinished(f.cleanup);
  expect(f.run().status).toBe(0);
  expect(f.html("inline")).toBe(f.html("reference"));
});

test.each([
  ["screen.css", 'a{background:image-set("a.png" 1x)}', "Replace image-set"],
  ["notices.txt", "", "Empty notices"],
  ["chunk.js", "code", "Unexpected chunk"],
  ["screen.js", "import('./chunk.js')", "dynamic imports"],
  ["screen.js", "'</script>'", "end tags"],
  ["screen.js", 'const a="<!--", b="<script>";', "comment openers"],
  ["screen.css", escapedSelector + 'body{background:url("/leak.png")}', "Inline CSS"],
  ["screen.css", "body{background:url('/image.png')}", "Inline CSS"],
  ["screen.css", "@import 'other.css';", "Inline CSS"],
  ["screen.js", "//# sourceMappingURL=screen.js.map", "source maps"],
])("rejects incomplete bundle %s (%s)", (file, value, error) => {
  const f = fixture();
  onTestFinished(f.cleanup);
  f.put(file, value);
  const result = f.run();
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain(error);
});
