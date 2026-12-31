import {
  type RowGroupingKey,
  type RowNode,
  type RowTree,
} from "../../rows/types";

/** Reads the key of each group from a node up to the top, by the field of the group. */
function readGroupKeys({ nodes }: RowTree, from: RowNode | null) {
  const keys = new Map<string, RowGroupingKey>();
  let node = from;
  while (node?.parentId != null) {
    if (node.groupingField != null) {
      keys.set(node.groupingField, node.groupingKey);
    }
    node = nodes.get(node.parentId) ?? null;
  }
  return keys;
}

function isSameKey(a: RowGroupingKey, b: RowGroupingKey) {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  return Object.is(a, b);
}

/**
 * Returns the grouping fields that a row must change to stand under another group. Null is the
 * key of a row outside of the groups of a field.
 */
export default function getChangedKeys(
  tree: RowTree,
  source: RowNode,
  newParent: RowNode,
): ReadonlyMap<string, RowGroupingKey> {
  const oldParent =
    source.parentId == null ? null : (tree.nodes.get(source.parentId) ?? null);
  const changed = readGroupKeys(tree, newParent);
  for (const [field, oldKey] of readGroupKeys(tree, oldParent)) {
    const newKey = changed.get(field) ?? null;
    if (isSameKey(newKey, oldKey)) changed.delete(field);
    else changed.set(field, newKey);
  }
  return changed;
}
