import { type AggregationFunction } from "../../features/aggregation/types";
import { type DataTableLabels } from "../../types/labels";

/** Returns the name of an aggregation function: the one of the app, or the text of the table. */
export default function getAggregationLabel(
  functionName: string,
  definition: AggregationFunction,
  labels: DataTableLabels,
): string {
  const known: Readonly<Record<string, string>> = labels.aggregationFunctions;
  // An app can name a function `constructor`, which every object has as a member.
  const text = Object.hasOwn(known, functionName) ? known[functionName] : null;
  return definition.label ?? text ?? functionName;
}
