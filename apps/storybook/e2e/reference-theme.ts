import { themeFiles } from "@slashsuite/themes-shared/files";

/**
 * The reference theme's id: the first theme file in sorted order, found the way the toolbar
 * switcher finds them. The visual check shoots every story in it, so a behaviour runs once, here;
 * how each theme looks is the visual check's.
 */
const [first] = themeFiles(`${import.meta.dirname}/../../../themes`);
if (!first) throw new Error("themes/ holds no theme file");
export const referenceTheme = first.id;
