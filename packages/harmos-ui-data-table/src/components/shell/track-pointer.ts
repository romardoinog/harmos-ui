/** What a gesture does while its pointer is down. */
interface PointerHandlers {
  onMove: (event: PointerEvent) => void;
  /** Runs once: after the release, or if Escape, the browser or a lost release stops the gesture. */
  onEnd: (isCanceled: boolean) => void;
}

/**
 * Follows a pressed pointer over the whole page until it lifts. Returns the function that stops
 * without a call of `onEnd`, for a gesture that turns out to be a scroll.
 */
export default function trackPointer(
  { pointerId, pointerType }: Pick<PointerEvent, "pointerId" | "pointerType">,
  { onMove, onEnd }: PointerHandlers,
): () => void {
  const tracking = new AbortController();
  const options = { signal: tracking.signal };

  function cancel() {
    tracking.abort();
    onEnd(true);
  }

  function end(event: PointerEvent) {
    if (event.pointerId !== pointerId) return;
    tracking.abort();
    onEnd(event.type === "pointercancel");
  }

  function move(event: PointerEvent) {
    if (event.pointerId !== pointerId) return;
    if (pointerType !== "mouse" || (event.buttons & 1) !== 0) onMove(event);
    // While another button is held, the browser sends the release of the main one as a move.
    else if (event.button === 0 && event.buttons !== 0) end(event);
    // An alert or another window took the release, so nobody holds the main button any more.
    else cancel();
  }

  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerup", end, options);
  window.addEventListener("pointercancel", end, options);
  window.addEventListener(
    "contextmenu",
    (event) => {
      // Ctrl+click on macOS opens the menu of the browser, which takes the release of the mouse.
      // For a finger the browser sends `pointercancel`, and a long press can still become a drag.
      if (pointerType === "mouse" && !event.defaultPrevented) cancel();
    },
    options,
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      // The key ends the gesture, and not the dialog around the table.
      event.preventDefault();
      event.stopPropagation();
      cancel();
    },
    { ...options, capture: true },
  );
  return () => tracking.abort();
}
