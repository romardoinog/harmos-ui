import Checkbox from "@romardoinog/harmos-ui/Checkbox";

import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { type RowId } from "../../features/rows/types";
import useLabels from "../shell/use-labels";

/** Lists the groups with at least one row that differs from the rest of the selection. */
const selectMixedGroupIds = createSelector(
  (table: Table) => ({
    model: table.api.getRowSelectionModel(),
    tree: table.selectors.rowTree(),
  }),
  ({ model, tree }): ReadonlySet<RowId> => {
    const groupIds = new Set<RowId>();
    if (!tree.isNested) return groupIds;
    for (const id of model.ids) {
      let parentId = tree.nodes.get(id)?.parentId ?? null;
      while (parentId != null && !groupIds.has(parentId)) {
        groupIds.add(parentId);
        parentId = tree.nodes.get(parentId)?.parentId ?? null;
      }
    }
    return groupIds;
  },
);

/** The checkbox of a row. The features select the row after the `cellClick` around it. */
export default function SelectionCell({
  id,
  tabIndex,
}: {
  id: RowId;
  tabIndex: 0 | -1;
}) {
  const { selectRow, unselectRow } = useLabels();
  const isSelected = useTableValue(({ api }) => api.isRowSelected(id));
  const isSelectable = useTableValue(({ api }) => api.isRowSelectable(id));
  const isMixed = useTableValue((table) => selectMixedGroupIds(table).has(id));
  return (
    <Checkbox
      aria-label={isSelected ? unselectRow : selectRow}
      checked={isSelected}
      indeterminate={isMixed && !isSelected}
      disabled={!isSelectable}
      tabIndex={isSelectable ? tabIndex : -1}
      size="small"
    />
  );
}
