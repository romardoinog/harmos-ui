import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import isSameValue, { isPlainObject } from "./is-same-value";

/** A row with running or waiting saves, which share this object. */
export interface KeptRow {
  /** What the saves read and wrote. Empty for good after the row left the table. */
  versions: ReadonlyArray<object>;
  /** The number of saves that still need it. */
  saveCount: number;
}

/** Replaces the versions. A row that left the table gets none, so its saves stay without a row. */
export function setVersions(
  kept: KeptRow,
  versions: ReadonlyArray<object>,
): void {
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
export function isKept(
  { versions }: Pick<KeptRow, "versions">,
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
  /** Ends one save. The last one ends the kept row. */
  leave: (id: RowId, kept: KeptRow) => void;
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
      if (current != null) {
        current.saveCount++;
        return current;
      }
      const kept = { versions: row == null ? [] : [row], saveCount: 1 };
      if (row != null) keptById.set(id, kept);
      return kept;
    },
    leave(id, kept) {
      kept.saveCount--;
      // After a delete, the id can belong to a new row.
      const isLast = kept.saveCount === 0 && keptById.get(id) === kept;
      if (isLast) keptById.delete(id);
    },
  };
}

/** The saves of a table. The edits and the moves share them, so one row has one queue. */
interface RowSaves {
  /** The last save of each row, which a new save of the row waits for. */
  running: Map<RowId, Promise<unknown>>;
  /** The rows of each move that has not ended. */
  holds: Set<RowHold>;
  keptRows: KeptRows;
}

const savesByTable = new WeakMap<Table, RowSaves>();

/** Returns the saves of a table, and creates them at the first call. */
export function getRowSaves(table: Table): RowSaves {
  const known = savesByTable.get(table);
  if (known != null) return known;
  const keptRows = createKeptRows(table);
  const saves = { running: new Map(), holds: new Set<RowHold>(), keptRows };
  savesByTable.set(table, saves);
  return saves;
}

/** Waits until no row of the table has a save. */
export async function waitForRowSaves(table: Table): Promise<void> {
  const { running } = getRowSaves(table);
  while (running.size > 0) await Promise.allSettled(running.values());
}

/** Rows whose later saves wait for the end of a move. */
export interface RowHold {
  /** The saves that came before. The move must wait for them. */
  before: ReadonlyArray<Promise<unknown>>;
  kept: ReadonlyMap<RowId, KeptRow>;
  release: () => void;
}

/** Whether a move of one of the rows has not ended. */
export function isMoving(table: Table, ids: ReadonlyArray<RowId>): boolean {
  for (const { kept } of getRowSaves(table).holds) {
    if (ids.some((id) => kept.has(id))) return true;
  }
  return false;
}

/** Lets each later save of the rows wait until `release`. */
export function holdRows(table: Table, ids: ReadonlyArray<RowId>): RowHold {
  const { running, holds, keptRows } = getRowSaves(table);
  let open = () => {};
  const held = new Promise<void>((resolve) => {
    open = resolve;
  });
  const before: Array<Promise<unknown>> = [];
  const kept = new Map<RowId, KeptRow>();
  for (const id of ids) {
    const last = running.get(id);
    if (last != null) before.push(last);
    running.set(id, held);
    kept.set(id, keptRows.join(id, table.selectors.latestRow(id)));
  }
  const hold: RowHold = {
    before,
    kept,
    release() {
      holds.delete(hold);
      for (const [id, keptRow] of kept) {
        if (running.get(id) === held) running.delete(id);
        keptRows.leave(id, keptRow);
      }
      open();
    },
  };
  holds.add(hold);
  return hold;
}
