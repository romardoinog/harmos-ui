import { type SelectOption } from "@romardoinog/harmos-ui/Select";

import getOfferedFunctions from "../../../features/aggregation/utils/get-offered-functions";
import { type ColumnState } from "../../../types/column";
import { type DataTableLabels } from "../../../types/labels";
import { type DataTableProps } from "../../../types/props";
import getAggregationLabel from "../../header/get-aggregation-label";

/** Lists the functions that turn the values of a field into one. Empty if it cannot be a value. */
export default function getValueFunctions(
  props: DataTableProps,
  column: ColumnState,
  labels: DataTableLabels,
): ReadonlyArray<SelectOption<string>> {
  if (column.aggregable === false) return [];
  return getOfferedFunctions(props, column).map(([value, definition]) => ({
    value,
    label: getAggregationLabel(value, definition, labels),
  }));
}
