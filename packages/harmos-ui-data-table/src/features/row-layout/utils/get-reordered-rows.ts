import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type RowMove } from "./get-row-move";

/**
 * Returns all rows with the moved ones at their new place, branch by branch. Groups are ordered by
 * their first row, so rows that stand together keep every other group where it was.
 */
export default function getReorderedRows(
  table: Table,
  { target, position }: RowMove,
  movedRows: ReadonlyMap<RowId, object>,
): ReadonlyArray<object> {
  const { nodes } = table.selectors.rowTree();
  // The rows that still wait for their place.
  const restRows = new Map(table.api.getRowModels());
  for (const id of movedRows.keys()) restRows.delete(id);
  const rows: Array<object> = [];
  let isPlaced = false;

  function placeMovedRows() {
    for (const row of movedRows.values()) rows.push(row);
    isPlaced = true;
  }

  function addBranch(id: RowId) {
    const isTarget = id === target.id;
    if (isTarget && position === "above") placeMovedRows();
    const row = restRows.get(id);
    if (row !== undefined) {
      rows.push(row);
      restRows.delete(id);
    }
    for (const child of nodes.get(id)?.children ?? []) addBranch(child);
    if (isTarget && position !== "above") placeMovedRows();
  }

  addBranch(ROOT_ROW_ID);
  // A row that the tree leaves out, for example one with the path of another row, stays in the data.
  for (const row of restRows.values()) rows.push(row);
  // The save can take the target away, and then the moved rows stand at the end.
  if (!isPlaced) placeMovedRows();
  return rows;
}
