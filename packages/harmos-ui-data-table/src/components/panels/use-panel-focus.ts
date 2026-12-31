import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from "react";

import { type Table } from "../../core/table";
import { useTable } from "../../core/table-context";
import { findInTable } from "../../features/focus/utils/find-element";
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
 * The sort button. It is the first button of the toolbar that opens a menu, so its `aria-haspopup`
 * tells it apart from the triggers of the panels before it.
 */
const SORT_BUTTON = '[data-toolbar-group] button[aria-haspopup="menu"]';

/**
 * Returns the button that gets the focus if the one that opened the panel is gone. Above cards without
 * a toolbar, the filter button leaves with the last rule, so a button beside it stands in.
 */
function findReturnButton(table: Table, name: DropdownName) {
  return (
    findTrigger(table, name) ??
    findTrigger(table, "columns") ??
    findInTable(table, SORT_BUTTON)
  );
}

/**
 * Moves the focus into a panel that opens, and back to the element that opened it. If that element
 * is gone, for example an item of a menu, a button in the toolbar gets the focus.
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

    // A press on the trigger closes the panel with the focus on the trigger. If the trigger leaves
    // the page too, its focus is gone before the cleanup, so the store tells of the closing first.
    let focusedTrigger: HTMLElement | null = null;
    const stopWaiting = table.store.subscribe(() => {
      if (table.store.getState().openPanel === name) return;
      stopWaiting();
      const trigger = findTrigger(table, name);
      if (trigger === document.activeElement) focusedTrigger = trigger;
    });
    return () => {
      stopWaiting();
      if (focusedTrigger?.isConnected === false) {
        findReturnButton(table, name)?.focus();
        return;
      }
      if (!hadFocusRef.current) return;
      const isThere = opener?.isConnected === true && opener !== document.body;
      (isThere ? opener : findReturnButton(table, name))?.focus();
    };
  }, [table, name]);
}
