/**
 * The look that the menu, the search and the colour mode share in the app bar: a thin line around the button.
 * Where a finger points, the box is 36px, and an invisible edge around it makes the target 44px.
 */
export const HEADER_BUTTON =
  "relative border border-field pointer-coarse:min-h-9 pointer-coarse:after:absolute pointer-coarse:after:-inset-[5px]";

/** The same for an `IconButton`, which is a square. */
export const HEADER_ICON_BUTTON = `${HEADER_BUTTON} pointer-coarse:size-9 pointer-coarse:min-w-9`;
