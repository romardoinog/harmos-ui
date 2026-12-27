import { type Table } from "../../../core/table";
import { type DataSource } from "../../data-source/types";
import { type RowId, type RowReplacement } from "../../rows/types";
import applyValues from "./apply-values";
import isSameValue from "./is-same-value";

/**
 * The row before and after a save. Both are the same object if no value changed, if the app kept
 * the old row, or if the row left the table or the data source changed during the save. The
 * history then records nothing.
 */
export interface SavedRow {
  oldRow: object;
  newRow: object;
}

/** Saves new values of one row. Rejects if the app or the server refuses them. */
export type SaveRow = (
  id: RowId,
  values: Readonly<Record<string, unknown>>,
) => Promise<SavedRow>;

/** Whether a value differs from the row. Only the `valueSetter` of a column knows what it changes. */
function hasChange(
  { api }: Table,
  row: object,
  values: Readonly<Record<string, unknown>>,
): boolean {
  for (const field of Object.keys(values)) {
    if (api.getColumn(field)?.valueSetter != null) return true;
    if (!isSameValue(values[field], Reflect.get(row, field))) return true;
  }
  return false;
}

function isReplacement(
  result: object | RowReplacement,
): result is RowReplacement {
  return "_action" in result && result._action === "replace";
}

function isRemoval(result: object) {
  return "_action" in result && result._action === "delete";
}

/** Returns the row that the table shows after a save. */
function getShownRow(result: object | RowReplacement, oldRow: object): object {
  if (isReplacement(result)) return result.row;
  return isRemoval(result) ? result : { ...oldRow, ...result };
}

/** Runs a callback of the app. An error reaches the app and also the caller. */
async function reportFailure<Result>(
  { store }: Table,
  run: () => Result | Promise<Result>,
): Promise<Result> {
  try {
    return await run();
  } catch (error) {
    const { onProcessRowUpdateError } = store.getProps();
    if (onProcessRowUpdateError == null) console.error(error);
    else onProcessRowUpdateError(error);
    throw error;
  }
}

/** The new values of one row on their way to the app or the server. */
interface RowEdit extends SavedRow {
  id: RowId;
  /** The data source at the start of the edit. Undefined for a table with its own rows. */
  dataSource: DataSource | undefined;
}

/**
 * Whether the table still has the data source that an edit started with. A new one brings its own
 * rows, so a row with the same id is another row.
 */
function isCurrentSource(
  { store }: Table,
  dataSource: DataSource | undefined,
): boolean {
  return Object.is(store.getProps().dataSource, dataSource);
}

/** Saves through the data source, which also stores the row. */
async function saveOnServer(
  table: Table,
  { id, dataSource, oldRow, newRow }: RowEdit,
): Promise<SavedRow> {
  const result = await table.api.dataSource.editRow({
    rowId: id,
    updatedRow: newRow,
    previousRow: oldRow,
  });
  const unchanged = { oldRow, newRow: oldRow };
  if (!isCurrentSource(table, dataSource)) return unchanged;
  if (result == null) throw new Error("The data source did not save the row.");
  if (table.selectors.latestRow(id) == null) return unchanged;
  const shownRow = getShownRow(result, oldRow);
  table.events.publish("rowUpdateSaved", { id, oldRow, newRow: shownRow });
  return { oldRow, newRow: shownRow };
}

/** A row that the app has accepted. */
interface AcceptedRow extends RowEdit {
  /** What `processRowUpdate` returned, or the new row. */
  result: object | RowReplacement;
}

/** An accepted row that waits to be stored, with the end of its promise. */
interface WaitingRow extends AcceptedRow {
  resolve: (saved: SavedRow) => void;
  reject: (error: unknown) => void;
}

/**
 * Creates the ids of the rows with a running save. An id goes away together with its row, so a new
 * row with the same id does not get the old edit.
 */
function createKeptRows(table: Table): Set<RowId> {
  const keptRows = new Set<RowId>();
  table.events.subscribe("rowsDelete", ({ ids }) => {
    for (const id of ids) keptRows.delete(id);
  });
  table.events.subscribe("rowsSet", () => {
    // A row of a server also leaves with its page, and it can come back as the same row.
    if (table.store.getProps().dataSource != null) return;
    for (const id of keptRows) {
      if (table.selectors.latestRow(id) == null) keptRows.delete(id);
    }
  });
  return keptRows;
}

/** Tells about each row, and then stores all of them with one update. */
function storeRows(
  table: Table,
  keptRows: ReadonlySet<RowId>,
  rows: ReadonlyArray<WaitingRow>,
) {
  const { api, events, selectors } = table;
  const hasLeft = ({ id, dataSource }: RowEdit) =>
    !keptRows.has(id) ||
    !isCurrentSource(table, dataSource) ||
    selectors.latestRow(id) == null;
  const announced: Array<WaitingRow> = [];
  for (const row of rows) {
    const { id, oldRow, newRow, result } = row;
    if (hasLeft(row)) {
      row.resolve({ oldRow, newRow: oldRow });
      continue;
    }
    try {
      // It throws without an id. `updateRows` would then refuse the other rows too.
      api.getRowId(isReplacement(result) ? result.row : result);
      // The event comes first: `rowsSet` makes the history check its newest step, which must
      // already be this change.
      if (!isRemoval(result)) {
        events.publish("rowUpdateSaved", { id, oldRow, newRow });
      }
      announced.push(row);
    } catch (error) {
      row.reject(error);
    }
  }
  const updates: Array<object | RowReplacement> = [];
  for (const row of announced) {
    // `updateRows` would add a row that a handler of the events took away.
    if (!hasLeft(row)) updates.push(row.result);
  }
  api.updateRows(updates);
}

/**
 * Creates the store of the accepted rows. The rows of one turn are stored together, because each
 * update copies, sorts and filters all rows, which would block the page for a large paste.
 */
function createRowStore(table: Table, keptRows: ReadonlySet<RowId>) {
  let waiting: Array<WaitingRow> = [];

  function storeWaiting() {
    const rows = waiting;
    waiting = [];
    try {
      table.store.batch(() => storeRows(table, keptRows, rows));
      // It does nothing for a row that `storeRows` settled already.
      for (const { oldRow, newRow, resolve } of rows) {
        resolve({ oldRow, newRow });
      }
    } catch (error) {
      for (const { reject } of rows) reject(error);
    }
  }

  return (row: AcceptedRow) =>
    new Promise<SavedRow>((resolve, reject) => {
      if (waiting.length === 0) queueMicrotask(storeWaiting);
      waiting.push({ ...row, resolve, reject });
    });
}

/** Asks `processRowUpdate` for the row to store, and stores it. */
async function saveInTable(
  table: Table,
  store: (row: AcceptedRow) => Promise<SavedRow>,
  edit: RowEdit,
): Promise<SavedRow> {
  const { id, oldRow, newRow } = edit;
  const { processRowUpdate } = table.store.getProps();
  let result: object | RowReplacement = newRow;
  if (processRowUpdate != null) {
    result = await reportFailure(table, () =>
      processRowUpdate(newRow, oldRow, { rowId: id }),
    );
  }
  if (Object.is(result, oldRow)) return { oldRow, newRow: oldRow };
  return store({ ...edit, newRow: getShownRow(result, oldRow), result });
}

/**
 * Creates the way that every edit takes to the rows. Two saves of the same row run one after the
 * other, so the second one starts from the result of the first one.
 */
export default function createRowSaver(table: Table): SaveRow {
  const running = new Map<RowId, Promise<unknown>>();
  const keptRows = createKeptRows(table);
  const store = createRowStore(table, keptRows);

  async function save(
    id: RowId,
    values: Readonly<Record<string, unknown>>,
    before: Promise<unknown> | null,
  ) {
    // Read before the first wait, because the values belong to a row of this data source.
    const { dataSource } = table.store.getProps();
    // The caller of the save before handles its error.
    if (before != null) await Promise.allSettled([before]);
    // Not `getRow`: with `throttleRowsMs`, the row of the save before can still wait.
    const oldRow = table.selectors.latestRow(id);
    if (oldRow == null) throw new Error(`There is no row with the id ${id}.`);
    const unchanged = { oldRow, newRow: oldRow };
    if (!isCurrentSource(table, dataSource)) return unchanged;
    if (!hasChange(table, oldRow, values)) return unchanged;
    keptRows.add(id);
    try {
      const newRow = await reportFailure(table, () =>
        applyValues(table, oldRow, values),
      );
      if (!isCurrentSource(table, dataSource)) return unchanged;
      const edit = { id, dataSource, oldRow, newRow };
      // Without `await`, `finally` would run before the save ends.
      return dataSource?.updateRow == null
        ? await saveInTable(table, store, edit)
        : await saveOnServer(table, edit);
    } finally {
      keptRows.delete(id);
    }
  }

  return async (id, values) => {
    const current = save(id, values, running.get(id) ?? null);
    running.set(id, current);
    try {
      return await current;
    } finally {
      if (running.get(id) === current) running.delete(id);
    }
  };
}
