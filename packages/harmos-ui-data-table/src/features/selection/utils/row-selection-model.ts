import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type RowSelectionModel } from "../types";

/** The model without a selected row. */
export const EMPTY_ROW_SELECTION: RowSelectionModel = Object.freeze({
  type: "include",
  ids: new Set<RowId>(),
});

/** Whether two models select the same rows. */
export function isSameRowSelection(
  a: RowSelectionModel,
  b: RowSelectionModel,
): boolean {
  if (Object.is(a, b)) return true;
  if (a.type !== b.type || a.ids.size !== b.ids.size) return false;
  for (const id of a.ids) if (!b.ids.has(id)) return false;
  return true;
}

/** Lists the rows and the groups that the filter hides, without the root and the footers. */
const selectHiddenRowIds = createSelector(
  // The list takes a walk over every row, so it must not run at each change of the selection.
  (table: Table) => ({
    tree: table.selectors.rowTree(),
    filteredIds: table.selectors.filteredRowIds(),
  }),
  ({ tree, filteredIds }): ReadonlyArray<RowId> => {
    const hiddenIds: Array<RowId> = [];
    if (filteredIds == null) return hiddenIds;
    for (const { id, type } of tree.nodes.values()) {
      if (id === ROOT_ROW_ID || filteredIds.has(id)) continue;
      if (type === "leaf" || type === "group") hiddenIds.push(id);
    }
    return hiddenIds;
  },
);

/** Whether a server can have rows that the table did not load. */
export function canHaveUnloadedRows(table: Table): boolean {
  const { dataSource, filterMode, paginationMode } = table.store.getProps();
  return (
    dataSource != null || filterMode === "server" || paginationMode === "server"
  );
}

/**
 * Deselects the rows that are gone or filtered out. An `include` model loses their ids. An
 * `exclude` model gains the ids of the filtered-out rows, and changes only if the table knows every
 * row, because a missing row can also be on another page of the server.
 */
export function getKnownSelection(
  table: Table,
  model: RowSelectionModel,
): RowSelectionModel {
  const { keepNonExistentRowsSelected } = table.store.getProps();
  if (keepNonExistentRowsSelected === true) return model;
  const isExclude = model.type === "exclude";
  if (isExclude && canHaveUnloadedRows(table)) return model;

  const { nodes } = table.selectors.rowTree();
  const filteredIds = isExclude ? null : table.selectors.filteredRowIds();
  const ids = new Set<RowId>();
  for (const id of model.ids) {
    if (!nodes.has(id)) continue;
    if (filteredIds == null || filteredIds.has(id)) ids.add(id);
  }
  if (isExclude) for (const id of selectHiddenRowIds(table)) ids.add(id);
  const known: RowSelectionModel = { type: model.type, ids };
  return isSameRowSelection(model, known) ? model : known;
}
