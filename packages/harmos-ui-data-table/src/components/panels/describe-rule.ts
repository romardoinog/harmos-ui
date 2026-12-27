import {
  type FilterItem,
  type FilterOperator,
} from "../../features/filtering/types";
import { type DataTableApi } from "../../types/api";
import { type DataTableLabels } from "../../types/labels";
import getChoices from "./filter-inputs/get-choices";

/** Returns the text of an operator: the one of the app, or the one of the table. */
export function getOperatorLabel(
  { value, label }: FilterOperator,
  { operators }: DataTableLabels,
): string {
  const texts: Readonly<Record<string, string>> = operators;
  // An app can name an operator `constructor`, which every object has as a member.
  const text = Object.hasOwn(texts, value) ? texts[value] : null;
  return label ?? text ?? value;
}

/**
 * Describes a filter rule that hides rows now. Null for a rule that is not complete, or that fits
 * no column, because it filters nothing.
 *
 * @example
 * describeRule(api, { field: "age", operator: ">", value: 45 }, labels) // → "Age > 45"
 */
export default function describeRule(
  api: DataTableApi,
  item: FilterItem,
  labels: DataTableLabels,
): string | null {
  const column = api.getColumn(item.field);
  const operator =
    api
      .getFilterOperators(item.field)
      .find(({ value }) => value === item.operator) ?? null;
  if (column == null || operator == null) return null;
  if (operator.getApplyFilterFn(item, column) == null) return null;

  const start = `${column.headerName} ${getOperatorLabel(operator, labels)}`;
  if (item.value == null || operator.requiresFilterValue === false) {
    return start;
  }
  const choices =
    operator.InputComponent == null ? getChoices(column, labels) : null;
  if (choices != null) {
    const texts: Array<string> = [];
    for (const value of Array.isArray(item.value) ? item.value : [item.value]) {
      const key = String(value);
      const option = choices.options.find((choice) => choice.value === key);
      texts.push(option?.label ?? key);
    }
    return `${start} ${texts.join(", ")}`;
  }
  const { getValueAsString = String } = operator;
  return `${start} ${getValueAsString(item.value)}`;
}
