/**
 * Whether the page has a layout, so a part of it can be measured. A server and the DOM of the
 * tests have none, and there the table draws every row of the page.
 */
export const HAS_LAYOUT = typeof ResizeObserver !== "undefined";
