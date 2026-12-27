import { type Table } from "../../../core/table";
import { type RowNode } from "../../rows/types";

/** Whether a group shows a result. The app can leave a group out, except in an active pivot. */
export default function isAggregated(table: Table, node: RowNode): boolean {
  const { getAggregationPosition } = table.store.getProps();
  if (getAggregationPosition == null || table.api.isPivotActive()) return true;
  // The app gets null for the whole table.
  const group = node.parentId == null ? null : node;
  return getAggregationPosition(group) != null;
}
