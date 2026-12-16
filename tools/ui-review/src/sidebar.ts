import { openingTag, shellSource } from "./jsx.js";
type ShellUse = { kind: "rail" | "mode" | "nested"; at: number };

const declaration =
  /^(import|export)\s*(?:(type\s+)?(?:[\w$]+\s*,?\s*)?(?:\{([^}]*)\}|\*(?:\s+as\s+[\w$]+)?)?\s*from\s*)?["'](@(?:slashsuite|hackcove)\/ui-react(?:\/[^"'\n]+)?)["']/;

function shellImports(source: string, code: string, uses: ShellUse[]): Set<string> {
  const shells = new Set<string>();
  // Both declaration keywords occupy six characters.
  for (const keyword of code.matchAll(/(?:^|[;}])\s*(?:import|export)\b/gm)) {
    const start = keyword.index + keyword[0].length - 6;
    const match = declaration.exec(source.slice(start));
    const path = match?.[4];
    if (!match || !path) continue;
    if (/\/AppShellRail(?:\.[cm]?[jt]sx?)?$/.test(path)) {
      uses.push({ kind: "rail", at: start + match[0].length - path.length - 2 });
    }
    if (match[1] !== "import" || match[2] || !/^@(?:slashsuite|hackcove)\/ui-react$/.test(path))
      continue;
    addBindings(shells, match[3] ?? "");
  }
  return shells;
}

type Scope = { start: number; end: number; names: Set<string> };

// Treat a possible binding in a parameter list or declaration as shadowing. A
// concise arrow ends at the next separator outside its balanced expression.
function shadowScopes(code: string, shells: Set<string>): Scope[] {
  const scopes: Scope[] = [];
  const blocks: Scope[] = [];
  const params: number[] = [];
  let lastParams = "";
  function namesIn(text: string) {
    // In { Frame: Local } only Local is bound. Keep typed parameters (Frame: Props).
    const bindings = text.replace(/\{[^}]*\}/g, (pattern) => pattern.replace(/[\w$]+\s*:/g, ""));
    return new Set((bindings.match(/[\w$]+/g) ?? []).filter((n) => shells.has(n)));
  }
  function parameterList(end: number) {
    const start = params.pop() ?? end;
    if (/\bfor\s*$/.test(code.slice(Math.max(0, start - 80), start)))
      return (
        /^\(\s*(?:const|let)\s+(\{[^}]*\}|\[[^\]]*\]|[\w$]+)/.exec(code.slice(start, end))?.[1] ??
        ""
      );
    if (/\b(?:if|while|switch|with)\s*$/.test(code.slice(Math.max(0, start - 80), start)))
      return "";
    return code.slice(start, end);
  }
  function scopeAt(text: string, at: number, word: string, paramsText: string) {
    const before = text.slice(Math.max(0, at - 80), at).trimEnd();
    let args = "";
    if (/\)(?:\s*:\s*[\w$.<>[\]| ]+)?$/.test(before)) args = paramsText;
    else if (word === "=>") args = /[\w$]+$/.exec(before)?.[0] ?? "";
    const names = namesIn(args);
    const end = word === "=>" && names.size ? expressionEnd(text, at + 2) : text.length;
    return { start: at, end, names };
  }
  for (const token of code.matchAll(
    /=>|[(){}]|\b(?:const|let|var|function|class)\s+(?:\{[^}]*\}|\[[^\]]*\]|[\w$]+)/g,
  )) {
    const at = token.index;
    const word = token[0];
    if (word === "(") params.push(at);
    else if (word === ")") lastParams = parameterList(at);
    else if (word === "}") {
      const block = blocks.pop();
      if (block) block.end = at;
    } else if (word === "{" || word === "=>") {
      const scope = scopeAt(code, at, word, lastParams);
      if (word === "{") blocks.push(scope);
      scopes.push(scope);
    } else if (!/\bfor\s*\(\s*$/.test(code.slice(Math.max(0, at - 80), at))) {
      const block = blocks.at(-1);
      namesIn(word).forEach((name) => block?.names.add(name));
    }
  }
  return scopes.filter((s) => s.names.size);
}

function expressionEnd(code: string, start: number): number {
  let depth = 0;
  for (let i = start; i < code.length; i++) {
    const c = code.charAt(i);
    if (depth === 0 && ",;)]}".includes(c)) return i;
    if ("([{".includes(c)) depth++;
    if (")]}".includes(c)) depth--;
  }
  return code.length;
}

/** Static shell composition only. Fragments, wrappers and expression containers
 * all break the immediate JSX parent relationship. */
export function shellUses(text: string, jsx: boolean): ShellUse[] {
  const { source, code } = shellSource(text, jsx);
  const uses: ShellUse[] = [];
  const shells = shellImports(source, code, uses);
  if (!jsx || !shells.size) return uses;
  const shadows = shadowScopes(code, shells);
  const isImported = (name: string, at: number) =>
    shells.has(name) && !shadows.some((s) => s.start < at && at < s.end && s.names.has(name));
  scanTags(code, uses, isImported);
  return uses;
}

function scanTags(
  code: string,
  uses: ShellUse[],
  isImported: (name: string, at: number) => boolean,
) {
  // A JSX expression has its own parent stack. Discard any unmatched
  // type arguments such as Array<Item> when leaving the expression.
  const outer: boolean[][] = [];
  let stack: boolean[] = [];
  function expression(brace: string) {
    if (brace === "{") {
      outer.push(stack);
      stack = [];
    } else stack = outer.pop() ?? [];
  }
  const tokens = /[{}]|<(\/?)([\w$.:-]+|(?=>))(?=[\s/>])/g;
  for (let token = tokens.exec(code); token; token = tokens.exec(code)) {
    if (/^[{}]$/.test(token[0])) {
      expression(token[0]);
      continue;
    }
    const name = token[2] ?? "";
    if (token[1]) {
      stack.pop();
      continue;
    }
    const { attributes, end } = openingTag(code, tokens.lastIndex);
    const managed = checkAttributes(attributes, uses, isImported(name, token.index));
    if (managed && stack.at(-1)) uses.push({ kind: "nested", at: token.index });
    if (code[end - 1] !== "/") stack.push(managed);
  }
}

function addBindings(shells: Set<string>, specs: string) {
  for (const spec of specs.split(",")) {
    const binding = /^\s*AppShell(?:\s+as\s+([A-Z_$][\w$]*))?\s*$/.exec(spec);
    if (binding) shells.add(binding[1] ?? "AppShell");
  }
}

function checkAttributes(
  attrs: ReturnType<typeof openingTag>["attributes"],
  uses: ShellUse[],
  shell: boolean,
) {
  if (!shell) return false;
  for (const attr of attrs) {
    if (attr.name === "sidebarMode" || attr.name === "forceSidebarMode")
      uses.push({ kind: "mode", at: attr.at });
  }
  return attrs.some((a) => a.name === "sidenav");
}
