import { useState } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import {
  type FilterItem,
  type FilterOperator,
} from "../../features/filtering/types";
import { PANELS_LABELS } from "../../labels/panels";

/** Whether a rule with the operator filters only after a person gives a value. */
function needsValue(operator: FilterOperator) {
  if (operator.requiresFilterValue === false) return false;
  // The operators of the table have no `InputComponent`, because the column type gives the field.
  return (
    operator.InputComponent != null || operator.value in PANELS_LABELS.operators
  );
}

function isEmptyValue(value: unknown) {
  if (Array.isArray(value)) return value.length === 0;
  return value == null || value === "";
}

/** The filter of one column in the row of filters. */
export interface HeaderFilter {
  operators: ReadonlyArray<FilterOperator>;
  /** Null if the column has no operators. */
  operator: FilterOperator | null;
  item: FilterItem;
  /** Whether the model has a rule for the column. */
  isActive: boolean;
  change: (item: FilterItem) => void;
  pickOperator: (operator: FilterOperator) => void;
  clear: () => void;
}

/**
 * Connects a header filter to the first rule of its column. A rule without a value leaves the
 * model, and the picked operator then waits here for the next value.
 */
export default function useHeaderFilter(field: string): HeaderFilter {
  const { api } = useTable();
  const [draftOperator, setDraftOperator] = useState<string | null>(null);
  const rule = useTableValue((table) => {
    const { items } = table.api.getFilterModel();
    return items.find((item) => item.field === field) ?? null;
  });
  const operators = api.getFilterOperators(field);
  const chosen = rule?.operator ?? draftOperator;
  const operator =
    operators.find(({ value }) => value === chosen) ?? operators[0] ?? null;
  const item: FilterItem = rule ?? {
    // The filter panel counts its ids up, so a text never meets one of them.
    id: `header-${field}`,
    field,
    operator: operator?.value ?? "",
  };

  function apply(next: FilterItem, nextOperator: FilterOperator | null) {
    const isWaiting = nextOperator != null && needsValue(nextOperator);
    // `isEmpty` filters at once, so it cannot wait for a value.
    setDraftOperator(isWaiting ? nextOperator.value : null);
    if (isWaiting && isEmptyValue(next.value)) api.deleteFilterItem(next);
    else api.upsertFilterItem(next);
  }

  function pickOperator(next: FilterOperator) {
    const { value, ...rest } = item;
    // `isAnyOf` holds a list, and the other operators hold one value.
    const keepsValue =
      operator != null &&
      needsValue(operator) &&
      needsValue(next) &&
      (operator.value === "isAnyOf") === (next.value === "isAnyOf");
    const base = { ...rest, operator: next.value };
    apply(keepsValue ? { ...base, value } : base, next);
  }

  return {
    operators,
    operator,
    item,
    isActive: rule != null,
    change: (next) => apply(next, operator),
    pickOperator,
    clear() {
      const isWaiting = operator != null && needsValue(operator);
      setDraftOperator(isWaiting ? operator.value : null);
      api.deleteFilterItem(item);
    },
  };
}
