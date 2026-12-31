import { type PointerEvent } from "react";

/** What the pointer does now. The handlers of the rows, the cells and the fill share it. */
export interface PointerGesture {
  /** After a drag, the browser still reports a click, which must not select anything. */
  isDrag: boolean;
}

/** Runs once after the person lets go, also outside of the table. Returns the clean-up. */
export function onPointerRelease(
  { currentTarget, pointerId }: PointerEvent,
  handleRelease: (isCanceled: boolean) => void,
): () => void {
  const page = currentTarget.ownerDocument;
  const waiting = new AbortController();
  const options = { signal: waiting.signal };

  function handleEnd(event: globalThis.PointerEvent) {
    if (event.pointerId !== pointerId) return;
    waiting.abort();
    handleRelease(event.type !== "pointerup");
  }

  page.addEventListener("pointerup", handleEnd, options);
  page.addEventListener("pointercancel", handleEnd, options);
  // A menu of the browser can take the release. The next press then ends the old gesture.
  page.addEventListener("pointerdown", handleEnd, {
    ...options,
    capture: true,
  });
  return () => waiting.abort();
}
