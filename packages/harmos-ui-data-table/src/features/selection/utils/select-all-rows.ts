import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type RowSelectionModel } from "../types";
import changeRowSelection from "./change-row-selection";
import isRowSelectable, { selectSelectableCheck } from "./is-row-selectable";
import { EMPTY_ROW_SELECTION } from "./row-selection-model";

/** Lists the rows that "select all" reaches: every page, or only the current one. */
function getReachedIds(
  table: Table,
  isPageOnly: boolean,
): ReadonlyArray<RowId> {
  const { selectors } = table;
  if (isPageOnly) {
    return selectors.pageRowIds().filter((id) => isRowSelectable(table, id));
  }
  const filteredIds = selectors.filteredRowIds();
  const ids: Array<RowId> = [];
  for (const id of selectors.rowTree().nodes.keys()) {
    if (filteredIds != null && !filteredIds.has(id)) continue;
    if (isRowSelectable(table, id)) ids.push(id);
  }
  return ids;
}

/** Returns the model after "select all" or "deselect all". */
export function getAllRowsSelection(
  table: Table,
  isSelected: boolean,
  isPageOnly: boolean,
): RowSelectionModel {
  const { isRowSelectable: allows, disableRowSelectionExcludeModel } =
    table.store.getProps();
  const isWholeTable =
    !isPageOnly && allows == null && table.selectors.filteredRowIds() == null;
  if (isWholeTable && !isSelected) return EMPTY_ROW_SELECTION;
  if (isWholeTable && disableRowSelectionExcludeModel !== true) {
    return { type: "exclude", ids: new Set() };
  }
  const ids = getReachedIds(table, isPageOnly);
  const model = table.api.getRowSelectionModel();
  return changeRowSelection(table, model, ids, isSelected);
}

/** Whether one of the ids passes. It stops at the first one that does. */
function hasMatch(ids: Iterable<RowId>, passes: (id: RowId) => boolean) {
  for (const id of ids) if (passes(id)) return true;
  return false;
}

/** How many rows are selected, for the checkbox in the title: all, some or none of them. */
export const selectSelectAllState = createSelector(
  (table: Table) => {
    const { selectors } = table;
    const isPageOnly =
      table.store.getProps().checkboxSelectionVisibleOnly === true;
    return {
      model: table.api.getRowSelectionModel(),
      tree: selectors.rowTree(),
      filteredIds: selectors.filteredRowIds(),
      pageIds: isPageOnly ? selectors.pageRowIds() : null,
      isSelectable: selectSelectableCheck(table),
    };
  },
  (input): "all" | "some" | "none" => {
    const { model, tree, filteredIds, pageIds, isSelectable } = input;
    const isInclude = model.type === "include";
    if (isInclude && model.ids.size === 0) return "none";
    const reached =
      pageIds == null ? (filteredIds ?? tree.nodes) : new Set(pageIds);
    // The two questions end at their first match, so most changes ask the app about few rows.
    const hasListed = hasMatch(
      model.ids,
      (id) => reached.has(id) && isSelectable(id),
    );
    const hasOther = hasMatch(
      reached.keys(),
      (id) => !model.ids.has(id) && isSelectable(id),
    );
    const hasSelected = isInclude ? hasListed : hasOther;
    const hasDeselected = isInclude ? hasOther : hasListed;
    if (!hasSelected) return "none";
    return hasDeselected ? "some" : "all";
  },
);
