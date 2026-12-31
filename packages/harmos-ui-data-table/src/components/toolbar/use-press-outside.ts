import { type RefObject, useEffect, useRef } from "react";

/** The events that end a press: a click of any button, the menu of the browser, a scroll. */
const PRESS_ENDS = [
  "click",
  "auxclick",
  "contextmenu",
  "pointercancel",
] as const;

/**
 * Runs `onPressEnd` after a press outside of an element has ended. At its start, a part that goes
 * away could move the page, and the click would then reach another element. The returned ref is true
 * during such a press.
 */
export default function usePressOutside(
  elementRef: RefObject<Element | null>,
  isActive: boolean,
  onPressEnd: () => void,
): RefObject<boolean> {
  const isPressingRef = useRef(false);
  useEffect(() => {
    if (!isActive) return;
    const watching = new AbortController();
    const options = { capture: true, signal: watching.signal };

    function startPress({ target }: PointerEvent) {
      const isInside =
        target instanceof Node && elementRef.current?.contains(target) === true;
      isPressingRef.current = !isInside;
    }
    function endPress() {
      if (!isPressingRef.current) return;
      isPressingRef.current = false;
      onPressEnd();
    }

    // A press on the scrollbar of the page can end without an event.
    function forgetPress() {
      isPressingRef.current = false;
    }

    window.addEventListener("pointerdown", startPress, options);
    window.addEventListener("keydown", forgetPress, options);
    for (const type of PRESS_ENDS) {
      window.addEventListener(type, endPress, options);
    }
    return () => {
      isPressingRef.current = false;
      watching.abort();
    };
  }, [elementRef, isActive, onPressEnd]);
  return isPressingRef;
}
