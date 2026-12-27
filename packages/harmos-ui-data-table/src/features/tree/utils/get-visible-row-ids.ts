import { type AggregationLookup } from "../../aggregation/types";
import { type FilteredRowIds } from "../../filtering/types";
import {
  ROOT_ROW_ID,
  type RowId,
  type RowNode,
  type RowTree,
} from "../../rows/types";
import getSortedChildren from "./get-sorted-children";
import { getFooterId } from "./node-ids";

/** What decides which rows a person sees. */
export interface VisibleRowsInput {
  tree: RowTree;
  sortedIds: ReadonlyArray<RowId>;
  filteredIds: FilteredRowIds;
  aggregation: AggregationLookup;
  isExpanded: (node: RowNode) => boolean;
}

/**
 * Lists the rows that pass the filter, with the ones of a closed group left out. The footer of a
 * group comes after its last row, and only if the group has a result and at least one row.
 */
export default function getVisibleRowIds(
  input: VisibleRowsInput,
): ReadonlyArray<RowId> {
  const { tree, sortedIds, filteredIds, aggregation, isExpanded } = input;
  const canHideRows = tree.isNested || filteredIds != null;
  // Without a result, there is no footer to add either.
  if (!canHideRows && aggregation.size === 0) return sortedIds;
  const childLists = getSortedChildren(tree, sortedIds);
  const visibleIds: Array<RowId> = [];

  function addChildren(parentId: RowId) {
    const countBefore = visibleIds.length;
    const children = childLists.get(parentId) ?? [];
    for (let i = 0, len = children.length; i < len; i++) {
      const id = children[i];
      const node = id === undefined ? null : (tree.nodes.get(id) ?? null);
      if (node == null) continue;
      if (filteredIds != null && !filteredIds.has(node.id)) continue;
      visibleIds.push(node.id);
      if (node.type === "group" && isExpanded(node)) addChildren(node.id);
    }
    const footerId = getFooterId(parentId);
    if (
      visibleIds.length > countBefore &&
      aggregation.has(parentId) &&
      tree.nodes.has(footerId)
    ) {
      visibleIds.push(footerId);
    }
  }

  addChildren(ROOT_ROW_ID);
  return visibleIds;
}
