import { blankComments, maskStrings, openingTag } from "./jsx.js";
type ShellUse = { kind: "rail" | "mode" | "nested"; at: number };

const declaration =
  /^(import|export)\s*(?:(type\s+)?(?:[\w$]+\s*,?\s*)?(?:\{([^}]*)\}|\*(?:\s+as\s+[\w$]+)?)?\s*from\s*)?["'](@(?:slashsuite|hackcove)\/ui-react(?:\/[^"'\n]+)?)["']/;

function shellImports(source: string, code: string, uses: ShellUse[]): Set<string> {
  const shells = new Set<string>();
  for (const keyword of code.matchAll(/\b(?:import|export)\b/g)) {
    const match = declaration.exec(source.slice(keyword.index));
    const path = match?.[4];
    if (!match || !path) continue;
    if (/\/AppShellRail(?:\.[cm]?[jt]sx?)?$/.test(path)) {
      uses.push({ kind: "rail", at: keyword.index + match[0].length - path.length - 2 });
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
  const namesIn = (text: string) =>
    new Set((text.match(/[\w$]+/g) ?? []).filter((n) => shells.has(n)));
  function scopeAt(text: string, at: number, word: string, paramsText: string) {
    const before = text.slice(0, at).trimEnd();
    let args = "";
    if (/\)(?:\s*:\s*[\w$.<>[\]| ]+)?$/.test(before)) args = paramsText;
    else if (word === "=>") args = /[\w$]+$/.exec(before)?.[0] ?? "";
    const names = namesIn(args);
    const end = word === "=>" && names.size ? expressionEnd(text, at + 2) : text.length;
    return { start: at, end, names };
  }
  for (const token of code.matchAll(
    /=>|[(){}]|\b(?:const|let|var|function|class)\s+(?:\{[^}]*\}|[\w$]+)/g,
  )) {
    const at = token.index;
    const word = token[0];
    if (word === "(") params.push(at);
    else if (word === ")") lastParams = code.slice(params.pop() ?? at, at);
    else if (word === "}") {
      const block = blocks.pop();
      if (block) block.end = at;
    } else if (word === "{" || word === "=>") {
      const scope = scopeAt(code, at, word, lastParams);
      if (word === "{") blocks.push(scope);
      scopes.push(scope);
    } else {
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
export function shellUses(text: string): ShellUse[] {
  const source = blankComments(text);
  const code = maskStrings(source);
  const uses: ShellUse[] = [];
  const shells = shellImports(source, code, uses);
  if (!shells.size) return uses;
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
  const stack: number[] = [];
  let depth = 0;
  const tokens = /[{}]|<(\/?)([\w$.:-]+|(?=>))(?=[\s/>])/g;
  for (let token = tokens.exec(code); token; token = tokens.exec(code)) {
    if (/^[{}]$/.test(token[0])) {
      depth += token[0] === "{" ? 1 : -1;
      continue;
    }
    if (token[1]) {
      stack.pop();
      continue;
    }
    const { attributes, end } = openingTag(code, tokens.lastIndex);
    const name = token[2] ?? "";
    const managed = checkAttributes(attributes, uses, isImported(name, token.index));
    if (managed && stack.at(-1) === depth) uses.push({ kind: "nested", at: token.index });
    if (code[end - 1] !== "/") stack.push(managed ? depth : -1);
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
