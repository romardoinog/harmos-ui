import { type ColumnState, type ColumnType } from "../../../types/column";
import { type BuiltInFilterOperator, type FilterOperator } from "../types";
import { DATE_OPERATORS, DATE_TIME_OPERATORS } from "./date-operators";
import NUMBER_OPERATORS from "./number-operators";
import {
  BOOLEAN_OPERATORS,
  MULTI_SELECT_OPERATORS,
  SELECT_OPERATORS,
} from "./option-operators";
import TEXT_OPERATORS from "./text-operators";

/**
 * The built-in filter operators of each column type. `filterOperators` of a column replaces them,
 * so a column that adds one lists them too.
 *
 * @example
 * filterOperators: [...FILTER_OPERATORS.string, soundsLike]
 */
export const FILTER_OPERATORS: Readonly<
  Record<ColumnType, ReadonlyArray<BuiltInFilterOperator>>
> = {
  string: TEXT_OPERATORS,
  longText: TEXT_OPERATORS,
  number: NUMBER_OPERATORS,
  date: DATE_OPERATORS,
  dateTime: DATE_TIME_OPERATORS,
  boolean: BOOLEAN_OPERATORS,
  singleSelect: SELECT_OPERATORS,
  multiSelect: MULTI_SELECT_OPERATORS,
  actions: [],
  custom: TEXT_OPERATORS,
};

/** Returns the operators of a column: its own ones, or the ones of its type. */
export default function getFilterOperators(
  column: Pick<ColumnState, "type" | "filterOperators">,
): ReadonlyArray<FilterOperator> {
  return column.filterOperators ?? FILTER_OPERATORS[column.type];
}
