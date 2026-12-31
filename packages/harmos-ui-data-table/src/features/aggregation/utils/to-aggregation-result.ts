import { type Table } from "../../../core/table";
import getCellText from "../../../core/utils/get-cell-text";
import { type RowId } from "../../rows/types";
import { type AggregationResult } from "../types";
import { type ActiveAggregation } from "./get-active-aggregations";

/** Turns the value of a group into what its cell shows. */
export default function toAggregationResult(
  table: Table,
  groupId: RowId,
  aggregation: ActiveAggregation,
  given: unknown,
): AggregationResult {
  const { functionName, definition, column } = aggregation;
  const value = given ?? null;
  let formattedValue = "";
  if (value != null) {
    const row = table.selectors.sourceRows().get(groupId) ?? null;
    formattedValue =
      definition.valueFormatter?.(value) ??
      getCellText(table, groupId, column, { row, value, aggregation: null });
  }
  return {
    value,
    functionName,
    formattedValue,
    hasCellUnit: definition.hasCellUnit ?? true,
  };
}
