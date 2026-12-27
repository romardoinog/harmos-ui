import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { AGGREGATION_FUNCTIONS } from "../functions";
import { type AggregationFunction } from "../types";

/** One entry of the model whose column and function exist. */
export interface ActiveAggregation {
  field: string;
  functionName: string;
  definition: AggregationFunction;
  column: ColumnState;
}

const NO_FUNCTIONS: Readonly<Record<string, AggregationFunction>> = {};

/** Returns the entries of the model that the table can compute or read from the server. */
export default function getActiveAggregations(
  table: Table,
): ReadonlyArray<ActiveAggregation> {
  const { aggregationFunctions, dataSource } = table.store.getProps();
  // The table cannot know which functions a server has, so the app must name them.
  const defaults = dataSource == null ? AGGREGATION_FUNCTIONS : NO_FUNCTIONS;
  const functions: Readonly<Record<string, AggregationFunction>> =
    aggregationFunctions ?? defaults;
  const { byField } = table.selectors.columns();
  const active: Array<ActiveAggregation> = [];
  const model = table.api.getAggregationModel();
  for (const [field, functionName] of Object.entries(model)) {
    const column = byField.get(field);
    // A plain lookup would also find what every object has, for example `constructor`.
    const isKnown = Object.hasOwn(functions, functionName);
    const definition = isKnown ? functions[functionName] : null;
    if (column == null || definition == null) continue;
    active.push({ field, functionName, definition, column });
  }
  return active;
}
