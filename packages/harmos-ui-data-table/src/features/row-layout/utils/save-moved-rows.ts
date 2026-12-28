import { type Table } from "../../../core/table";
import { type KeptRow, setVersions } from "../../editing/utils/row-saves";
import { getShownRow } from "../../editing/utils/saved-row";
import {
  type RowId,
  type RowNode,
  type RowReplacement,
} from "../../rows/types";
import getChangedKeys from "./get-changed-keys";
import { type RowMove } from "./get-row-move";
import listRowIdsUnder from "./list-row-ids-under";

/** Returns the names from the top of the tree to a node. */
function getPathOfNode(table: Table, node: RowNode): ReadonlyArray<string> {
  const { nodes } = table.selectors.rowTree();
  const path: Array<string> = [];
  let step: RowNode | null = node;
  while (step?.parentId != null) {
    path.push(String(step.groupingKey));
    step = nodes.get(step.parentId) ?? null;
  }
  return path.reverse();
}

/** Returns what gives a row its new path, or the keys of its new groups. */
function createRowChange(
  table: Table,
  { source, newParent }: RowMove,
): (row: object) => object {
  const { treeData, getTreeDataPath, setTreeDataPath } = table.store.getProps();
  if (treeData === true) {
    const parentPath = getPathOfNode(table, newParent);
    return (row) => {
      if (getTreeDataPath == null || setTreeDataPath == null) return row;
      // A row below the moved one keeps the part of its path from the moved row on.
      const ownPath = getTreeDataPath(row).slice(source.depth);
      return setTreeDataPath([...parentPath, ...ownPath], row);
    };
  }
  const changedKeys = getChangedKeys(
    table.selectors.rowTree(),
    source,
    newParent,
  );
  return (row) => {
    let newRow = row;
    for (const [field, key] of changedKeys) {
      const setKey = table.api.getColumn(field)?.groupingValueSetter;
      newRow =
        setKey == null ? { ...newRow, [field]: key } : setKey(key, newRow);
    }
    return newRow;
  };
}

/** One row before and after the save of its move. */
export interface MovedRow {
  id: RowId;
  /** The id after the move, which is another one if it comes from the path. */
  newId: RowId;
  oldRow: object;
  /** The row that the move asked the app to save. */
  newRow: object;
  /** What `processRowUpdate` returned, or the new row. */
  result: object | RowReplacement;
  /** The row to show. */
  shownRow: object;
}

/** Changes one row, and saves it with `processRowUpdate`. */
async function saveRow(
  table: Table,
  id: RowId,
  oldRow: object,
  { changeRow, kept }: { changeRow: (row: object) => object; kept?: KeptRow },
): Promise<MovedRow> {
  const newRow = changeRow(oldRow);
  // An edit that starts during the move belongs to one of the two rows.
  if (kept != null) setVersions(kept, [oldRow, newRow]);
  const { processRowUpdate } = table.store.getProps();
  let result: object | RowReplacement = newRow;
  if (processRowUpdate != null) {
    result = await processRowUpdate(newRow, oldRow, { rowId: id });
  }
  const shownRow = getShownRow(result, oldRow);
  // It throws without an id, so the answer counts as a failed save.
  const newId = table.api.getRowId(shownRow);
  return { id, newId, oldRow, newRow, result, shownRow };
}

/** The saved rows, and the reason of each save that failed. */
interface SavedMove {
  rows: ReadonlyArray<MovedRow>;
  errors: ReadonlyArray<unknown>;
}

/** Changes and saves every row that moves to another parent, one save per row. */
export default async function saveMovedRows(
  table: Table,
  move: RowMove,
  keptRows: ReadonlyMap<RowId, KeptRow>,
): Promise<SavedMove> {
  const changeRow = createRowChange(table, move);
  const saves: Array<Promise<MovedRow>> = [];
  for (const id of listRowIdsUnder(table, move.source.id)) {
    // Not `getRow`: with `throttleRowsMs`, a newer version of the row can still wait.
    const oldRow = table.selectors.latestRow(id);
    if (oldRow == null) continue;
    const kept = keptRows.get(id);
    // The row left while the move waited, so the row that is there now is another one.
    if (kept?.versions.length === 0) continue;
    saves.push(saveRow(table, id, oldRow, { changeRow, kept }));
  }
  const rows: Array<MovedRow> = [];
  const errors: Array<unknown> = [];
  for (const saved of await Promise.allSettled(saves)) {
    if (saved.status === "fulfilled") rows.push(saved.value);
    else errors.push(saved.reason);
  }
  return { rows, errors };
}
