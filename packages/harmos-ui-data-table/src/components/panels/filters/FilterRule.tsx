import IconButton from "@romardoinog/harmos-ui/IconButton";
import Select from "@romardoinog/harmos-ui/Select";

import { type Table } from "../../../core/table";
import { useTable, useTableValue } from "../../../core/table-context";
import {
  type FilterItem,
  type FilterOperator,
} from "../../../features/filtering/types";
import { type ColumnState } from "../../../types/column";
import useLabels from "../../shell/use-labels";
import { getOperatorLabel } from "../describe-rule";
import FilterValueField from "../filter-inputs/FilterValueField";
import { PANEL_FOCUS_ATTRIBUTE } from "../use-panel-focus";

import { CloseIcon } from "@romardoinog/harmos-ui/icons";

interface FilterRuleProps {
  item: FilterItem;
  /** The columns that a person can filter. */
  columns: ReadonlyArray<ColumnState>;
  onChange: (item: FilterItem) => void;
  /** Null for the empty rule that stands for "no rules yet". */
  onRemove: (() => void) | null;
  /** Whether the value takes the focus when the panel opens. */
  takesFocus: boolean;
}

/** Keeps the value of a rule if the new operator can read it. A list becomes its first value. */
function changeOperator(
  item: FilterItem,
  current: FilterOperator | null,
  next: FilterOperator,
): FilterItem {
  let { value = null } = item;
  const isSameInput = current?.InputComponent === next.InputComponent;
  if (!isSameInput || next.requiresFilterValue === false) value = null;
  else if (next.value === "isAnyOf") {
    if (value != null && !Array.isArray(value)) value = [value];
  } else if (Array.isArray(value)) value = value[0] ?? null;
  return { ...item, operator: next.value, value };
}

interface ColumnChoiceProps {
  item: FilterItem;
  columns: ReadonlyArray<ColumnState>;
  /** The title of the column of the rule, which can be missing in `columns`. */
  title: string;
  disabled: boolean;
  onChange: (item: FilterItem) => void;
}

/**
 * Moves a rule to another column. A column of the same type can read the operator and the value,
 * and another one starts again with its first operator. Null if the column has no operators.
 */
function changeColumn(
  { api }: Table,
  item: FilterItem,
  field: string,
): FilterItem | null {
  const find = (operators: ReadonlyArray<FilterOperator>) =>
    operators.find(({ value }) => value === item.operator) ?? null;
  const operators = api.getFilterOperators(field);
  const [first] = operators;
  if (first == null) return null;
  const same = find(operators);
  const current = find(api.getFilterOperators(item.field));
  const isSameType =
    api.getColumn(field)?.type === api.getColumn(item.field)?.type;
  if (
    isSameType &&
    same != null &&
    same.InputComponent === current?.InputComponent
  ) {
    return { ...item, field };
  }
  return { ...item, field, operator: first.value, value: null };
}

/** The column of a rule. */
function ColumnChoice({
  item,
  columns,
  title,
  disabled,
  onChange,
}: ColumnChoiceProps) {
  const table = useTable();
  const { filterColumnField } = useLabels();
  const options = columns.map(({ field, headerName }) => ({
    value: field,
    label: headerName,
  }));
  if (!columns.some(({ field }) => field === item.field)) {
    options.push({ value: item.field, label: title });
  }
  return (
    <Select
      size="small"
      aria-label={filterColumnField}
      disabled={disabled}
      options={options}
      value={item.field}
      onChange={(_event, field) => {
        if (field == null || field === item.field) return;
        const next = changeColumn(table, item, field);
        if (next != null) onChange(next);
      }}
    />
  );
}

/** The operator of a rule, among the ones of its column. */
function OperatorChoice({
  item,
  operators,
  disabled,
  onChange,
}: {
  item: FilterItem;
  operators: ReadonlyArray<FilterOperator>;
  disabled: boolean;
  onChange: (item: FilterItem) => void;
}) {
  const labels = useLabels();
  const find = (name: string | null) =>
    operators.find(({ value }) => value === name) ?? null;
  return (
    <Select
      className="col-span-2 @lg:col-span-1"
      size="small"
      aria-label={labels.filterOperator}
      disabled={disabled}
      options={operators.map((operator) => ({
        value: operator.value,
        label: getOperatorLabel(operator, labels),
      }))}
      value={item.operator}
      onChange={(_event, value) => {
        const next = find(value);
        if (next == null) return;
        onChange(changeOperator(item, find(item.operator), next));
      }}
    />
  );
}

/** One rule of the filter panel: its column, its operator and its value. */
export default function FilterRule({
  item,
  columns,
  onChange,
  onRemove,
  takesFocus,
}: FilterRuleProps) {
  const { api } = useTable();
  const labels = useLabels();
  const column = useTableValue((table) => table.api.getColumn(item.field));
  const isReadOnly = column == null || column.filterable === false;
  const operators = api.getFilterOperators(item.field);
  const operator = operators.find(({ value }) => value === item.operator);

  return (
    // Its corner is the one of the small fields plus the padding and the border around them. A rule in
    // one line needs no box.
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-[calc(var(--radius-xl)+(0.5rem+var(--default-border-width))*var(--corner-scale,1))] border border-line p-2 @lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] @lg:border-0 @lg:p-0">
      <ColumnChoice
        item={item}
        columns={columns}
        title={column?.headerName ?? item.field}
        disabled={isReadOnly}
        onChange={onChange}
      />
      <IconButton
        size="small"
        aria-label={labels.removeFilter}
        // It keeps its place while it is off, so the fields do not jump at the first typed value.
        disabled={onRemove == null || isReadOnly}
        onClick={() => onRemove?.()}
        className="@lg:col-start-4 @lg:row-start-1"
      >
        <CloseIcon />
      </IconButton>
      <OperatorChoice
        item={item}
        operators={operators}
        disabled={isReadOnly}
        onChange={onChange}
      />
      {operator == null ? null : (
        <div
          {...(takesFocus ? { [PANEL_FOCUS_ATTRIBUTE]: "" } : null)}
          className="col-span-2 empty:hidden @lg:col-span-1"
        >
          <FilterValueField
            // The typed text belongs to the column, and must not move to another one.
            key={item.field}
            field={item.field}
            operator={operator}
            item={item}
            label={labels.filterValue}
            onChange={onChange}
            disabled={isReadOnly}
          />
        </div>
      )}
    </li>
  );
}
