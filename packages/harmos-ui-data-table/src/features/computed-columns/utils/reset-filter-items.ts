import { getGroupingField } from "../../../core/fields";
import { type Table } from "../../../core/table";
import { type FilterItem } from "../../filtering/types";
import { GROUPING_FIELD } from "../../tree/types";
import { type ComputedColumn, type ComputedColumnsModel } from "../types";

/** Returns the operators that an item can keep, by its field. Null for a removed column. */
function listChangedFields(
  table: Table,
  previous: ComputedColumnsModel,
  next: ComputedColumnsModel,
) {
  const types = new Map<string, ComputedColumn["type"]>();
  for (const { field, type } of next) types.set(field, type);
  const groupFields = table.api.getRowGroupingModel();
  const changed = new Map<string, ReadonlyArray<string> | null>();
  for (const { field, type } of previous) {
    const nextType = types.get(field) ?? null;
    if (nextType === type) continue;
    if (nextType == null) {
      changed.set(field, null);
      continue;
    }
    const operators = table.api
      .getFilterOperators(field)
      .map(({ value }) => value);
    changed.set(field, operators);
    if (!groupFields.includes(field)) continue;
    // The column that shows the groups filters by the values of this one.
    changed.set(getGroupingField(field), operators);
    changed.set(GROUPING_FIELD, operators);
  }
  return changed;
}

/**
 * Clears the filter value of each computed column that has another type now, because the old value
 * cannot match. The rules of a removed column go away.
 */
export default function resetFilterItems(
  table: Table,
  previous: ComputedColumnsModel,
  next: ComputedColumnsModel,
): void {
  const changed = listChangedFields(table, previous, next);
  if (changed.size === 0) return;
  const model = table.api.getFilterModel();
  const items: Array<FilterItem> = [];
  let hasChange = false;
  for (const item of model.items) {
    if (!changed.has(item.field)) {
      items.push(item);
      continue;
    }
    hasChange = true;
    const operators = changed.get(item.field) ?? null;
    if (operators == null) continue;
    // An active pivot hides the column, so it has no operators and the rule keeps its own one.
    const [first = item.operator] = operators;
    const operator = operators.includes(item.operator) ? item.operator : first;
    items.push({ ...item, operator, value: undefined });
  }
  if (hasChange) table.api.setFilterModel({ ...model, items });
}
