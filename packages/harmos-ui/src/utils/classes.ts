import { type Size } from "../theme/types";

/**
 * The focus ring of every control, in the tone of the control. Never add `outline-none` to it,
 * because that class also hides the ring of `focus-visible:outline-(length:--focus-width)`.
 */
export const FOCUS_RING =
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-offset) focus-visible:outline-(--focus-color,var(--tone-text,currentColor))";

/** The same ring inside the edge, for a part whose parent cuts what stands outside. */
export const INNER_FOCUS_RING = `${FOCUS_RING} focus-visible:-outline-offset-(--focus-width)`;

/**
 * An invisible box around a small control. It makes the target of a finger 44px, and it stays small
 * for a mouse, so that it does not cover the control beside it.
 */
export const TOUCH_AREA =
  "after:absolute after:-inset-1 pointer-coarse:after:-inset-3";

/**
 * Spreads the button or link of a title over its whole card, with an invisible `after` box. The
 * other buttons of the card then stand beside it in the HTML and not inside it. The card needs
 * `relative isolate`, and its other buttons need `relative z-1`.
 */
export const PRESS_AREA =
  // `outline-0` moves the focus ring from the title to the box.
  "text-start outline-0 after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-(length:--focus-width) focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus-color,var(--color-ink))";

/**
 * The timing of a part that slides to a new place. The curve carries the part about 10% of the
 * way past its end and back once: a move of 16px → 1.6px. The part sets its own `transition-*`.
 */
export const OVERSHOOT = "duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]";

/** The panel of a `Collapsible` of Base UI. It opens to the height of its content. */
export const COLLAPSIBLE_PANEL =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none";

/**
 * Gives an icon of any library the size of the text around it. Many icons bring a fixed size of
 * 24px. A `size-*` class on the icon wins.
 */
export const ICON_SIZE = "[&>svg:not([class*='size-'])]:size-[1em]";

/** An icon beside a text of 14px. Whole pixels keep its lines sharp. */
export const ICON_BESIDE_TEXT =
  "[&>svg:not([class*='size-'])]:size-4.5 [&>svg]:shrink-0";

/** The size of an `svg` in a control. `CONTROL_SIZES` sets the variable. A `size-*` class on the icon wins. */
export const CONTROL_ICON =
  "[&>svg:not([class*='size-'])]:size-(--control-icon)";

/**
 * The size of buttons, toggles, fields, page numbers and code boxes, so that they line up in a
 * row. The classes belong on the element that holds the label and the icons. Each size has its own
 * height where a finger points, because one shared height of 44px would shrink a large control.
 */
export const CONTROL_SIZES = {
  small: `min-h-8 gap-1.5 rounded-xl px-3 text-[0.8125rem]/5 [--control-icon:1rem] pointer-coarse:min-h-11 ${CONTROL_ICON}`,
  medium: `min-h-10 gap-2 rounded-2xl px-4 text-sm [--control-icon:1.125rem] pointer-coarse:min-h-11 ${CONTROL_ICON}`,
  large: `min-h-12 gap-2 rounded-2xl px-5 text-base [--control-icon:1.25rem] pointer-coarse:min-h-12 ${CONTROL_ICON}`,
} as const satisfies Record<Size, string>;

/** The font and the weight of a title. */
export const HEADING =
  "font-(family-name:--font-heading,inherit) font-(weight:--heading-weight)";

/** The same for the largest titles, h1 and h2. */
export const DISPLAY_HEADING =
  "font-(family-name:--font-heading,inherit) font-(weight:--display-weight)";

/** The box of a floating part: a menu, a select list or a popover. */
export const POPUP =
  "origin-(--transform-origin) rounded-2xl border border-edge bg-overlay text-ink shadow-(--popup-shadow) overlay-filter outline-none transition-[opacity,scale] duration-150 data-starting-style:scale-97 data-starting-style:opacity-0 data-ending-style:scale-97 data-ending-style:opacity-0 motion-reduce:transition-none";

/** The surface of a menu. It scrolls if it is higher than the screen. */
export const POPUP_MENU = `${POPUP} max-h-(--available-height) max-w-[min(var(--available-width),20rem)] min-w-44 overflow-y-auto overscroll-contain p-1.5`;

/**
 * The scroll area inside a floating list. It stops at the edge of the screen. With the border of
 * `POPUP` around it, the list is at least as wide as its field.
 */
export const POPUP_LIST =
  "max-h-[min(var(--available-height),20rem)] min-w-[calc(var(--anchor-width)-2*var(--default-border-width))] max-w-(--available-width) overflow-y-auto overscroll-contain p-1.5";

/**
 * The corner of a row inside a floating part: the corner of `POPUP` minus the 6px of padding and
 * the border, so both curves run parallel.
 */
export const POPUP_ITEM_CORNER =
  "rounded-[calc(var(--radius-2xl)-(0.375rem+var(--default-border-width))*var(--corner-scale,1))]";

/** One row of a menu or a select list. It is taller where a finger points. */
export const POPUP_ITEM = `flex min-h-9 cursor-default select-none items-center gap-2 ${POPUP_ITEM_CORNER} px-3 py-1.5 text-sm outline-none data-disabled:opacity-50 data-highlighted:bg-ink/8 pointer-coarse:min-h-11 pointer-coarse:text-base`;

/** The dimmed page behind a dialog or a drawer. */
export const BACKDROP =
  "fixed inset-0 bg-backdrop transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none";
