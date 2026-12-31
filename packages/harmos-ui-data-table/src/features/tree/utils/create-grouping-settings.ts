import createSelector, { type Selector } from "../../../core/create-selector";
import { isGroupingField } from "../../../core/fields";
import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";

/**
 * Creates the selector of some settings of the grouping columns. The list stays the same object
 * while each setting is the same. A step that lists it, and not `groupingColDef`, does not run again
 * after a render of an app that writes `groupingColDef` inline.
 */
export default function createGroupingSettings(
  keys: ReadonlyArray<keyof ColumnState>,
): Selector<ReadonlyArray<unknown>> {
  return createSelector(
    (table: Table) => ({ columns: table.selectors.columns() }),
    ({ columns }, _table, last): ReadonlyArray<unknown> => {
      const settings: Array<unknown> = [];
      for (const column of columns.byField.values()) {
        if (!isGroupingField(column.field)) continue;
        for (const key of keys) settings.push(column[key]);
      }
      const known = last?.result ?? null;
      const isSame =
        known?.length === settings.length &&
        settings.every((value, index) => Object.is(value, known[index]));
      return isSame ? known : settings;
    },
  );
}
