/**
 * Moves the entry of the open page to the middle of the box that scrolls the menu, if it is out of view.
 * It sets `scrollTop`, because `scrollIntoView` would also scroll the page.
 */
export function showActiveEntry(scrollBox: HTMLElement): void {
  // The router sets `aria-current` on the link of the open page.
  const entry = scrollBox.querySelector('[aria-current="page"]');
  if (entry == null) return;
  const box = scrollBox.getBoundingClientRect();
  const { top, bottom, height } = entry.getBoundingClientRect();
  // On a narrow screen the sidebar is hidden and every size is 0, so this also returns.
  if (top >= box.top && bottom <= box.bottom) return;
  scrollBox.scrollTop += top - box.top - (box.height - height) / 2;
}
