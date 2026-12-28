import { type RefObject, useEffect, useRef, useState } from "react";

/**
 * Holds the value of a control, controlled or not. If the form around `elementRef` resets, an own
 * value goes back to its default, as in a native input. A controlled value stays.
 */
export default function useFormValue<Value>(
  elementRef: RefObject<Element | null>,
  value: Value | undefined,
  defaultValue: Value,
) {
  // An object, so that a reset renders the control again also if its value stays the same. The
  // browser changes `checked` of the hidden input, and only a new render puts it back.
  const [state, setState] = useState({ own: defaultValue });
  const firstValue = useRef(defaultValue);

  useEffect(() => {
    let timer: number | undefined;
    const handleReset = (event: Event) => {
      const form = event.target;
      if (!(form instanceof Node) || !form.contains(elementRef.current)) return;
      // The browser resets the inputs after this event, so the new render has to wait for that.
      timer = window.setTimeout(() => {
        if (!event.defaultPrevented) setState({ own: firstValue.current });
      });
    };
    document.addEventListener("reset", handleReset);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("reset", handleReset);
    };
  }, [elementRef]);

  const setValue = (next: Value) => setState({ own: next });
  return [value === undefined ? state.own : value, setValue] as const;
}
