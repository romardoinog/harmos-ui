import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

/**
 * Holds the value of a control, controlled or not. If the form around `elementRef`, or the form
 * with the id `formId`, resets, an own value goes back to its present default, as in a native
 * input. A controlled value stays. The third entry counts the resets. `onReset` receives the reset
 * event and the value after it.
 */
export default function useFormValue<Value>(
  elementRef: RefObject<Element | null>,
  value: Value | undefined,
  defaultValue: Value,
  formId?: string,
  onReset?: (event: Event, value: Value) => void,
) {
  // An object, so that a reset renders the control again also if its value stays the same. The
  // browser changes `checked` of the hidden input, and only a new render puts it back.
  const [state, setState] = useState({ own: defaultValue, resets: 0 });
  const latest = useRef({ value, defaultValue, onReset });

  // A form action can save the form, and the app then passes the saved value as the new default.
  useLayoutEffect(() => {
    latest.current = { value, defaultValue, onReset };
  });

  useEffect(() => {
    let timer: number | undefined;
    const handleReset = (event: Event) => {
      const form = event.target;
      if (!(form instanceof Node)) return;
      // A control with the `form` prop belongs to that form and not to the one around it.
      if (formId != null) {
        if (document.getElementById(formId) !== form) return;
      } else if (!form.contains(elementRef.current)) return;
      // The browser resets the inputs after this event, so the new render has to wait for that.
      timer = window.setTimeout(() => {
        if (event.defaultPrevented) return;
        const { value: controlled, defaultValue: own } = latest.current;
        setState(({ resets }) => ({ own, resets: resets + 1 }));
        latest.current.onReset?.(
          event,
          controlled === undefined ? own : controlled,
        );
      });
    };
    // The capture phase also gets an event that a handler of the app stops.
    document.addEventListener("reset", handleReset, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("reset", handleReset, true);
    };
  }, [elementRef, formId]);

  const setValue = (next: Value) =>
    setState(({ resets }) => ({ own: next, resets }));
  const current = value === undefined ? state.own : value;
  return [current, setValue, state.resets] as const;
}
