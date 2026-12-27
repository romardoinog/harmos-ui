import { useRef } from "react";
import Button from "@romardoinog/harmos-ui/Button";
import ToggleButton, {
  ToggleButtonGroup,
} from "@romardoinog/harmos-ui/ToggleButton";

import { useTable, useTableValue } from "../../../core/table-context";
import { type FilterItem } from "../../../features/filtering/types";
import { type DataTableApi } from "../../../types/api";
import { type ColumnState } from "../../../types/column";
import useLabels from "../../shell/use-labels";
import FilterRule from "./FilterRule";
import selectFilterableColumns from "./select-filterable-columns";

import { PlusIcon } from "@romardoinog/harmos-ui/icons";

/** Creates an empty rule for the first column without one. Null if no column can have a rule. */
function createRule(
  api: DataTableApi,
  columns: ReadonlyArray<ColumnState>,
  items: ReadonlyArray<FilterItem>,
): FilterItem | null {
  const usedFields = new Set(items.map((item) => item.field));
  const column =
    columns.find(({ field }) => !usedFields.has(field)) ?? columns[0];
  if (column == null) return null;
  const [operator] = api.getFilterOperators(column.field);
  if (operator == null) return null;
  let id = 1;
  for (const item of items) {
    if (typeof item.id === "number" && item.id >= id) id = item.id + 1;
  }
  return { id, field: column.field, operator: operator.value };
}

/** Whether every row must pass each rule, or only one of them. */
function LogicChoice() {
  const { api } = useTable();
  const labels = useLabels();
  const logic = useTableValue(
    (table) => table.api.getFilterModel().logicOperator ?? "and",
  );
  return (
    <ToggleButtonGroup
      exclusive
      aria-label={labels.filterLogic}
      value={logic}
      onChange={(_event, value) => {
        // A click on the pressed button gives null, and one of the two must stay.
        if (value === "and" || value === "or")
          api.setFilterLogicOperator(value);
      }}
    >
      <ToggleButton size="small" value="and">
        {labels.and}
      </ToggleButton>
      <ToggleButton size="small" value="or">
        {labels.or}
      </ToggleButton>
    </ToggleButtonGroup>
  );
}

/** Removes the rules of the given columns. A rule that a person cannot change stays. */
function RemoveAll({
  columns,
  onRemoved,
}: {
  columns: ReadonlyArray<ColumnState>;
  onRemoved: () => void;
}) {
  const { api } = useTable();
  const { removeAllFilters } = useLabels();
  const model = useTableValue((table) => table.api.getFilterModel());
  const fields = new Set(columns.map(({ field }) => field));
  const kept = model.items.filter(({ field }) => !fields.has(field));
  if (kept.length === model.items.length) return null;
  return (
    <Button
      size="small"
      color="secondary"
      onClick={() => {
        api.setFilterModel({ ...model, items: kept });
        onRemoved();
      }}
    >
      {removeAllFilters}
    </Button>
  );
}

/** Returns the rules of the table, or an empty rule that is not in its model yet. */
function useFilterRules() {
  const { api } = useTable();
  const { items } = useTableValue((table) => table.api.getFilterModel());
  const columns = useTableValue(selectFilterableColumns);
  const emptyRule = items.length === 0 ? createRule(api, columns, []) : null;
  const rules = emptyRule == null ? items : [emptyRule];

  function addRule() {
    const rule = createRule(api, columns, rules);
    if (rule == null) return;
    // The new rule stands under the empty one, so the model needs both.
    api.upsertFilterItems(emptyRule == null ? [rule] : [emptyRule, rule]);
  }
  return { columns, rules, hasEmptyRule: emptyRule != null, addRule };
}

/** The panel with the filter rules. Without a rule, it offers an empty one to fill in. */
export default function FilterPanel() {
  const { api } = useTable();
  const labels = useLabels();
  const { columns, rules, hasEmptyRule, addRule } = useFilterRules();
  const isSingle = useTableValue(
    ({ store }) => store.getProps().disableMultipleColumnsFiltering === true,
  );
  const panelRef = useRef<HTMLDivElement | null>(null);
  const addRef = useRef<HTMLButtonElement | null>(null);
  // A removed button takes the focus with it, and Escape would no longer reach the panel.
  const keepFocus = () => (addRef.current ?? panelRef.current)?.focus();

  function removeRule(item: FilterItem) {
    api.deleteFilterItem(item);
    keepFocus();
  }

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      className="flex flex-col gap-3 outline-none"
    >
      {rules.length > 1 ? <LogicChoice /> : null}
      <ul className="flex flex-col gap-2">
        {rules.map((item, index) => (
          <FilterRule
            // Only a single rule can come without an id.
            key={item.id ?? "single"}
            item={item}
            columns={columns}
            onChange={api.upsertFilterItem}
            onRemove={hasEmptyRule ? null : () => removeRule(item)}
            takesFocus={index === rules.length - 1}
          />
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {isSingle || columns.length === 0 ? null : (
          <Button
            ref={addRef}
            size="small"
            startIcon={<PlusIcon />}
            onClick={addRule}
          >
            {labels.addFilter}
          </Button>
        )}
        <RemoveAll columns={columns} onRemoved={keepFocus} />
      </div>
    </div>
  );
}
