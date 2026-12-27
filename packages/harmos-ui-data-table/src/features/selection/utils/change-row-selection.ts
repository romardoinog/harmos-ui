import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId, type RowNode } from "../../rows/types";
import { type RowSelectionModel } from "../types";
import isRowSelectable from "./is-row-selectable";

/** A copy of a model that hides if its ids are the selected ones or the other ones. */
function createDraft({ type, ids: givenIds }: RowSelectionModel) {
  const ids = new Set(givenIds);
  const isInclude = type === "include";
  return {
    ids,
    has: (id: RowId) => ids.has(id) === isInclude,
    mark(id: RowId, isSelected: boolean) {
      if (isSelected === isInclude) ids.add(id);
      else ids.delete(id);
    },
  };
}

type Draft = ReturnType<typeof createDraft>;

/** Gives every row under the changed ones the same mark. */
function markDescendants(
  table: Table,
  draft: Draft,
  ids: ReadonlyArray<RowId>,
  isSelected: boolean,
) {
  const { nodes } = table.selectors.rowTree();
  const filteredIds = table.selectors.filteredRowIds();
  const visited = new Set<RowId>();
  const waiting = [...ids];
  while (waiting.length > 0) {
    const id = waiting.pop();
    if (id === undefined || visited.has(id)) continue;
    visited.add(id);
    for (const childId of nodes.get(id)?.children ?? []) {
      if (filteredIds != null && !filteredIds.has(childId)) continue;
      if (!isSelected || isRowSelectable(table, childId)) {
        draft.mark(childId, isSelected);
      }
      waiting.push(childId);
    }
  }
}

/** Lists the groups above the rows, the deepest ones first. */
function getAncestors(
  nodes: ReadonlyMap<RowId, RowNode>,
  ids: ReadonlyArray<RowId>,
): ReadonlyArray<RowNode> {
  const ancestors = new Map<RowId, RowNode>();
  for (const id of ids) {
    let parentId = nodes.get(id)?.parentId ?? null;
    while (parentId != null && parentId !== ROOT_ROW_ID) {
      const parent = nodes.get(parentId) ?? null;
      if (parent == null || ancestors.has(parentId)) break;
      ancestors.set(parentId, parent);
      parentId = parent.parentId;
    }
  }
  return [...ancestors.values()].sort((a, b) => b.depth - a.depth);
}

/** Selects each group whose rows are all selected, and deselects the others. */
function markAncestors(
  table: Table,
  draft: Draft,
  ids: ReadonlyArray<RowId>,
  isSelected: boolean,
) {
  const filteredIds = table.selectors.filteredRowIds();

  function hasAllChildren({ children }: RowNode) {
    let hasChild = false;
    for (const childId of children ?? []) {
      if (filteredIds != null && !filteredIds.has(childId)) continue;
      if (!isRowSelectable(table, childId)) continue;
      if (!draft.has(childId)) return false;
      hasChild = true;
    }
    return hasChild;
  }

  for (const parent of getAncestors(table.selectors.rowTree().nodes, ids)) {
    if (!isSelected) draft.mark(parent.id, false);
    else if (isRowSelectable(table, parent.id) && hasAllChildren(parent)) {
      draft.mark(parent.id, true);
    }
  }
}

/**
 * Returns the model after some rows are selected or deselected. The rows under a group and the
 * groups above a row follow, as `rowSelectionPropagation` says.
 */
export default function changeRowSelection(
  table: Table,
  model: RowSelectionModel,
  ids: ReadonlyArray<RowId>,
  isSelected: boolean,
): RowSelectionModel {
  const { rowSelectionPropagation, disableMultipleRowSelection } =
    table.store.getProps();
  const { parents = true, descendants = true } = rowSelectionPropagation ?? {};
  const changedIds = isSelected
    ? ids.filter((id) => isRowSelectable(table, id))
    : ids;
  const draft = createDraft(model);
  for (const id of changedIds) draft.mark(id, isSelected);
  if (
    disableMultipleRowSelection !== true &&
    table.selectors.rowTree().isNested
  ) {
    if (descendants) markDescendants(table, draft, changedIds, isSelected);
    if (parents) markAncestors(table, draft, changedIds, isSelected);
  }
  return { type: model.type, ids: draft.ids };
}
