/**
 * Quiet marks: an image or icon (`img`, `svg`) in an item that is not current is grey and faded,
 * and comes back to full colour while the item is hovered or has the keyboard's focus. Not a colour,
 * so every theme draws it as it is. Put on the item itself (a tab, a summary), never on the current
 * one. Shared by `Tabs`' `quietMarks` and AppShell's `sidenav` group titles.
 */
export const QUIET_MARKS =
  "[&_img]:opacity-60 [&_img]:grayscale [&_svg]:opacity-60 [&_svg]:grayscale [&_img]:transition [&_svg]:transition hover:[&_img]:opacity-100 hover:[&_img]:grayscale-0 hover:[&_svg]:opacity-100 hover:[&_svg]:grayscale-0 focus-visible:[&_img]:opacity-100 focus-visible:[&_img]:grayscale-0 focus-visible:[&_svg]:opacity-100 focus-visible:[&_svg]:grayscale-0";
