import { type Table } from "../../../core/table";
import {
  holdRows,
  isKept,
  isMoving,
  type RowHold,
  setVersions,
} from "../../editing/utils/row-saves";
import {
  getChangedFields,
  isRemoval,
  isReplacement,
  mergeSavedRow,
} from "../../editing/utils/saved-row";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type DropPosition, type RowOrderChange } from "../types";
import getReorderedRows from "./get-reordered-rows";
import getRowMove, { type RowMove } from "./get-row-move";
import listRowIdsUnder from "./list-row-ids-under";
import saveMovedRows, { type MovedRow } from "./save-moved-rows";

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
  const [firstRow] = movedRows.values();
  if (firstRow == null) return null;
  // Not `setRows`, which forgets the updates that wait for `throttleRowsMs`.
  table.events.publish("rowsArrange", {
    rows: getReorderedRows(table, move, movedRows),
  });
  // Not the key of the map: an id that comes from the path of a tree row changes with the move.
  const place = findNewPlace(table, move, table.api.getRowId(firstRow));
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

/**
 * Returns the row that is there now, or null if the app deleted or replaced it during the save. A
 * move must not add the first one again, and not write to the second one.
 */
function getCurrentRow(table: Table, moved: MovedRow, { kept }: RowHold) {
  const { id, newId, oldRow, newRow, shownRow } = moved;
  const { latestRow } = table.selectors;
  // `processRowUpdate` can store the row itself, under the new id.
  const row = latestRow(newId) ?? latestRow(id);
  if (row == null) return null;
  const versions = [newRow, shownRow];
  // After a delete, only a row that already has the new values is the one of the move.
  const isGone = newId === id && kept.get(id)?.versions.length === 0;
  if (!isGone) versions.push(oldRow);
  const fields = getChangedFields(oldRow, newRow);
  return isKept({ versions }, row, fields) ? row : null;
}

/**
 * Lists the updates that must follow a move. With `throttleRowsMs`, an older update of the row can
 * still wait. It would bring back the old group, or the row under its old id.
 */
function getLateUpdates(
  table: Table,
  { id, newId }: MovedRow,
  row: object,
): ReadonlyArray<object> {
  const latestRow = table.selectors.latestRow(id);
  if (latestRow == null || Object.is(latestRow, table.api.getRow(id))) {
    return [];
  }
  return [newId === id ? row : { ...latestRow, _action: "delete" }];
}

/** Stores the saved rows at their new place. Returns the change for the app, or null. */
function storeSavedRows(
  table: Table,
  move: RowMove,
  savedRows: ReadonlyArray<MovedRow>,
  { hold, oldIndex }: { hold: RowHold; oldIndex: number },
) {
  const movedRows = new Map<RowId, object>();
  const updates: Array<object> = [];
  for (const saved of savedRows) {
    const { id, oldRow, newRow: sentRow, result, shownRow } = saved;
    const currentRow = getCurrentRow(table, saved, hold);
    if (currentRow == null) continue;
    if (isRemoval(result)) {
      updates.push(result);
      continue;
    }
    let row = shownRow;
    if (!isReplacement(result)) {
      row = mergeSavedRow(currentRow, { oldRow, sentRow, result });
    }
    movedRows.set(id, row);
    updates.push(...getLateUpdates(table, saved, row));
  }
  const change = storeMove(table, move, movedRows, oldIndex);
  if (updates.length > 0) table.api.updateRows(updates);
  for (const id of movedRows.keys()) {
    const kept = hold.kept.get(id);
    const storedRow = table.selectors.latestRow(id);
    if (kept != null && storedRow != null) setVersions(kept, [storedRow]);
  }
  return change;
}

/** Moves a row to another parent, which changes and saves the rows first. */
async function moveToParent(table: Table, move: RowMove, hold: RowHold) {
  // `processRowUpdate` can store the saved rows itself, and then the old place is gone.
  const oldIndex = getOldIndex(table, move);
  const { rows, errors } = await saveMovedRows(table, move, hold.kept);
  const change = storeSavedRows(table, move, rows, { hold, oldIndex });
  if (errors.length === 0) {
    if (change != null) reportChange(table, change);
    return;
  }
  const { onProcessRowUpdateError } = table.store.getProps();
  // Without a handler, the caller of `setRowPosition` gets the error.
  if (onProcessRowUpdateError == null) throw errors[0];
  for (const error of errors) onProcessRowUpdateError(error);
}

/**
 * Moves a row next to or into another one. A move to another parent waits for the running saves of
 * its rows, and later edits and moves of them wait for this one.
 */
export async function moveRow(
  table: Table,
  sourceId: RowId,
  targetId: RowId,
  position: DropPosition,
): Promise<void> {
  const getMove = () => getRowMove(table, sourceId, targetId, position);
  let move = getMove();
  if (move == null) return;
  const ids = listRowIdsUnder(table, sourceId);
  const isSameParent = move.newParent.id === move.source.parentId;
  // It saves nothing, so only a move that has not ended can write over it.
  if (isSameParent && !isMoving(table, ids)) {
    moveAmongSiblings(table, move);
    return;
  }
  // A generated group has no row of its own.
  const hasRow = table.selectors.latestRow(sourceId) != null;
  const hold = holdRows(table, ids);
  try {
    if (hold.before.length > 0) {
      await Promise.allSettled(hold.before);
      // The app deleted the row. The rows below it must not move without it.
      if (hasRow && hold.kept.get(sourceId)?.versions.length === 0) return;
      // The saves can have changed the tree.
      move = getMove();
      if (move == null) return;
    }
    if (move.newParent.id !== move.source.parentId) {
      await moveToParent(table, move, hold);
    } else moveAmongSiblings(table, move);
  } finally {
    hold.release();
  }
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
