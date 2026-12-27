import { type FocusEvent } from "react";

import { type TableDomEvent } from "../../core/create-events";
import { type Table } from "../../core/table";
import { type CellCoordinates } from "../../features/selection/types";

/** Whether an element belongs to the open edit: to its cell, or to its row in row mode. */
export function isInEdit(
  { api, store }: Table,
  { id, field }: CellCoordinates,
  element: EventTarget | null,
): boolean {
  const isRowMode = store.getProps().editMode === "row";
  const edited = isRowMode
    ? api.getRowElement(id)
    : api.getCellElement(id, field);
  return element instanceof Node && edited?.contains(element) === true;
}

/**
 * Ends the open edit of a cell, or of its row in row mode, after the focus left a list or the
 * formula bar. It sends the blur of a cell, so the app gets the same reason as for a click
 * elsewhere, and can keep the edit open.
 */
export default function endEdit(
  { api, events }: Table,
  { id, field }: CellCoordinates,
  event: FocusEvent & TableDomEvent,
): void {
  const params = api.getCellParams(id, field);
  if (params?.cellMode !== "edit") return;
  // The editor stopped this event itself, until the new place of the focus was known.
  event.defaultTablePrevented = false;
  events.publish("cellBlur", { params, event }, event);
}
