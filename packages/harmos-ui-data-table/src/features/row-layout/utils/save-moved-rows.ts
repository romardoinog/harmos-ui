import { type Table } from "../../../core/table";
import { type RowId, type RowNode } from "../../rows/types";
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

/** Saves one row with `processRowUpdate`, and returns the row to show. */
async function saveRow(
  table: Table,
  rowId: RowId,
  newRow: object,
  oldRow: object,
): Promise<object> {
  const { processRowUpdate } = table.store.getProps();
  if (processRowUpdate == null) return newRow;
  const saved = await processRowUpdate(newRow, oldRow, { rowId });
  if (!("_action" in saved) || saved._action !== "replace") return saved;
  const hasRow = "row" in saved && typeof saved.row === "object";
  return hasRow && saved.row != null ? saved.row : saved;
}

/** The saved rows by id, and the reason of each save that failed. */
export interface SavedRows {
  rows: ReadonlyMap<RowId, object>;
  errors: ReadonlyArray<unknown>;
}

/** Changes and saves every row that moves to another parent, one save per row. */
export default async function saveMovedRows(
  table: Table,
  move: RowMove,
): Promise<SavedRows> {
  const changeRow = createRowChange(table, move);
  const oldRows = table.api.getRowModels();
  const ids = listRowIdsUnder(table, move.source.id);
  const saves: Array<Promise<object>> = [];
  for (const id of ids) {
    const oldRow = oldRows.get(id);
    if (oldRow != null) {
      saves.push(saveRow(table, id, changeRow(oldRow), oldRow));
    }
  }
  const results = await Promise.allSettled(saves);
  const rows = new Map<RowId, object>();
  const errors: Array<unknown> = [];
  for (let i = 0, len = results.length; i < len; i++) {
    const id = ids[i];
    const result = results[i];
    if (id === undefined || result == null) continue;
    if (result.status === "fulfilled") rows.set(id, result.value);
    else errors.push(result.reason);
  }
  return { rows, errors };
}
