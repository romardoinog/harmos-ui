import { type ColumnState } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { AGGREGATION_FUNCTIONS } from "../functions";
import { type AggregationFunction } from "../types";

/** Lists the functions that a person can pick for a column, by name. */
export default function getOfferedFunctions(
  {
    aggregationFunctions,
    dataSource,
  }: Pick<DataTableProps, "aggregationFunctions" | "dataSource">,
  {
    type,
    availableAggregationFunctions,
  }: Pick<ColumnState, "type" | "availableAggregationFunctions">,
): ReadonlyArray<[string, AggregationFunction]> {
  // Only the app knows the functions of its server.
  const defaults = dataSource == null ? AGGREGATION_FUNCTIONS : {};
  return Object.entries<AggregationFunction>(
    aggregationFunctions ?? defaults,
  ).filter(
    ([functionName, { columnTypes }]) =>
      (columnTypes?.includes(type) ?? true) &&
      (availableAggregationFunctions?.includes(functionName) ?? true),
  );
}
