import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { selectSelectableCheck } from "./is-row-selectable";

/** Lists the rows of the app that an `exclude` model selects if it leaves out none of them. */
const selectSelectableRowIds = createSelector(
  // The list takes a walk over every row, so it must not run at each change of the selection.
  (table: Table) => ({
    tree: table.selectors.rowTree(),
    rows: table.api.getRowModels(),
    isSelectable: selectSelectableCheck(table),
  }),
  ({ tree, rows, isSelectable }): ReadonlySet<RowId> => {
    const ids = new Set<RowId>();
    for (const id of tree.nodes.keys()) {
      // A group that the table made has no row, and does not count.
      if (rows.has(id) && isSelectable(id)) ids.add(id);
    }
    return ids;
  },
);

/** Returns how many rows a person has selected, on every page: the size of `getSelectedRows`. */
const selectSelectedCount = createSelector(
  (table: Table) => ({
    rowSelection: table.store.getProps().rowSelection,
    model: table.api.getRowSelectionModel(),
    tree: table.selectors.rowTree(),
    rows: table.api.getRowModels(),
    isSelectable: selectSelectableCheck(table),
  }),
  ({ rowSelection, model, tree, rows }, table) => {
    if (rowSelection === false) return 0;
    if (model.type === "include") {
      let count = 0;
      // The model holds no loaded row that `isRowSelectable` refuses, so nothing asks the app here.
      for (const id of model.ids) {
        if (tree.nodes.has(id) && rows.has(id)) count++;
      }
      return count;
    }
    const selectableIds = selectSelectableRowIds(table);
    let count = selectableIds.size;
    for (const id of model.ids) if (selectableIds.has(id)) count--;
    return count;
  },
);

export default selectSelectedCount;
