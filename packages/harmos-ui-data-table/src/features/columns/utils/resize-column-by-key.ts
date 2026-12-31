import { type KeyboardEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import isForwardArrow from "../../../core/utils/is-forward-arrow";
import { clampWidth } from "./share-width";

/** In pixels, for each key press. */
const RESIZE_STEP = 10;

/** Resizes a column with Alt, Shift and an arrow on its title. Towards the end is wider. */
export default function resizeColumnByKey(
  table: Table,
  field: string,
  event: KeyboardEvent & TableDomEvent,
): void {
  if (event.defaultTablePrevented === true) return;
  if (!event.altKey || !event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  // Alt and an arrow without Shift move the column, so the move must skip this key.
  event.defaultTablePrevented = true;

  const column = table.api.getColumn(field);
  if (column == null || column.resizable === false) return;
  if (table.store.getProps().disableColumnResize === true) return;
  const { computedWidth, minWidth, maxWidth } = column;
  const step = isForwardArrow(table, event.key) ? RESIZE_STEP : -RESIZE_STEP;
  const width = clampWidth(computedWidth + step, minWidth, maxWidth);
  if (width === computedWidth) return;
  table.store.batch(() => {
    // One key press is a whole drag: `columnResize` starts it and `setColumnWidth` ends it.
    table.events.publish("columnResize", { field, width }, event);
    table.api.setColumnWidth(field, width);
  });
}
