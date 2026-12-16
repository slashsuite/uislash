/** @import { Context, ESTree, Visitor } from "@oxlint/plugins" */

/**
 * @param {ESTree.Node} node
 * @param {ESTree.Node | null} parent
 */
function shellImport(node, parent) {
  return (
    node.type === "ImportSpecifier" &&
    node.importKind !== "type" &&
    node.imported.type === "Identifier" &&
    node.imported.name === "AppShell" &&
    parent?.type === "ImportDeclaration" &&
    parent.importKind !== "type" &&
    /^@(?:slashsuite|hackcove)\/ui-react$/.test(parent.source.value)
  );
}

/** @type {(context: Context) => Visitor} */
export const privateRail = (context) => ({
  Program(node) {
    for (const item of node.body) {
      if (
        item.type !== "ImportDeclaration" &&
        item.type !== "ExportNamedDeclaration" &&
        item.type !== "ExportAllDeclaration"
      )
        continue;
      if (
        item.source &&
        /^@(?:slashsuite|hackcove)\/ui-react\/(?:[^/]+\/)*AppShellRail(?:\.[cm]?[jt]sx?)?$/.test(
          item.source.value,
        )
      ) {
        context.report({
          node: item.source,
          message: "Use AppShell from @slashsuite/ui-react instead of importing AppShellRail.",
        });
      }
    }
  },
});

/**
 * Stop at the first binding, including a parameter or local that hides the import.
 * @param {Context} context
 * @param {ESTree.JSXOpeningElement} tag
 */
function isShell(context, tag) {
  if (tag.name.type !== "JSXIdentifier" || /^[a-z]/.test(tag.name.name)) return false;
  let scope = context.sourceCode.getScope(tag);
  while (true) {
    const variable = scope.set.get(tag.name.name);
    if (!variable) {
      if (!scope.upper) return false;
      scope = scope.upper;
      continue;
    }
    const def = variable.defs[0];
    return (
      variable.defs.length === 1 &&
      def?.type === "ImportBinding" &&
      shellImport(def.node, def.parent)
    );
  }
}

/** @type {(context: Context) => Visitor} */
export const forcedMode = (context) => ({
  JSXAttribute(node) {
    if (
      !["sidebarMode", "forceSidebarMode"].includes(
        node.name.type === "JSXIdentifier" ? node.name.name : "",
      )
    )
      return;
    if (node.parent.type === "JSXOpeningElement" && isShell(context, node.parent)) {
      context.report({
        node,
        message:
          "Use sidebarPreference on @slashsuite/ui-react AppShell instead of forcing its mode.",
      });
    }
  },
});

/** @type {(context: Context) => Visitor} */
export const nestedSidenav = (context) => ({
  JSXElement(node) {
    const parent = node.parent;
    if (parent.type !== "JSXElement") return;
    for (const tag of [node.openingElement, parent.openingElement]) {
      if (
        !tag.attributes.some(
          (a) =>
            a.type === "JSXAttribute" &&
            a.name.type === "JSXIdentifier" &&
            a.name.name === "sidenav",
        ) ||
        !isShell(context, tag)
      )
        return;
    }
    context.report({
      node: node.openingElement,
      message: "Group destinations in one @slashsuite/ui-react AppShell sidenav.",
    });
  },
});
