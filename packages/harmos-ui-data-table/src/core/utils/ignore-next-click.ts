/**
 * Stops the click that the browser sends after a drag. That click goes to the nearest element
 * around the press and the release, for example to a title, which would sort its column.
 */
export default function ignoreNextClick(): void {
  const waiting = new AbortController();
  const options = { capture: true, signal: waiting.signal };
  // After a release without a click, the next press belongs to another click.
  window.addEventListener("pointerdown", () => waiting.abort(), options);
  window.addEventListener(
    "click",
    (event) => {
      waiting.abort();
      // A click by keyboard has no detail, and it does not belong to the drag.
      if (event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    },
    options,
  );
}
