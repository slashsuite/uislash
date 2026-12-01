/** What the `ui-testing` rules share: reading the AST, finding a ticket, and the rules' names. */

/** @import { Rule, Context, Visitor, ESTree } from "@oxlint/plugins" */

const TICKET = /\b([A-Z]{2,})-\d+\b/g;
// Standards that read like a ticket ref (`UTF-8`, `SHA-256`, `ISO-8601`) and are not one.
const NOT_TICKETS = new Set(["AES", "CVE", "ES", "HTTP", "ISO", "MD", "RFC", "RSA", "SHA", "UTF"]);

/** @param {string} text */
export const namesTicket = (text) =>
  [...text.matchAll(TICKET)].some(([, prefix]) => !NOT_TICKETS.has(prefix ?? ""));

/**
 * A string literal or a template literal.
 * @param {ESTree.Node | null | undefined} node
 * @returns {node is ESTree.StringLiteral | ESTree.TemplateLiteral}
 */
export const isString = (node) =>
  node !== null &&
  node !== undefined &&
  ((node.type === "Literal" && typeof node.value === "string") || node.type === "TemplateLiteral");

/**
 * The text of a string literal, a template literal (`${}` per hole) or a `+` chain of them.
 * @param {ESTree.Node | null | undefined} node
 * @returns {string | undefined}
 */
export function textOf(node) {
  if (!node) return undefined;
  if (node.type === "Literal") return typeof node.value === "string" ? node.value : undefined;
  if (node.type === "TemplateLiteral") return node.quasis.map((q) => q.value.cooked).join("${}");
  if (node.type === "BinaryExpression" && node.operator === "+") {
    const parts = [textOf(node.left), textOf(node.right)];
    return parts.some((part) => part !== undefined) ? parts.join("") : undefined;
  }
  return undefined;
}

/**
 * The called or read name: `x` for `x` and `a.x`, nothing for `a[x]`.
 * @param {ESTree.Node | null | undefined} node
 * @returns {string | undefined}
 */
export function nameOf(node) {
  if (!node) return undefined;
  if (node.type === "Identifier") return node.name;
  if (node.type === "MemberExpression" && !node.computed) return node.property.name;
  return undefined;
}

/**
 * A property key's name, written bare (`className`) or quoted (`"class"`).
 * @param {Extract<ESTree.Node, { type: "Property" }>} property
 * @returns {string | undefined}
 */
export const keyOf = (property) =>
  nameOf(property.key) ??
  (property.key.type === "Literal" && typeof property.key.value === "string"
    ? property.key.value
    : undefined);

/**
 * @param {ESTree.Node | null | undefined} node
 * @returns {node is ESTree.ArrowFunctionExpression | ESTree.Function}
 */
export const isFunction = (node) =>
  node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression";

/**
 * A string literal holding exactly `value`.
 * @param {ESTree.Node | null | undefined} node
 * @param {unknown} value
 */
export const isLiteral = (node, value) => node?.type === "Literal" && node.value === value;

/**
 * The comments that touch `line`, or end on the line above it.
 * @param {Context} context
 * @param {number} line
 */
const commentsAt = (context, line) =>
  context.sourceCode
    .getAllComments()
    .filter((comment) => comment.loc.start.line <= line && comment.loc.end.line >= line - 1);

/**
 * Whether a comment on `line` or the line above names a ticket, as a skip's reason does.
 * @param {Context} context
 * @param {number} line
 */
export const ticketNear = (context, line) =>
  commentsAt(context, line).some((comment) => namesTicket(comment.value));

/**
 * @param {string} description
 * @param {(context: Context) => Visitor} create
 * @returns {Rule}
 */
export const rule = (description, create) => ({
  meta: { type: "problem", docs: { description } },
  create,
});
// The UI testing rules each message names, by number and title (README.md, "The UI testing rules").
export const RULE_1 = "(UI testing rule 1: Find elements the way a user does)";
export const RULE_2 = "(UI testing rule 2: Wait on a state, never on a clock)";
export const RULE_7 = "(UI testing rule 7: Behaviour in tests, look in PixelSlash)";
export const RULE_8 = "(UI testing rule 8: One config shape)";
