/** The router marks the link of the open page, and `PageToc` marks the link of the section in view. */
const ACTIVE_ENTRY = '[aria-current="page"], [aria-current="location"]';

/**
 * Moves the marked entry of a menu to the middle of the box that scrolls the menu, if it is out of view.
 * It sets `scrollTop`, because `scrollIntoView` would also scroll the page.
 */
export function showActiveEntry(scrollBox: HTMLElement): void {
  const entry = scrollBox.querySelector(ACTIVE_ENTRY);
  if (entry == null) return;
  const box = scrollBox.getBoundingClientRect();
  const { top, bottom, height } = entry.getBoundingClientRect();
  // On a narrow screen the box is hidden and every size is 0, so this also returns.
  if (top >= box.top && bottom <= box.bottom) return;
  scrollBox.scrollTop += top - box.top - (box.height - height) / 2;
}
