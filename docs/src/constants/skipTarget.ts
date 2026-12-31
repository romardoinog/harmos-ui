/**
 * The element that the skip link in `SiteLayout` leads to. Each page has one. Without `tabIndex`,
 * the element takes no focus, and the skip link would only scroll.
 */
export const SKIP_TARGET = { id: "content", tabIndex: -1 } as const;

/** The app bar is sticky and 4rem high, so the margin keeps the top of the target below it. */
export const SKIP_TARGET_CLASS = "scroll-mt-16 focus-visible:outline-none";
