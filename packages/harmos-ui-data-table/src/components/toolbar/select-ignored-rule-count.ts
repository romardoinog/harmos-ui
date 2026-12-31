import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import toColumnState from "../../core/utils/to-column-state";
import getFilterOperators from "../../features/filtering/utils/get-filter-operators";
import { isFilteredByServer } from "../../features/filtering/utils/select-filtered-row-ids";
import { selectAppColumns } from "../../features/pivoting/create-pivoting";

/** Whether a pivot of loaded rows shows. Without a field for its rows, it has no lines. */
function showsOwnPivot(table: Table): boolean {
  const { api } = table;
  if (!api.isPivotActive() || isFilteredByServer(table)) return false;
  return api.getRowGroupingModel().length > 0;
}

/**
 * Counts the filter rules that the pivot ignores, because its own columns replace the ones of the
 * app. A rule without its value counts only if its operator needs none.
 */
const selectIgnoredRuleCount = createSelector(
  (table: Table) => ({
    items: showsOwnPivot(table) ? table.api.getFilterModel().items : null,
    shown: table.selectors.columns(),
    columns: selectAppColumns(table),
  }),
  ({ items, shown, columns }): number => {
    let count = 0;
    for (const item of items ?? []) {
      const { field } = item;
      const definition = columns.find((column) => column.field === field);
      if (definition == null || shown.byField.has(field)) continue;
      const column = toColumnState(definition);
      const operator = getFilterOperators(column).find(
        ({ value }) => value === item.operator,
      );
      if (operator?.getApplyFilterFn(item, column) != null) count++;
    }
    return count;
  },
);

export default selectIgnoredRuleCount;
