import { ROOT_ROW_ID, type RowId, type RowTree } from "../../rows/types";

/** Returns the children of each parent in the order of `sortedIds`, without the footers. */
export default function getSortedChildren(
  tree: RowTree,
  sortedIds: ReadonlyArray<RowId>,
): ReadonlyMap<RowId, ReadonlyArray<RowId>> {
  // The sort of a flat tree lists only the top level, which can have a hundred thousand rows.
  if (!tree.isNested) return new Map([[ROOT_ROW_ID, sortedIds]]);
  const childLists = new Map<RowId, Array<RowId>>();
  for (let i = 0, len = sortedIds.length; i < len; i++) {
    const id = sortedIds[i];
    const node = id === undefined ? null : (tree.nodes.get(id) ?? null);
    if (node == null || node.parentId == null) continue;
    if (node.type === "footer") continue;
    const siblings = childLists.get(node.parentId);
    if (siblings == null) childLists.set(node.parentId, [node.id]);
    else siblings.push(node.id);
  }
  return childLists;
}
