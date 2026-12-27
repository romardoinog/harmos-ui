/** Whether the browser reports sizes now, between its layout and its paint. */
let isReporting = false;

function endReport() {
  isReporting = false;
}

/** Creates a `ResizeObserver` whose reports `changeHeights` knows about. */
export function createResizeObserver(
  onResize: ResizeObserverCallback,
): ResizeObserver {
  return new ResizeObserver((entries, observer) => {
    isReporting = true;
    // The renders that a report starts run in microtasks, so the next task comes after them.
    setTimeout(endReport);
    onResize(entries, observer);
  });
}

/**
 * Runs a change of heights before the next paint, or in the next frame during a report of sizes. A
 * report cannot take in a new height of an outer element, and the browser would send the error
 * "ResizeObserver loop completed with undelivered notifications" to `window`.
 */
export function changeHeights(change: () => void): void {
  if (!isReporting) {
    queueMicrotask(change);
    return;
  }
  requestAnimationFrame(() => {
    // The timer can be late, and what `change` renders must find its place in this frame.
    endReport();
    change();
  });
}
