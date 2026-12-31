import { type RowId } from "../../features/rows/types";
import { type Table } from "../table";

/** Puts the ids of the pinned rows before and after a list of rows, in the order of the screen. */
export default function addPinnedRowIds(
  { api, store }: Table,
  rowIds: ReadonlyArray<RowId>,
): ReadonlyArray<RowId> {
  const { top = [], bottom = [] } = store.getProps().pinnedRows ?? {};
  // The same list, so a selector does not compute again.
  if (top.length === 0 && bottom.length === 0) return rowIds;
  return [
    ...top.map((row) => api.getRowId(row)),
    ...rowIds,
    ...bottom.map((row) => api.getRowId(row)),
  ];
}
