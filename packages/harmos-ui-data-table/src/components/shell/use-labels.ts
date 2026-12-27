import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { EDITING_LABELS } from "../../labels/editing";
import { HEADER_LABELS } from "../../labels/header";
import { PANELS_LABELS } from "../../labels/panels";
import { ROWS_LABELS } from "../../labels/rows";
import { SHELL_LABELS } from "../../labels/shell";
import { type DataTableLabels } from "../../types/labels";

const ENGLISH_LABELS: DataTableLabels = {
  ...SHELL_LABELS,
  ...HEADER_LABELS,
  ...ROWS_LABELS,
  ...EDITING_LABELS,
  ...PANELS_LABELS,
};

const selectLabels = createSelector(
  (table: Table) => ({ localeText: table.store.getProps().localeText }),
  ({ localeText }): DataTableLabels =>
    localeText == null ? ENGLISH_LABELS : { ...ENGLISH_LABELS, ...localeText },
);

/** Returns the texts of the table: the English ones with the changes of the theme and the app. */
export default function useLabels(): DataTableLabels {
  return useTableValue(selectLabels);
}
