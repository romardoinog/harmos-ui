import { getGroupingField } from "../../core/fields";
import { type Table } from "../../core/table";
import { type RowNode } from "../../features/rows/types";
import { GROUPING_FIELD } from "../../features/tree/types";
import getDescendantCount from "./get-descendant-count";

/** Whether a grouping column names the group. With one column per level, only one of them does. */
export function isColumnOfGroup(field: string, { groupingField }: RowNode) {
  return (
    field === GROUPING_FIELD || field === getGroupingField(groupingField ?? "")
  );
}

/** Whether a person can open and close the rows under a node in the cell of this column. */
export default function canToggleGroup(
  table: Table,
  node: RowNode,
  field: string,
): boolean {
  if (!isColumnOfGroup(field, node)) return false;
  if (getDescendantCount(table, node) === 0) return false;
  const { api } = table;
  // The rows below the last level of a pivot never show.
  if (!api.isPivotActive()) return true;
  return node.depth < api.getRowGroupingModel().length - 1;
}
