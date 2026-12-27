import { type Table } from "../../../core/table";
import { type DataSource } from "../../data-source/types";
import { type RowId, type RowReplacement } from "../../rows/types";
import applyValues from "./apply-values";
import isSameValue, { isPlainObject } from "./is-same-value";

/**
 * The row before and after a save. Both are the same object if no value changed, if the app kept
 * the old row, or if the table dropped the edit because its row left or was replaced, or because
 * the data source changed. The history then records nothing.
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
  kept: KeptRow;
  /** The fields that the edit changes. */
  fields: ReadonlyArray<string>;
}

/** Returns the fields that an edit changes. A `valueSetter` can write to other fields than its own. */
function getEditedFields(
  values: Readonly<Record<string, unknown>>,
  oldRow: object,
  newRow: object,
): ReadonlyArray<string> {
  const fields = new Set(Object.keys(values));
  for (const field of Object.keys({ ...oldRow, ...newRow })) {
    const oldValue: unknown = Reflect.get(oldRow, field);
    if (!isSameValue(oldValue, Reflect.get(newRow, field))) fields.add(field);
  }
  return [...fields];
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

/** A row with running or waiting saves, which share this object. */
interface KeptRow {
  /** What the saves read and wrote. Empty for good after the row left the table. */
  versions: ReadonlyArray<object>;
}

/** Replaces the versions. A row that left the table gets none, so its saves stay without a row. */
function setVersions(kept: KeptRow, versions: ReadonlyArray<object>) {
  if (kept.versions.length > 0) kept.versions = versions;
}

/**
 * Whether two values are instances of one class. `isSameValue` cannot compare them, and an app that
 * creates its rows again creates them again too, so they do not show that a row was replaced.
 */
function isSameClass(value: unknown, other: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  if (typeof other !== "object" || other === null) return false;
  // `isSameValue` compares these by their content, so its answer holds for them.
  if (Array.isArray(value) || value instanceof Date) return false;
  if (isPlainObject(value)) return false;
  return Object.getPrototypeOf(value) === Object.getPrototypeOf(other);
}

/**
 * Whether a row is the one of the saves. A new object is the same row if one version holds the same
 * value in every one of the fields, because an app can create its rows again.
 */
function isKept(
  { versions }: KeptRow,
  row: object,
  fields: ReadonlyArray<string>,
): boolean {
  if (versions.includes(row)) return true;
  // One version for all fields: a row that mixes the values of two versions is another row.
  return versions.some((version) =>
    fields.every((field) => {
      const value: unknown = Reflect.get(row, field);
      const kept: unknown = Reflect.get(version, field);
      return isSameValue(kept, value) || isSameClass(kept, value);
    }),
  );
}

/** The rows with a save, by id. */
interface KeptRows {
  /** Returns the kept row for a new save. `row` is the row at the start of the save. */
  join: (id: RowId, row: object | null) => KeptRow;
  /** Ends the kept row of an id after its last save. */
  forget: (id: RowId) => void;
}

/**
 * Creates the rows with a save. A kept row goes away together with its row, so a new row with the
 * same id gets its own one, and not the old edit.
 */
function createKeptRows(table: Table): KeptRows {
  // The selectors do not exist yet while the table creates its features, so each read comes later.
  const { events, store } = table;
  const keptById = new Map<RowId, KeptRow>();

  function lose(id: RowId) {
    const kept = keptById.get(id);
    if (kept != null) kept.versions = [];
    keptById.delete(id);
  }

  events.subscribe("rowsDelete", ({ ids }) => {
    for (const id of ids) lose(id);
  });
  events.subscribe("rowsSet", () => {
    // A row of a server also leaves with its page, and it can come back as the same row.
    if (store.getProps().dataSource != null) return;
    for (const id of keptById.keys()) {
      if (table.selectors.latestRow(id) == null) lose(id);
    }
  });

  return {
    join(id, row) {
      const current = keptById.get(id);
      if (current != null) return current;
      if (row == null) return { versions: [] };
      const kept = { versions: [row] };
      keptById.set(id, kept);
      return kept;
    },
    forget: (id) => keptById.delete(id),
  };
}

/** Whether the edit has lost its row, so it must not change the row that is there now. */
function isLost(
  table: Table,
  { id, dataSource, kept, fields }: RowEdit,
): boolean {
  const row = table.selectors.latestRow(id);
  if (row == null || !isCurrentSource(table, dataSource)) return true;
  return !isKept(kept, row, fields);
}

/** Returns the result of an edit that changed nothing, with the row that is there now. */
function getDropped(table: Table, { id, oldRow }: RowEdit): SavedRow {
  const row = table.selectors.latestRow(id) ?? oldRow;
  return { oldRow: row, newRow: row };
}

/** Saves through the data source, which also stores the row. */
async function saveOnServer(
  table: Table,
  { id, dataSource, kept, oldRow, newRow }: RowEdit,
): Promise<SavedRow> {
  const result = await table.api.dataSource.editRow({
    rowId: id,
    updatedRow: newRow,
    previousRow: oldRow,
  });
  const unchanged = { oldRow, newRow: oldRow };
  if (!isCurrentSource(table, dataSource)) return unchanged;
  if (result == null) throw new Error("The data source did not save the row.");
  const storedRow = table.selectors.latestRow(id);
  if (storedRow == null) return unchanged;
  setVersions(kept, [storedRow]);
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

/** Tells about each row, and then stores all of them with one update. */
function storeRows(table: Table, rows: ReadonlyArray<WaitingRow>) {
  const { api, events, selectors } = table;
  const announced: Array<WaitingRow> = [];
  for (const row of rows) {
    const { id, oldRow, newRow, result } = row;
    if (isLost(table, row)) {
      row.resolve(getDropped(table, row));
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
  const stored: Array<WaitingRow> = [];
  for (const row of announced) {
    // A handler of the events can take a row away or replace it.
    if (isLost(table, row)) row.resolve(getDropped(table, row));
    else stored.push(row);
  }
  api.updateRows(stored.map(({ result }) => result));
  for (const { id, kept } of stored) {
    const storedRow = selectors.latestRow(id);
    if (storedRow != null) setVersions(kept, [storedRow]);
  }
}

/**
 * Creates the store of the accepted rows. The rows of one turn are stored together, because each
 * update copies, sorts and filters all rows, which would block the page for a large paste.
 */
function createRowStore(table: Table) {
  let waiting: Array<WaitingRow> = [];

  function storeWaiting() {
    const rows = waiting;
    waiting = [];
    try {
      table.store.batch(() => storeRows(table, rows));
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
      const { kept, newRow, result } = row;
      // `processRowUpdate` can store the row itself before it returns it.
      if (!isRemoval(result)) setVersions(kept, [...kept.versions, newRow]);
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
 * other, so the second one starts from the result of the first one. If the app replaces the row
 * while the second one waits, the second one is dropped, because its values belong to the old row.
 */
export default function createRowSaver(table: Table): SaveRow {
  const running = new Map<RowId, Promise<unknown>>();
  const keptRows = createKeptRows(table);
  const store = createRowStore(table);

  async function save(
    id: RowId,
    values: Readonly<Record<string, unknown>>,
    before: Promise<unknown> | null,
  ) {
    // Read before the first wait, because the values belong to a row of this data source.
    const { dataSource } = table.store.getProps();
    const queuedRow = table.selectors.latestRow(id);
    const kept = keptRows.join(id, queuedRow);
    // The caller of the save before handles its error.
    if (before != null) await Promise.allSettled([before]);
    // Not `getRow`: with `throttleRowsMs`, the row of the save before can still wait.
    const oldRow = table.selectors.latestRow(id);
    // The row left the table while this save waited, so the save is dropped.
    if (oldRow == null && queuedRow != null) {
      return { oldRow: queuedRow, newRow: queuedRow };
    }
    if (oldRow == null) throw new Error(`There is no row with the id ${id}.`);
    const unchanged = { oldRow, newRow: oldRow };
    if (!isCurrentSource(table, dataSource)) return unchanged;
    // The edit can be one of a row that had replaced the row of the save before. Only added now,
    // because the save before must not change that row.
    if (queuedRow != null) setVersions(kept, [...kept.versions, queuedRow]);
    // Before `applyValues`, so no `valueSetter` runs on a row that replaced the edited one.
    if (!isKept(kept, oldRow, Object.keys(values))) return unchanged;
    if (!hasChange(table, oldRow, values)) return unchanged;
    const newRow = await reportFailure(table, () =>
      applyValues(table, oldRow, values),
    );
    const fields = getEditedFields(values, oldRow, newRow);
    const edit = { id, dataSource, kept, fields, oldRow, newRow };
    if (isLost(table, edit)) return getDropped(table, edit);
    setVersions(kept, [oldRow, newRow]);
    return dataSource?.updateRow == null
      ? saveInTable(table, store, edit)
      : saveOnServer(table, edit);
  }

  return async (id, values) => {
    const current = save(id, values, running.get(id) ?? null);
    running.set(id, current);
    try {
      return await current;
    } finally {
      // A save that still waits needs the versions of this one.
      if (running.get(id) === current) {
        running.delete(id);
        keptRows.forget(id);
      }
    }
  };
}
