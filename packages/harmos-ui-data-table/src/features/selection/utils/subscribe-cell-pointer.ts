import { type PointerEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import ignoreNextClick from "../../../core/utils/ignore-next-click";
import { type CellParams } from "../../../types/column";
import { type CellCoordinates, type CellSelectionModel } from "../types";
import { EMPTY_CELL_SELECTION, isCellSelectable } from "./cell-blocks";
import { type CellSelection } from "./create-cell-selection";
import { onPointerRelease, type PointerGesture } from "./pointer-gesture";

/** What a pointer that is down can turn into a selection. */
interface PressedPointer {
  start: CellCoordinates;
  /** The cells that stay selected next to the dragged block. */
  base: CellSelectionModel;
}

/** Selects cells with a click and by dragging, if `cellSelection` is on. */
export default function subscribeCellPointer(
  table: Table,
  cells: CellSelection,
  gesture: PointerGesture,
): ReadonlyArray<() => void> {
  const { events, store } = table;
  let pressed: PressedPointer | null = null;
  let focusedBefore: CellCoordinates | null = null;
  let stopWaiting: (() => void) | null = null;

  function getFocusedCell() {
    const { focused } = store.getState();
    return focused?.kind === "cell" ? focused : null;
  }

  function press(params: CellParams, event: PointerEvent & TableDomEvent) {
    if (event.defaultTablePrevented === true) return;
    gesture.isDrag = false;
    pressed = null;
    if (store.getProps().cellSelection !== true || event.button !== 0) return;
    // The focus moves to this cell now, and a range with Shift starts at the one before.
    focusedBefore = getFocusedCell();
    // A finger scrolls, and in an editor a drag selects text.
    if (event.pointerType === "touch" || params.cellMode === "edit") return;
    const { id, field } = params;
    if (!isCellSelectable(table, { id, field })) return;
    const keepsOthers = event.ctrlKey || event.metaKey;
    pressed = {
      start: event.shiftKey && focusedBefore != null ? focusedBefore : params,
      base: keepsOthers ? cells.get() : EMPTY_CELL_SELECTION,
    };
    stopWaiting?.();
    stopWaiting = onPointerRelease(event, (isCanceled) => {
      pressed = null;
      // The click after a drag inside of one row goes to the row, and `onRowClick` would run.
      if (gesture.isDrag && !isCanceled) ignoreNextClick();
    });
  }

  return [
    events.subscribe("cellPointerDown", ({ params, event }) =>
      press(params, event),
    ),
    events.subscribe("cellPointerEnter", ({ params: { id, field }, event }) => {
      const isDown = (event.buttons & 1) === 1;
      if (pressed == null || !isDown) return;
      if (event.defaultTablePrevented === true) return;
      gesture.isDrag = true;
      const { start, base } = pressed;
      cells.dragTo({ id: start.id, field: start.field }, { id, field }, base);
    }),
    events.subscribe("cellClick", ({ params, event }) => {
      const from = focusedBefore ?? getFocusedCell();
      focusedBefore = null;
      if (event.defaultTablePrevented === true || gesture.isDrag) return;
      if (store.getProps().cellSelection !== true || event.button !== 0) return;
      if (params.cellMode === "edit") return;
      const cell = { id: params.id, field: params.field };
      if (event.shiftKey && from != null) cells.extend(from, cell);
      else if (event.ctrlKey || event.metaKey) cells.toggle(cell);
      else cells.selectOnly(cell);
    }),
    () => stopWaiting?.(),
  ];
}
