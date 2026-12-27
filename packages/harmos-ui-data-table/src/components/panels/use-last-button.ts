import { type RefObject, useEffect, useRef } from "react";

/**
 * Returns a ref with the button of the last click, or null if the last click or key was elsewhere.
 * Safari gives a clicked button no focus, so `document.activeElement` does not tell which one opened
 * a dropdown.
 */
export default function useLastButton(): RefObject<HTMLButtonElement | null> {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const watching = new AbortController();
    const options = { capture: true, signal: watching.signal };

    // At the window, it runs before the handler of the app that opens the dropdown.
    function remember({ target }: MouseEvent) {
      buttonRef.current =
        target instanceof Element ? target.closest("button") : null;
    }
    function forget() {
      buttonRef.current = null;
    }

    window.addEventListener("click", remember, options);
    // Enter and the space bar send a click after their key.
    window.addEventListener("keydown", forget, options);
    return () => watching.abort();
  }, []);
  return buttonRef;
}
