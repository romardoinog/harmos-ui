import { type RefCallback, useCallback, useRef } from "react";

/**
 * Returns the `ref` of an input that goes away with a form reset. Base UI keeps a typed text through
 * a reset, so a field with typed text counts the resets in its `key`, and a new field replaces the
 * old one. If the old input had the focus, the new one gets it.
 */
export default function useKeptFocus(): RefCallback<HTMLInputElement> {
  const lastFocused = useRef<HTMLInputElement>(null);
  return useCallback((input: HTMLInputElement) => {
    const last = lastFocused.current;
    // React also attaches the same input again, and that one takes no focus.
    if (last != null && last !== input) input.focus();
    return () => {
      lastFocused.current = input.matches(":focus") ? input : null;
    };
  }, []);
}
