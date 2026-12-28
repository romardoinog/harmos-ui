import createSelector, { markPartialRead } from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import createGroupingSettings from "../../tree/utils/create-grouping-settings";
import { type FilteredRowIds, type FilterModel } from "../types";
import { getQuickWords } from "./create-quick-check";
import getFilteredRowIds from "./get-filtered-row-ids";

/** What a rule reads from a grouping column. */
const selectRuleSettings = createGroupingSettings([
  "type",
  "leafField",
  "mainGroupingCriteria",
  "valueGetter",
  "filterOperators",
]);

/** What only the search box reads from a grouping column. */
const selectSearchSettings = createGroupingSettings([
  "valueFormatter",
  "getApplyQuickFilterFn",
]);

const selectClientRowIds = createSelector(
  (table: Table) => {
    const { selectors, store } = table;
    const props = store.getProps();
    const model = table.api.getFilterModel();
    const isSearching = getQuickWords(model).length > 0;
    const visibility =
      props.columnVisibilityModel ?? store.getState().columnVisibilityModel;
    return {
      model,
      tree: selectors.rowTree(),
      rows: selectors.sourceRows(),
      // `columns` would run the filter again each time that a person drags the edge of a column.
      sourceColumns: selectors.sourceColumns(),
      // A new function can change the value of a formula while the rows stay the same.
      formulaFunctions: props.formulaFunctions,
      // The search box leaves out the hidden columns.
      visibility: isSearching ? visibility : null,
      ruleSettings: selectRuleSettings(table),
      searchSettings: isSearching ? selectSearchSettings(table) : null,
      ignoreDiacritics: props.ignoreDiacritics,
      disableChildrenFiltering: props.disableChildrenFiltering,
    };
  },
  ({ model }, table) => getFilteredRowIds(table, model),
);

const filteringTables = new WeakSet<Table>();

/** Runs a filter. A formula or an aggregation that reads the filter meanwhile gets every row. */
function runOnce(table: Table, run: () => FilteredRowIds): FilteredRowIds {
  if (filteringTables.has(table)) {
    markPartialRead();
    return null;
  }
  filteringTables.add(table);
  try {
    return run();
  } finally {
    filteringTables.delete(table);
  }
}

/** Whether a server filters the rows, so the table shows every row that it gets. */
export function isFilteredByServer(table: Table) {
  const { filterMode, dataSource } = table.store.getProps();
  return filterMode === "server" || dataSource != null;
}

/** Returns the rows that pass the filter of the table. Null if it hides nothing. */
export default function selectFilteredRowIds(table: Table): FilteredRowIds {
  if (isFilteredByServer(table)) return null;
  return runOnce(table, () => selectClientRowIds(table));
}

/** Returns the rows that another filter would leave, for example to show their number. */
export function getRowIdsOfModel(
  table: Table,
  model: FilterModel,
): FilteredRowIds {
  if (isFilteredByServer(table)) return null;
  return runOnce(table, () => getFilteredRowIds(table, model));
}
