import { type Table } from "../../../core/table";
import { type FilteredRowIds } from "../../filtering/types";
import { ROOT_ROW_ID, type RowId, type RowNode } from "../../rows/types";
import { type AggregationLookup, type AggregationResult } from "../types";
import { type ActiveAggregation } from "./get-active-aggregations";
import isAggregated from "./is-aggregated";
import toAggregationResult from "./to-aggregation-result";

/** The values of one group, with one list per aggregation. */
type GroupValues = ReadonlyArray<Array<unknown>>;

function readValue(
  table: Table,
  id: RowId,
  row: object,
  { field, definition }: ActiveAggregation,
): unknown {
  // The rows of an active pivot already hold what `getCellValue` returned.
  if (table.api.isPivotActive()) return Reflect.get(row, field);
  if (definition.getCellValue != null) {
    return definition.getCellValue({ row, field });
  }
  return table.api.getCellValue(id, field);
}

/** Returns the results of one group by field. */
function getResults(
  table: Table,
  groupId: RowId,
  aggregations: ReadonlyArray<ActiveAggregation>,
  groupValues: GroupValues,
) {
  const results: Record<string, AggregationResult> = {};
  for (let i = 0, len = aggregations.length; i < len; i++) {
    const aggregation = aggregations[i];
    const values = groupValues[i];
    if (aggregation?.definition.apply == null || values == null) continue;
    const { field, definition } = aggregation;
    const value = definition.apply?.({ values, field, groupId });
    results[field] = toAggregationResult(table, groupId, aggregation, value);
  }
  return results;
}

/** Computes each group from the rows on the lowest level under it. */
export default function getClientAggregation(
  table: Table,
  aggregations: ReadonlyArray<ActiveAggregation>,
  options: {
    filteredIds: FilteredRowIds;
    /** Returns the children in the order in which the values are passed. */
    listChildren: (node: RowNode) => ReadonlyArray<RowId>;
  },
): AggregationLookup {
  const { filteredIds, listChildren } = options;
  const { nodes } = table.selectors.rowTree();
  const rows = table.selectors.sourceRows();
  const lookup = new Map<RowId, Record<string, AggregationResult>>();
  const openGroups: Array<GroupValues> = [];

  function addRow(id: RowId, row: object) {
    for (let i = 0, len = aggregations.length; i < len; i++) {
      const aggregation = aggregations[i];
      if (aggregation == null) continue;
      const value = readValue(table, id, row, aggregation);
      if (value === undefined) continue;
      for (const values of openGroups) values[i]?.push(value);
    }
  }

  /** Returns whether the node or a row under it counts. */
  function visit(node: RowNode): boolean {
    let hasRows = false;
    if (node.children != null) {
      const isShown = isAggregated(table, node);
      const groupValues: GroupValues = aggregations.map(() => []);
      if (isShown) openGroups.push(groupValues);
      for (const id of listChildren(node)) {
        if (filteredIds != null && !filteredIds.has(id)) continue;
        const child = nodes.get(id);
        if (child != null && visit(child)) hasRows = true;
      }
      if (isShown) openGroups.pop();
      if (isShown && hasRows) {
        const results = getResults(table, node.id, aggregations, groupValues);
        lookup.set(node.id, results);
      }
    }
    if (hasRows) return true;
    // A parent whose rows are all filtered out counts as a row itself.
    const row = rows.get(node.id);
    if (row == null) return false;
    addRow(node.id, row);
    return true;
  }

  const root = nodes.get(ROOT_ROW_ID);
  if (root != null) visit(root);
  return lookup;
}
