import { type RefObject, useCallback, useEffect, useRef } from "react";

/** What can open or close a dropdown with its own click. */
const BUTTONS =
  'button, input, label, [role="button"], [role="switch"], [role="checkbox"], [role^="menuitem"]';

/**
 * Returns the handler of a press outside of a dropdown. It closes the dropdown at once, or after the
 * click if the press is on a button: a button that closes the dropdown itself would open it again.
 */
export default function useCloseOutside(
  dropdownRef: RefObject<HTMLElement | null>,
  onClose: () => void,
): (event: PointerEvent) => void {
  const waitingRef = useRef<AbortController | null>(null);
  // The click has closed the dropdown, or has opened another one in its place.
  useEffect(() => () => waitingRef.current?.abort(), []);

  return useCallback(
    ({ target }: PointerEvent) => {
      function close() {
        const { activeElement } = document;
        // A field applies its typed text on blur. Without the focus in the dropdown, its button gets
        // none back, so the page does not scroll to it.
        if (
          activeElement instanceof HTMLElement &&
          dropdownRef.current?.contains(activeElement)
        ) {
          activeElement.blur();
        }
        onClose();
      }

      waitingRef.current?.abort();
      if (!(target instanceof Element) || target.closest(BUTTONS) == null) {
        close();
        return;
      }
      const waiting = new AbortController();
      waitingRef.current = waiting;
      const { signal } = waiting;
      // The timer runs after every handler of the click.
      const closeLater = () => {
        const timer = setTimeout(close);
        signal.addEventListener("abort", () => clearTimeout(timer));
      };
      // Without a click, for example after a drag off the button, the next input starts anew.
      for (const type of ["pointerdown", "keydown"] as const) {
        window.addEventListener(type, () => waiting.abort(), {
          capture: true,
          signal,
        });
      }
      window.addEventListener("click", closeLater, {
        capture: true,
        once: true,
        signal,
      });
    },
    [dropdownRef, onClose],
  );
}
