import { type Table } from "../../../core/table";
import {
  ROOT_ROW_ID,
  type RowId,
  type RowNode,
  type RowTree,
} from "../../rows/types";
import { type DropPosition } from "../types";
import getChangedKeys from "./get-changed-keys";

/** A move that the table allows, with the rows as they stand before it. */
export interface RowMove {
  source: RowNode;
  target: RowNode;
  position: DropPosition;
  newParent: RowNode;
}

/** Whether the node is a row that can move, and not a footer, a skeleton or the root. */
function isMovable({ id, type }: RowNode) {
  return id !== ROOT_ROW_ID && (type === "leaf" || type === "group");
}

/** Whether a node is the given row, or stands anywhere under it. */
function isWithin({ nodes }: RowTree, from: RowNode, id: RowId) {
  let node: RowNode | null = from;
  while (node != null) {
    if (node.id === id) return true;
    node = node.parentId == null ? null : (nodes.get(node.parentId) ?? null);
  }
  return false;
}

/** Whether the path of a tree row can change to the new parent. */
function canChangePath(table: Table, tree: RowTree, move: RowMove) {
  const { getTreeDataPath, setTreeDataPath } = table.store.getProps();
  if (getTreeDataPath == null || setTreeDataPath == null) return false;
  // Two rows with the same path would become one branch.
  for (const id of move.newParent.children ?? []) {
    const sibling = tree.nodes.get(id);
    if (sibling?.groupingKey === move.source.groupingKey) return false;
  }
  return true;
}

/** Whether the new parent holds what moves: groups of the same level, or rows. */
function fitsLevel(table: Table, tree: RowTree, move: RowMove) {
  const { source, target, position, newParent } = move;
  const fields = table.api.getRowGroupingModel();
  if (source.type === "group") {
    if (newParent.depth !== source.depth - 1) return false;
    if (position !== "inside") {
      return target.groupingField === source.groupingField;
    }
    const parentLevel = fields.indexOf(newParent.groupingField ?? "");
    return parentLevel < fields.indexOf(source.groupingField ?? "");
  }
  if (newParent.groupingField != null) {
    if (newParent.groupingField === fields.at(-1)) return true;
  }
  // The rows stand ahead of the groups, so the first child tells whether there is one.
  const [firstId] = newParent.children ?? [];
  return firstId !== undefined && tree.nodes.get(firstId)?.type === "leaf";
}

/** Returns the first row of the app under a group. Its cells made the keys of the group. */
function getFirstRow(table: Table, { nodes }: RowTree, group: RowNode) {
  let node: RowNode | null = group;
  while (node?.type === "group") {
    const firstId: RowId | null = node.children?.[0] ?? null;
    node = firstId == null ? null : (nodes.get(firstId) ?? null);
  }
  return node == null ? null : table.api.getRow(node.id);
}

/** Whether a row can take the keys of the groups around its new place. */
function canChangeGroup(table: Table, tree: RowTree, move: RowMove) {
  if (table.api.getRowGroupingModel().length === 0) return false;
  if (!fitsLevel(table, tree, move)) return false;
  const { source, newParent } = move;
  const rowInside = getFirstRow(table, tree, newParent);
  for (const field of getChangedKeys(tree, source, newParent).keys()) {
    const column = table.api.getColumn(field);
    if (column?.groupingValueSetter != null) continue;
    // The table cannot turn a computed key back into the value of the row.
    if (column?.groupingValueGetter != null) return false;
    if (column?.valueGetter != null) return false;
    // The key of a list or an object is the shown text, for example "Red, Blue".
    const value: unknown =
      rowInside == null ? null : Reflect.get(rowInside, field);
    const isObject = typeof value === "object" && value != null;
    if (isObject && !(value instanceof Date)) return false;
  }
  return true;
}

/** Returns the move of a row next to or into another one. Null if the table does not allow it. */
export default function getRowMove(
  table: Table,
  sourceId: RowId,
  targetId: RowId,
  position: DropPosition,
): RowMove | null {
  const tree = table.selectors.rowTree();
  const { treeData, dataSource, isValidRowReorder } = table.store.getProps();
  const source = tree.nodes.get(sourceId) ?? null;
  const target = tree.nodes.get(targetId) ?? null;
  if (source == null || target == null) return null;
  if (!isMovable(source) || !isMovable(target)) return null;
  if (isWithin(tree, target, source.id)) return null;
  // The rows of a pivot are computed, and the server owns the order of its groups.
  if (table.api.isPivotActive()) return null;
  if (dataSource != null && tree.isNested) return null;

  const newParentId = position === "inside" ? target.id : target.parentId;
  const newParent = tree.nodes.get(newParentId ?? ROOT_ROW_ID) ?? null;
  if (newParent == null) return null;
  const move = { source, target, position, newParent };
  if (newParent.id !== source.parentId) {
    const canChange = treeData === true ? canChangePath : canChangeGroup;
    if (!canChange(table, tree, move)) return null;
  }
  const isRejected =
    isValidRowReorder?.({
      sourceNode: source,
      targetNode: target,
      dropPosition: position,
      api: table.api,
    }) === false;
  return isRejected ? null : move;
}
