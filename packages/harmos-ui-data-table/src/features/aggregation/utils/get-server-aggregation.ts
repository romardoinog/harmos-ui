import { type Table } from "../../../core/table";
import { type RowId, type RowNode } from "../../rows/types";
import { type AggregationLookup, type AggregationResult } from "../types";
import { type ActiveAggregation } from "./get-active-aggregations";
import isAggregated from "./is-aggregated";
import toAggregationResult from "./to-aggregation-result";

/** Reads the results that a server put in its group rows and in its `aggregateRow`. */
export default function getServerAggregation(
  table: Table,
  aggregations: ReadonlyArray<ActiveAggregation>,
): AggregationLookup {
  const { dataSource } = table.store.getProps();
  const { serverAggregateRow } = table.store.getState();
  const rows = table.selectors.sourceRows();
  const lookup = new Map<RowId, Record<string, AggregationResult>>();

  function addResults(node: RowNode, row: object) {
    const results: Record<string, AggregationResult> = {};
    let hasResult = false;
    for (const aggregation of aggregations) {
      const { field } = aggregation;
      const value: unknown =
        dataSource?.getAggregatedValue?.(row, field) ?? Reflect.get(row, field);
      if (value === undefined) continue;
      results[field] = toAggregationResult(table, node.id, aggregation, value);
      hasResult = true;
    }
    if (hasResult) lookup.set(node.id, results);
  }

  const isPivotActive = table.api.isPivotActive();
  for (const node of table.selectors.rowTree().nodes.values()) {
    // The last row field of a pivot makes leaves, and each of them is the result of a group.
    const hasResults =
      node.type === "group" || (isPivotActive && node.type === "leaf");
    if (!hasResults) continue;
    const isRoot = node.parentId == null;
    const row = isRoot ? serverAggregateRow : (rows.get(node.id) ?? null);
    if (row != null && isAggregated(table, node)) addResults(node, row);
  }
  return lookup;
}
