import { type FocusEvent, type RefObject, useLayoutEffect } from "react";

import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import { type FocusTarget } from "../../features/focus/types";
import getFocusGrid, {
  getCellAt,
  readGridInput,
} from "../../features/focus/utils/get-focus-grid";
import { findTitle } from "../../features/focus/utils/header-targets";
import isSameTarget from "../../features/focus/utils/is-same-target";
import { HAS_LAYOUT } from "../shell/has-layout";
import { hasShownColumn } from "./control-columns";

/** Returns the part with the Tab key: the last focused one, or else the first cell in the page. */
const selectTabStop = createSelector(
  (table: Table) => {
    const { focused } = table.store.getState();
    const hasCells = hasShownColumn(table);
    // With a focused part, the rows and the columns decide nothing here, because the features move
    // the focus if that part does not show any more. A checkbox of a row stays focused without a
    // column, but the table draws no row then.
    if (focused != null && (hasCells || focused.kind !== "cell")) {
      return { focused, hasCells };
    }
    const { firstRowIndex, firstColumnIndex } = table.selectors.renderRange();
    return {
      focused: null,
      hasCells,
      firstRowIndex,
      firstColumnIndex,
      ...readGridInput(table),
    };
  },
  (input, table): FocusTarget | null => {
    if (input.focused != null) return input.focused;
    const { pinnedRows, columns } = input;
    const { firstRowIndex = 0, firstColumnIndex = 0 } = input;
    const grid = getFocusGrid(table);
    // A scroll takes the first row and column out of the page, except the pinned ones.
    const rowIndex = pinnedRows?.top?.[0] == null ? firstRowIndex : 0;
    const firstColumn = columns?.byField.get(grid.fields[0] ?? "");
    const columnIndex = firstColumn?.pinnedSide == null ? firstColumnIndex : 0;
    const cell = input.hasCells
      ? getCellAt(table, grid, rowIndex, columnIndex)
      : null;
    return (
      cell ??
      findTitle(table, "header", columnIndex, 1) ??
      // Above cards, only the filters stand, so without a card the first filter takes the Tab key.
      findTitle(table, "headerFilter", columnIndex, 1)
    );
  },
);

/** Whether a part of the table is the one that the Tab key reaches. */
export function useIsTabStop(target: FocusTarget): boolean {
  return useTableValue((table) => isSameTarget(selectTabStop(table), target));
}

/** Gives the focus to an element that stands in its place already, and keeps it in view. */
function focusElement(element: HTMLElement) {
  // A click must not move what is under the pointer.
  element.focus({ preventScroll: true });
  // Without a height, the page scrolls and not the table, so the table does not follow the keys.
  if (HAS_LAYOUT && element.matches(":focus-visible")) {
    element.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

/** Returns the control that takes the Tab key and the focus for an element. Null without one. */
function findControl(element: HTMLElement) {
  // An open menu puts focus guards beside its button. They have a `tabIndex` of 0 too.
  return element.querySelector<HTMLElement>(
    '[tabindex="0"]:not([data-base-ui-focus-guard])',
  );
}

/** Gives the Tab key to the control in an element, or else to the element. Returns the control. */
function placeTabStop(element: HTMLElement) {
  const control = findControl(element);
  const tabIndex = control == null ? 0 : -1;
  // `watchControl` hears each write, so an equal value would call it without an end.
  if (element.tabIndex !== tabIndex) element.tabIndex = tabIndex;
  return control;
}

/** Whether the focused control went away or is disabled. A disabled button hears no key. */
function isFocusLost(element: HTMLElement) {
  const { activeElement, body } = document;
  if (activeElement == null || activeElement === body) return true;
  return element.contains(activeElement) && activeElement.matches(":disabled");
}

/**
 * Follows the control in the tab stop, because an action can remove or disable its own button. The
 * element then takes the Tab key and the focus, until a control is back.
 */
function watchControl(element: HTMLElement, hasFocus: boolean): () => void {
  let isStandIn = false;
  const observer = new MutationObserver(() => {
    const control = placeTabStop(element);
    if (!hasFocus) return;
    if (isFocusLost(element)) {
      isStandIn = control == null;
      focusElement(control ?? element);
    } else if (
      isStandIn &&
      control != null &&
      document.activeElement === element
    ) {
      isStandIn = false;
      control.focus({ preventScroll: true });
    }
  });
  observer.observe(element, {
    attributeFilter: ["disabled", "tabindex"],
    childList: true,
    subtree: true,
  });
  return () => observer.disconnect();
}

/**
 * Makes an element a part that the arrow keys reach. The element takes the Tab key and the focus
 * while the state names it. If it holds a control with `tabIndex` 0, the control takes both, so
 * the table has one tab stop. Render the element with `tabIndex={-1}` and the returned `onFocus`.
 *
 * `refreshKey` looks for the control again, for example after the end of an edit. With null, the
 * element leaves the focus to its content, for example to an editor.
 */
export default function useFocusTarget(
  ref: RefObject<HTMLElement | null>,
  target: FocusTarget,
  refreshKey: string | number | null = 0,
): (event: FocusEvent<HTMLElement>) => void {
  const table = useTable();
  const isTabStop = useIsTabStop(target);
  const hasFocus = useTableValue(
    ({ store }) => isTabStop && store.getState().hasFocus,
  );

  useLayoutEffect(() => {
    const element = ref.current;
    if (element == null || !isTabStop || refreshKey == null) return undefined;
    const control = placeTabStop(element);
    if (hasFocus && !element.contains(document.activeElement)) {
      focusElement(control ?? element);
    } else if (control != null && document.activeElement === element) {
      control.focus({ preventScroll: true });
    }
    // Only the one tab stop of the table comes here, so the table has one observer.
    const stopWatching = watchControl(element, hasFocus);
    return () => {
      stopWatching();
      element.tabIndex = -1;
    };
  }, [ref, isTabStop, hasFocus, refreshKey]);

  return (event) => {
    const { currentTarget: element } = event;
    // React also sends the focus of a menu or a dialog that the part opened.
    if (!element.contains(event.target)) return;
    const { store, events } = table;
    store.batch(() => {
      const isSame = isSameTarget(store.getState().focused, target);
      store.setState({
        hasFocus: true,
        ...(isSame ? null : { focused: target }),
      });
      if (!isSame) events.publish("focusChange", target);
    });
    // A click beside the control focuses the element. In a new tab stop, the effect moves it on.
    if (event.target !== element || refreshKey == null) return;
    findControl(element)?.focus({ preventScroll: true });
  };
}
