import { type PointerEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import ignoreNextClick from "../../../core/utils/ignore-next-click";
import { type RowId } from "../../rows/types";
import { type CellSelectionModel } from "../types";
import { countCells, getPageSelection, mergeCells } from "./cell-blocks";
import { type CellSelection } from "./create-cell-selection";
import { getSingleCell } from "./get-copy-text";
import { getDraggedFill } from "./get-fill-cells";
import { onPointerRelease, type PointerGesture } from "./pointer-gesture";
import runFill, { type FillCell } from "./run-fill";

/** Marks the handle in the corner of the selection, so the table finds it under the pointer. */
export const FILL_HANDLE_ATTRIBUTE = "data-fill-handle";

function isOnHandle({ target }: { target: EventTarget }) {
  if (!(target instanceof Element)) return false;
  return target.closest(`[${FILL_HANDLE_ATTRIBUTE}]`) != null;
}

/** Returns the cells that would change, to show them during the drag. */
function toPreview(fill: ReadonlyArray<FillCell>): CellSelectionModel | null {
  if (fill.length === 0) return null;
  const preview = new Map<RowId, Set<string>>();
  for (const { to } of fill) {
    const fields = preview.get(to.id);
    if (fields == null) preview.set(to.id, new Set([to.field]));
    else fields.add(to.field);
  }
  return preview;
}

/** Fills the neighbour cells while a person drags the handle, if `cellSelectionFillHandle` is on. */
export default function subscribeFillHandle(
  table: Table,
  cells: CellSelection,
  gesture: PointerGesture,
): ReadonlyArray<() => void> {
  const { events, store } = table;
  let fill: ReadonlyArray<FillCell> | null = null;
  let stopWaiting: (() => void) | null = null;

  function finish(isCanceled: boolean) {
    const filled = fill ?? [];
    const { fillPreview } = store.getState();
    fill = null;
    store.setState({ fillPreview: null });
    // The click after a fill inside of one row goes to the row, and `onRowClick` would run.
    if (!isCanceled) ignoreNextClick();
    if (isCanceled || fillPreview == null || !runFill(table, filled)) return;
    cells.set(mergeCells(cells.get(), fillPreview));
  }

  function press(event: PointerEvent & TableDomEvent) {
    const { cellSelection, cellSelectionFillHandle } = store.getProps();
    if (cellSelection !== true || cellSelectionFillHandle !== true) return;
    if (event.defaultTablePrevented === true || event.button !== 0) return;
    if (!isOnHandle(event)) return;
    // The handle belongs to a cell, which must not take the focus or start a new selection.
    event.defaultTablePrevented = true;
    event.preventDefault();
    // Without a block, the handle stands at the focused cell, which can be another one than the
    // selected cell. The fill starts there, so this cell becomes the selection.
    const hasBlock = countCells(getPageSelection(table)) > 1;
    const cell = hasBlock ? null : getSingleCell(table);
    if (cell != null) cells.selectOnly(cell);
    gesture.isDrag = true;
    fill = [];
    stopWaiting?.();
    stopWaiting = onPointerRelease(event, finish);
  }

  return [
    events.subscribe("cellPointerDown", ({ event }) => press(event)),
    events.subscribe("cellPointerEnter", ({ params: { id, field }, event }) => {
      if (fill == null) return;
      if ((event.buttons & 1) === 0) {
        // A menu of the browser took the release, so no pointer holds the handle.
        stopWaiting?.();
        finish(true);
        return;
      }
      event.defaultTablePrevented = true;
      fill = getDraggedFill(table, { id, field });
      store.setState({ fillPreview: toPreview(fill) });
    }),
    events.subscribe("cellClick", ({ event }) => {
      if (isOnHandle(event)) event.defaultTablePrevented = true;
    }),
    () => {
      stopWaiting?.();
      fill = null;
    },
  ];
}
