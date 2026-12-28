import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import {
  type RowId,
  type RowsApi,
  type RowsState,
  type RowUpdate,
} from "./types";
import createUpdateQueue from "./utils/create-update-queue";
import getRowsById from "./utils/get-rows-by-id";
import getUpdatedRows from "./utils/get-updated-rows";
import readRowId from "./utils/read-row-id";
import selectPinnedNodes from "./utils/select-pinned-nodes";
import selectPinnedRows from "./utils/select-pinned-rows";

/** Returns the rows of the `rows` prop by id. */
export function getRowsInitialState(input: InitialStateInput): RowsState {
  const { props } = input;
  return {
    rowsById: getRowsById(props, props.rows ?? []),
    pinnedRowsOverride: null,
    loadingOverride: null,
  };
}

function readUpdateId({ store }: Table, update: RowUpdate): RowId {
  const row = update._action === "replace" ? update.row : update;
  return readRowId(store.getProps(), row);
}

/** Throws for an update without an id. `getRowId` can also fail itself for a part of a row. */
function checkUpdates(table: Table, updates: ReadonlyArray<RowUpdate>) {
  for (const update of updates) {
    try {
      readUpdateId(table, update);
    } catch (cause) {
      throw new Error(
        "Each update of `updateRows` needs the id of its row: the field `id`, or every field that `getRowId` reads.",
        { cause },
      );
    }
  }
}

/** Keeps the updates of pinned rows apart, so that none of them becomes a normal row. */
function splitUpdates(table: Table, updates: ReadonlyArray<RowUpdate>) {
  const { rowsById } = table.store.getState();
  const pinnedRows = selectPinnedRows(table);
  const rowUpdates: Array<RowUpdate> = [];
  const pinnedUpdates: Array<RowUpdate> = [];
  for (const update of updates) {
    const id = readUpdateId(table, update);
    if (rowsById.has(id) || !pinnedRows.has(id)) rowUpdates.push(update);
    // Only the `pinnedRows` prop takes a pinned row away.
    else if (update._action !== "delete") pinnedUpdates.push(update);
  }
  return { rowUpdates, pinnedUpdates };
}

/**
 * Tells which rows the updates delete. A later update can add the same id again, and `rowsSet` then
 * does not show that the first row is gone.
 */
function publishDeletes(table: Table, updates: ReadonlyArray<RowUpdate>) {
  const deletes = updates.filter(({ _action }) => _action === "delete");
  if (deletes.length === 0) return;
  // It leaves out the pinned rows, which stay in the table.
  const { rowUpdates } = splitUpdates(table, deletes);
  const ids = rowUpdates.map((update) => readUpdateId(table, update));
  if (ids.length > 0) table.events.publish("rowsDelete", { ids });
}

function storeRows(
  { store, events }: Table,
  rowsById: ReadonlyMap<RowId, object>,
) {
  if (Object.is(rowsById, store.getState().rowsById)) return;
  store.batch(() => {
    store.setState({ rowsById });
    events.publish("rowsSet", { ids: [...rowsById.keys()] });
  });
}

function applyUpdates(table: Table, updates: ReadonlyArray<RowUpdate>) {
  const { getState, getProps, setState, batch } = table.store;
  const { rowUpdates, pinnedUpdates } = splitUpdates(table, updates);
  const pinnedRows = selectPinnedRows(table);
  const nextPinned = getUpdatedRows(getProps(), pinnedRows, pinnedUpdates);
  batch(() => {
    if (nextPinned !== pinnedRows) {
      setState({ pinnedRowsOverride: nextPinned });
    }
    const { rowsById } = getState();
    storeRows(table, getUpdatedRows(getProps(), rowsById, rowUpdates));
  });
}

/** Returns the row as it will be after its waiting updates, which must all have this id. */
function getLatestRow(
  table: Table,
  id: RowId,
  updates: ReadonlyArray<RowUpdate>,
): object | null {
  const row = table.api.getRow(id);
  if (updates.length === 0) return row;
  const { rowUpdates, pinnedUpdates } = splitUpdates(table, updates);
  const rowsById = new Map<RowId, object>();
  if (row != null) rowsById.set(id, row);
  // One id is either a normal or a pinned row, so one of the two lists is empty.
  const ownUpdates = [...rowUpdates, ...pinnedUpdates];
  const nextRows = getUpdatedRows(table.store.getProps(), rowsById, ownUpdates);
  return nextRows.get(id) ?? null;
}

/** Creates the store of the rows with the methods that read and change them. */
export default function createRows(
  table: Table,
): FeaturePart<RowsApi, "latestRow"> {
  const { getState, getProps, setState } = table.store;

  const queue = createUpdateQueue<RowId, RowUpdate>(
    (update) => readUpdateId(table, update),
    (updates) => applyUpdates(table, updates),
  );

  function setRows(rows: ReadonlyArray<object>) {
    // The waiting updates belong to the old rows.
    queue.clear();
    storeRows(table, getRowsById(getProps(), rows));
  }

  table.events.subscribe("rowsArrange", ({ rows }) =>
    storeRows(table, getRowsById(getProps(), rows)),
  );

  return {
    api: {
      getRow: (id) =>
        getState().rowsById.get(id) ?? selectPinnedRows(table).get(id) ?? null,
      getRowId: (row) => readRowId(getProps(), row),
      getRowModels: () => getState().rowsById,
      getAllRowIds: () => [...getState().rowsById.keys()],
      getRowsCount: () => getState().rowsById.size,
      getRowNode: (id) =>
        table.selectors.rowTree().nodes.get(id) ??
        selectPinnedNodes(table).get(id) ??
        null,
      setRows,
      updateRows(updates) {
        // Before the queue, so that the caller gets the error and the other updates stay.
        checkUpdates(table, updates);
        publishDeletes(table, updates);
        queue.add(updates, getProps().throttleRowsMs ?? 0);
      },
      setLoading: (loading) => setState({ loadingOverride: loading }),
    },
    selectors: {
      latestRow: (id) => getLatestRow(table, id, queue.getWaiting(id)),
    },
    onPropsChange(previous) {
      const { rows, pinnedRows, loading, dataSource } = getProps();
      if (!Object.is(previous.pinnedRows, pinnedRows)) {
        setState({ pinnedRowsOverride: null });
      }
      // A data source loads the rows in place of the prop, which can still be a new `[]` each time.
      const hasNewRows = dataSource == null && !Object.is(previous.rows, rows);
      if (hasNewRows) setRows(rows ?? []);
      // The newest word counts: a new prop replaces what `setLoading` asked for.
      if (previous.loading !== loading) setState({ loadingOverride: null });
    },
    start: () => queue.flush,
  };
}
