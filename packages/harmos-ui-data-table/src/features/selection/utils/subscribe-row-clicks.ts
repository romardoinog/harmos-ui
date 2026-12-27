import { type MouseEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { CHECK_FIELD } from "../../../core/fields";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type RowRange } from "./create-row-range";
import { type RowSelection } from "./create-row-selection";
import { type PointerGesture } from "./pointer-gesture";
import { selectSelectAllState } from "./select-all-rows";

/**
 * Drops the text that the browser marks from another row up to a click with Shift. A copy would
 * take this text and not the rows. A person can still mark text inside of one row.
 */
function dropMarkedText({ currentTarget }: MouseEvent) {
  const marked = window.getSelection();
  if (marked == null || currentTarget.contains(marked.anchorNode)) return;
  marked.removeAllRanges();
}

/**
 * Selects rows with a click on the row, on its checkbox and on the one in the title. With
 * `cellSelection`, only the checkboxes count.
 */
export default function subscribeRowClicks(
  table: Table,
  { rows, range }: { rows: RowSelection; range: RowRange },
  gesture: PointerGesture,
): ReadonlyArray<() => void> {
  const { events } = table;
  const { getProps } = table.store;
  let checkboxEvent: TableDomEvent | null = null;

  function click(id: RowId, event: MouseEvent, isCheckbox: boolean) {
    const isAdding =
      event.ctrlKey ||
      event.metaKey ||
      isCheckbox ||
      getProps().checkboxSelection === true;
    if (event.shiftKey) {
      dropMarkedText(event);
      const options = { fromId: null, keepsOthers: isAdding };
      if (range.extend(id, options)) return;
    }
    if (isAdding) range.toggle(id);
    else range.toggleOnly(id);
  }

  return [
    events.subscribe("cellClick", ({ params: { id, field }, event }) => {
      if (field !== CHECK_FIELD || event.defaultTablePrevented === true) return;
      if (getProps().rowSelection === false) return;
      // The row gets the same browser event, and the click counts once.
      checkboxEvent = event;
      click(id, event, true);
    }),
    events.subscribe("rowClick", ({ params: { id }, event }) => {
      const { cellSelection, rowSelection, disableRowSelectionOnClick } =
        getProps();
      const isDone = event === checkboxEvent || gesture.isDrag;
      checkboxEvent = null;
      gesture.isDrag = false;
      if (isDone || event.defaultTablePrevented === true) return;
      if (rowSelection === false || disableRowSelectionOnClick === true) return;
      // The click selects a cell, and a copy or a paste would take a selected row before it.
      if (cellSelection === true) return;
      if (event.button === 0) click(id, event, false);
    }),
    events.subscribe("headerClick", ({ field, event }) => {
      if (field !== CHECK_FIELD || event.defaultTablePrevented === true) return;
      const { rowSelection, checkboxSelectionVisibleOnly } = getProps();
      if (rowSelection === false) return;
      const isSelected = selectSelectAllState(table) !== "all";
      rows.selectAll(isSelected, checkboxSelectionVisibleOnly === true);
    }),
  ];
}
