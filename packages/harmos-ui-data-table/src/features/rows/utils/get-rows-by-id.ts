import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../types";
import readRowId from "./read-row-id";

/** Returns the rows by id, in the given order. */
export default function getRowsById(
  props: DataTableProps,
  rows: ReadonlyArray<object>,
): ReadonlyMap<RowId, object> {
  const rowsById = new Map<RowId, object>();
  for (const row of rows) rowsById.set(readRowId(props, row), row);
  return rowsById;
}
