import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type SyntheticEvent,
  useMemo,
} from "react";

import { type TableDomEvent } from "../../core/create-events";
import { useTable } from "../../core/table-context";
import { type RowId } from "../../features/rows/types";

/**
 * Whether an event comes from a menu or a dialog that a cell opened. React sends it to the cell,
 * although the browser shows it elsewhere.
 */
export function isFromPortal({ currentTarget, target }: SyntheticEvent) {
  return !(target instanceof Node && currentTarget.contains(target));
}

/** Marks a cell whose focus comes from a press. The keys and the loss of the focus end that. */
const PRESSED_ATTRIBUTE = "data-pressed";

/**
 * Takes the mark away at the end of a press that has not given the cell the focus, for example the
 * choice of a cell for a formula. Such a cell sends no blur later.
 */
function clearPressWithoutFocus({ currentTarget }: SyntheticEvent) {
  if (currentTarget.ownerDocument.activeElement === currentTarget) return;
  currentTarget.removeAttribute(PRESSED_ATTRIBUTE);
}

/** Returns the handlers of the element of a cell. They send the browser events to the features. */
export default function useCellEvents(id: RowId, field: string) {
  const { api, events } = useTable();
  return useMemo(() => {
    const read = (event: SyntheticEvent) =>
      isFromPortal(event) ? null : api.getCellParams(id, field);

    return {
      onClick(event: MouseEvent & TableDomEvent) {
        const params = read(event);
        if (params == null) return;
        clearPressWithoutFocus(event);
        events.publish("cellClick", { params, event }, event);
      },
      onDoubleClick(event: MouseEvent & TableDomEvent) {
        const params = read(event);
        if (params == null) return;
        events.publish("cellDoubleClick", { params, event }, event);
      },
      onKeyDown(event: KeyboardEvent & TableDomEvent) {
        const params = read(event);
        if (params == null) return;
        event.currentTarget.removeAttribute(PRESSED_ATTRIBUTE);
        events.publish("cellKeyDown", { params, event }, event);
      },
      onPointerDown(event: PointerEvent & TableDomEvent) {
        const params = read(event);
        if (params == null) return;
        // A finger can also start a scroll here, which gives the cell no focus.
        if (event.pointerType !== "touch") {
          event.currentTarget.setAttribute(PRESSED_ATTRIBUTE, "");
        }
        events.publish("cellPointerDown", { params, event }, event);
      },
      onPointerUp(event: PointerEvent) {
        if (isFromPortal(event)) return;
        // After a tap, the focus comes only between this event and the click.
        if (event.pointerType === "touch") {
          event.currentTarget.setAttribute(PRESSED_ATTRIBUTE, "");
        } else {
          clearPressWithoutFocus(event);
        }
      },
      onPointerEnter(event: PointerEvent & TableDomEvent) {
        const params = read(event);
        if (params == null) return;
        events.publish("cellPointerEnter", { params, event }, event);
      },
      onBlur(event: FocusEvent & TableDomEvent) {
        if (event.target === event.currentTarget) {
          event.currentTarget.removeAttribute(PRESSED_ATTRIBUTE);
        }
        const params = read(event);
        if (params?.cellMode !== "edit") return;
        events.publish("cellBlur", { params, event }, event);
      },
    };
  }, [api, events, id, field]);
}
