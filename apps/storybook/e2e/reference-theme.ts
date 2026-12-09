import { themeFiles } from "@slashsuite/themes-shared/files";

/**
 * The themes, found the way the toolbar switcher finds them (`themes/*.css`, sorted by id). The
 * first is the reference theme: the visual check shoots every story in it, so a behaviour runs once,
 * there, and how each theme looks is the visual check's. The rest are `otherThemes`, where axe
 * checks only colour contrast (`axe-themes.spec.ts`). A spec takes its themes from here, so adding a
 * theme file needs no spec edit.
 */
const [first, ...rest] = themeFiles(`${import.meta.dirname}/../../../themes`);
if (!first) throw new Error("themes/ holds no theme file");
export const referenceTheme = first.id;
export const otherThemes: readonly string[] = rest.map((theme) => theme.id);
