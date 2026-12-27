import { type DataTableProps } from "../../../types/props";
import { type RowId, type RowUpdate } from "../types";
import readRowId from "./read-row-id";

/** Joins the row and the new fields in a new object, without the `_action` of the update. */
function mergeRow(row: object | undefined, update: object): object {
  const merged = { ...row, ...update };
  Reflect.deleteProperty(merged, "_action");
  return merged;
}

/** Returns the rows after the updates, or the same map if no update changes a row. */
export default function getUpdatedRows(
  props: DataTableProps,
  rowsById: ReadonlyMap<RowId, object>,
  updates: ReadonlyArray<RowUpdate>,
): ReadonlyMap<RowId, object> {
  const next = new Map(rowsById);
  let hasChanged = false;
  for (const update of updates) {
    if (update._action === "replace") {
      next.set(readRowId(props, update.row), update.row);
      hasChanged = true;
      continue;
    }
    const id = readRowId(props, update);
    if (update._action === "delete") {
      hasChanged = next.delete(id) || hasChanged;
      continue;
    }
    next.set(id, mergeRow(next.get(id), update));
    hasChanged = true;
  }
  return hasChanged ? next : rowsById;
}
