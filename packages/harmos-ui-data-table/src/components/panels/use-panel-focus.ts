import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from "react";

import { useTable } from "../../core/table-context";
import { type DropdownName, findTrigger } from "./Dropdown";

/** Marks the part of a panel whose first control takes the focus when the panel opens. */
export const PANEL_FOCUS_ATTRIBUTE = "data-panel-focus";

// While the focus is outside, the portal gives each control -1 and keeps its own value in
// `data-tabindex`.
const FIRST_CONTROL = `[${PANEL_FOCUS_ATTRIBUTE}] :is(input, button):is([data-tabindex=""], [data-tabindex="0"], :not([tabindex="-1"]))`;

/** On a touch screen, a focused input would open the keyboard over the panel. */
function isTouchScreen() {
  if (typeof matchMedia !== "function") return false;
  return matchMedia("(pointer: coarse)").matches;
}

/**
 * Moves the focus into a panel that opens, and back to the element that opened it. If that element
 * is gone, for example an item of a menu, the trigger in the toolbar gets the focus.
 */
export default function usePanelFocus(
  panelRef: RefObject<HTMLElement | null>,
  name: DropdownName,
  /** False for a panel that is open from the start, because a page must not start inside of it. */
  takesFocus: boolean,
): void {
  const table = useTable();
  const hadFocusRef = useRef(false);

  // Before the browser removes the panel, its element still has the focus.
  useLayoutEffect(() => {
    const element = panelRef.current;
    return () => {
      hadFocusRef.current = element?.contains(document.activeElement) === true;
    };
  }, [panelRef]);

  const moveIn = useEffectEvent(() => {
    const element = panelRef.current;
    if (!takesFocus || element == null) return;
    const control = isTouchScreen()
      ? null
      : element.querySelector<HTMLElement>(FIRST_CONTROL);
    // The panel finds its place a moment later, and the page must not scroll to where it is now.
    (control ?? element).focus({ preventScroll: true });
  });

  useEffect(() => {
    const { activeElement } = document;
    const opener = activeElement instanceof HTMLElement ? activeElement : null;
    moveIn();
    return () => {
      if (!hadFocusRef.current) return;
      const isThere = opener?.isConnected === true && opener !== document.body;
      (isThere ? opener : findTrigger(table, name))?.focus();
    };
  }, [table, name]);
}
