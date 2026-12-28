import { themeFiles } from "@slashsuite/themes-shared/files";

/**
 * The themes, found the way the toolbar switcher finds them (`themes/*.css`, sorted by id). The
 * first is the reference theme: the visual check shoots every story in it, so a behaviour runs once,
 * there, and how each theme looks is the visual check's.
 */
export const themes = themeFiles(`${import.meta.dirname}/../../../themes`);
const [first] = themes;
if (!first) throw new Error("themes/ holds no theme file");
export const referenceTheme = first.id;
