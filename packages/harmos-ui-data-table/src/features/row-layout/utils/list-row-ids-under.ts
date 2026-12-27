import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";

/** Lists the rows of the app in a branch, with the row at its top. Generated groups are left out. */
export default function listRowIdsUnder(
  table: Table,
  id: RowId,
): ReadonlyArray<RowId> {
  const { nodes } = table.selectors.rowTree();
  const rows = table.api.getRowModels();
  const ids: Array<RowId> = [];
  function addBranch(branchId: RowId) {
    if (rows.has(branchId)) ids.push(branchId);
    for (const child of nodes.get(branchId)?.children ?? []) addBranch(child);
  }
  addBranch(id);
  return ids;
}
