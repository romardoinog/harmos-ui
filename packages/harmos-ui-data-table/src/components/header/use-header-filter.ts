import { useState } from "react";

import { type Table } from "../../core/table";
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

/**
 * Returns the id for a new rule of a column. In the filter panel, a person can move the rule to
 * another column. The rule keeps its id there, and a second rule with that id would replace it.
 */
function getFreeId({ api }: Table, field: string): string {
  const { items } = api.getFilterModel();
  // The filter panel counts its ids up, so a text never meets one of them.
  let id = `header-${field}`;
  while (items.some((item) => item.id === id)) id += "+";
  return id;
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
  const newId = useTableValue((table) => getFreeId(table, field));
  const operators = api.getFilterOperators(field);
  const chosen = rule?.operator ?? draftOperator;
  const operator =
    operators.find(({ value }) => value === chosen) ?? operators[0] ?? null;
  const item: FilterItem = rule ?? {
    id: newId,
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
    // An own input can hold a value of any shape. `isAnyOf` holds a list, and the other operators of
    // the table hold one value.
    const keepsValue =
      operator != null &&
      needsValue(operator) &&
      needsValue(next) &&
      operator.InputComponent === next.InputComponent &&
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
