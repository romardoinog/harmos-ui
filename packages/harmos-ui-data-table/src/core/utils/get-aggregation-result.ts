import {
  type AggregationLookup,
  type AggregationResult,
} from "../../features/aggregation/types";
import { type RowNode } from "../../features/rows/types";
import { type Table } from "../table";

const busyTables = new WeakSet<Table>();

/** Returns null while the aggregation itself reads a cell. */
function readLookup(table: Table): AggregationLookup | null {
  // The aggregation reads a parent as a row if the filter hides its children. Without this check,
  // that cell would start the aggregation again without an end.
  if (busyTables.has(table)) return null;
  busyTables.add(table);
  try {
    return table.selectors.aggregation();
  } finally {
    busyTables.delete(table);
  }
}

/** A group whose result stands in a footer shows nothing in its own row. */
function isShownInFooter(table: Table, node: RowNode) {
  const { getAggregationPosition } = table.store.getProps();
  if (getAggregationPosition == null || table.api.isPivotActive()) return false;
  return getAggregationPosition(node) === "footer";
}

/** Returns the group whose results a row can show. Null for a row that shows its own values. */
function getGroupId(table: Table, { type, id, parentId }: RowNode) {
  if (type === "footer") return parentId;
  if (type === "group") return id;
  // Each innermost row of a server pivot is the result of a group too.
  const isServerPivot =
    type === "leaf" &&
    table.store.getProps().dataSource != null &&
    table.api.isPivotActive();
  return isServerPivot ? id : null;
}

/**
 * Returns the aggregation that a group row or a footer row shows in a column. Null for every other
 * cell, which shows its own value.
 */
export default function getAggregationResult(
  table: Table,
  node: RowNode | null,
  field: string,
): AggregationResult | null {
  if (node == null) return null;
  const groupId = getGroupId(table, node);
  if (groupId == null) return null;

  const results = readLookup(table)?.get(groupId) ?? null;
  // A field can have the name of something that every object has, for example `constructor`.
  if (results == null || !Object.hasOwn(results, field)) return null;
  const result = results[field] ?? null;
  if (result == null || node.type === "footer") return result;
  return isShownInFooter(table, node) ? null : result;
}
