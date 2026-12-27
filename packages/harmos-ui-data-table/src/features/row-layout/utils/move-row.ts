import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type DropPosition, type RowOrderChange } from "../types";
import getReorderedRows from "./get-reordered-rows";
import getRowMove, { type RowMove } from "./get-row-move";
import listRowIdsUnder from "./list-row-ids-under";
import saveMovedRows from "./save-moved-rows";

function toParent(id: RowId | null): RowId | null {
  return id === ROOT_ROW_ID ? null : id;
}

function getSiblings(table: Table, parentId: RowId | null) {
  return table.selectors.rowTree().nodes.get(parentId ?? "")?.children ?? [];
}

function reportChange(table: Table, change: RowOrderChange) {
  table.store.batch(() => {
    table.store.getProps().onRowOrderChange?.(change);
    table.events.publish("rowOrderChange", change);
  });
}

/** Returns where the moved row stands now. A group has another id after a move to another parent. */
function findNewPlace(table: Table, move: RowMove, firstRowId: RowId) {
  const { nodes } = table.selectors.rowTree();
  const depth = move.newParent.depth + 1;
  let node = nodes.get(firstRowId) ?? null;
  while (node != null && node.depth > depth && node.parentId != null) {
    node = nodes.get(node.parentId) ?? null;
  }
  if (node == null) return null;
  return {
    targetIndex: getSiblings(table, node.parentId).indexOf(node.id),
    newParent: toParent(node.parentId),
  };
}

/** Returns the index of the row among its siblings, before the move. */
function getOldIndex(table: Table, { source }: RowMove) {
  return getSiblings(table, source.parentId).indexOf(source.id);
}

/** Stores the new order. Returns the change for the app, or null if nothing moved. */
function storeMove(
  table: Table,
  move: RowMove,
  movedRows: ReadonlyMap<RowId, object>,
  oldIndex: number,
): RowOrderChange | null {
  const { source } = move;
  const oldParent = toParent(source.parentId);
  const [firstRowId] = movedRows.keys();
  if (firstRowId === undefined) return null;
  // Not `setRows`, which forgets the updates that wait for `throttleRowsMs`.
  table.events.publish("rowsArrange", {
    rows: getReorderedRows(table, move, movedRows),
  });
  const place = findNewPlace(table, move, firstRowId);
  if (place == null) return null;
  if (place.newParent === oldParent && place.targetIndex === oldIndex) {
    return null;
  }
  // A generated group has no row of its own among the moved ones.
  const row = movedRows.get(source.id) ?? null;
  return { row, oldIndex, oldParent, ...place };
}

/** Returns the index that the row takes in the list of its own siblings. */
function getIndexAmongSiblings({
  source,
  target,
  position,
  newParent,
}: RowMove) {
  const others = (newParent.children ?? []).filter((id) => id !== source.id);
  if (position === "inside") return others.length;
  return others.indexOf(target.id) + (position === "below" ? 1 : 0);
}

/** Moves a row to another place under the same parent. */
export function moveAmongSiblings(table: Table, move: RowMove): void {
  const { source } = move;
  const oldIndex = getOldIndex(table, move);
  const targetIndex = getIndexAmongSiblings(move);
  if (oldIndex === targetIndex) return;

  const movedRows = new Map<RowId, object>();
  for (const id of listRowIdsUnder(table, source.id)) {
    const row = table.api.getRow(id);
    if (row != null) movedRows.set(id, row);
  }
  let change: RowOrderChange | null = null;
  if (table.store.getProps().dataSource == null) {
    change = storeMove(table, move, movedRows, oldIndex);
  } else {
    // The server owns the order, so the app saves the change and loads the rows again.
    const parent = toParent(source.parentId);
    change = {
      row: table.api.getRow(source.id),
      oldIndex,
      targetIndex,
      oldParent: parent,
      newParent: parent,
    };
  }
  if (change != null) reportChange(table, change);
}

/** Leaves out the rows that the app deleted during the save, because a move must not add them again. */
function keepKnownRows(table: Table, savedRows: ReadonlyMap<RowId, object>) {
  const { getRowModels, getRowId } = table.api;
  const rowsById = getRowModels();
  const knownRows = new Map<RowId, object>();
  for (const [id, row] of savedRows) {
    // An id that comes from the path is another one after the move.
    if (rowsById.has(id) || rowsById.has(getRowId(row))) knownRows.set(id, row);
  }
  return knownRows;
}

/** Moves a row next to or into another one. A new parent changes and saves the rows first. */
export async function moveRow(
  table: Table,
  sourceId: RowId,
  targetId: RowId,
  position: DropPosition,
): Promise<void> {
  const move = getRowMove(table, sourceId, targetId, position);
  if (move == null) return;
  if (move.newParent.id === move.source.parentId) {
    moveAmongSiblings(table, move);
    return;
  }
  // `processRowUpdate` can store the saved rows itself, and then the old place is gone.
  const oldIndex = getOldIndex(table, move);
  const { rows, errors } = await saveMovedRows(table, move);
  const change = storeMove(table, move, keepKnownRows(table, rows), oldIndex);
  if (errors.length === 0) {
    if (change != null) reportChange(table, change);
    return;
  }
  const { onProcessRowUpdateError } = table.store.getProps();
  // Without a handler, the caller of `setRowPosition` gets the error.
  if (onProcessRowUpdateError == null) throw errors[0];
  for (const error of errors) onProcessRowUpdateError(error);
}

/** Moves a row to an index in the list of its siblings. An index outside of it means its end. */
export function moveRowToIndex(
  table: Table,
  id: RowId,
  targetIndex: number,
): void {
  const node = table.selectors.rowTree().nodes.get(id) ?? null;
  if (node == null) return;
  const siblings = getSiblings(table, node.parentId);
  const index = Math.max(0, Math.min(targetIndex, siblings.length - 1));
  const targetId = siblings[index];
  if (targetId === undefined || targetId === id) return;
  const position = index > siblings.indexOf(id) ? "below" : "above";
  const move = getRowMove(table, id, targetId, position);
  if (move != null) moveAmongSiblings(table, move);
}
