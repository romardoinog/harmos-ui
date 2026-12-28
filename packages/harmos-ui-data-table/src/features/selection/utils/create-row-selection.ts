import createModel from "../../../core/create-model";
import createSelector, { markPartialRead } from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import selectPinnedRows from "../../rows/utils/select-pinned-rows";
import { type RowSelectionModel } from "../types";
import changeRowSelection from "./change-row-selection";
import isRowSelectable from "./is-row-selectable";
import {
  canHaveUnloadedRows,
  EMPTY_ROW_SELECTION,
  getKnownSelection,
  isSameRowSelection,
} from "./row-selection-model";
import { getAllRowsSelection } from "./select-all-rows";

/** Reads and changes the selected rows. */
export interface RowSelection {
  get: () => RowSelectionModel;
  /** Returns the new model. If the app controls the selection, `get` returns it only later. */
  set: (model: RowSelectionModel) => RowSelectionModel;
  isSelected: (id: RowId) => boolean;
  /** Returns the new model, as `set` does. */
  select: (
    ids: ReadonlyArray<RowId>,
    isSelected: boolean,
    resets: boolean,
  ) => RowSelectionModel;
  selectAll: (isSelected: boolean, isPageOnly: boolean) => void;
  /** Drops the rows that are gone, and the ones that `isRowSelectable` refuses now. */
  dropUnknown: () => void;
  /** Stores the guarded selection of `initialState`, without a call to the app. */
  storeInitial: () => void;
}

function isSingle({ store }: Table) {
  return store.getProps().disableMultipleRowSelection === true;
}

/**
 * Drops the loaded rows that nobody can select, and keeps one row with
 * `disableMultipleRowSelection`. An `exclude` model then selects nothing, because the table cannot
 * list the rows that are still on a server.
 */
function guardRowSelection(
  table: Table,
  model: RowSelectionModel,
): RowSelectionModel {
  const holdsOne = isSingle(table);
  if (model.type === "exclude") return holdsOne ? EMPTY_ROW_SELECTION : model;
  const ids = new Set<RowId>();
  for (const id of model.ids) {
    // The table cannot ask the app about a row that is not loaded, so its id stays.
    const isLoaded = table.api.getRowNode(id) != null;
    if (isLoaded && !isRowSelectable(table, id)) continue;
    ids.add(id);
    if (holdsOne) break;
  }
  return ids.size === model.ids.size ? model : { type: "include", ids };
}

/** Returns the model of the app: the prop, or else the state, which starts as `initialState`. */
function getGivenModel({ store }: Table): RowSelectionModel {
  const { rowSelectionModel } = store.getProps();
  return rowSelectionModel ?? store.getState().rowSelectionModel;
}

const selectGuardedModel = createSelector(
  // Each cell of a row reads the selection, so the guard runs only after one of these changes.
  (table: Table) => ({
    model: getGivenModel(table),
    holdsOne: isSingle(table),
    allows: table.store.getProps().isRowSelectable,
    tree: table.selectors.rowTree(),
    rows: table.api.getRowModels(),
    pinnedRows: selectPinnedRows(table),
  }),
  ({ model }, table) => guardRowSelection(table, model),
);

function createRowModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  let isGuarding = false;
  let isInitialStored = false;

  function readGuarded() {
    // `isRowSelectable` of the app can read the selection while the guard asks it. It gets the
    // model without the guard, or the two would call each other forever.
    if (isGuarding) {
      markPartialRead();
      return getGivenModel(table);
    }
    isGuarding = true;
    try {
      return selectGuardedModel(table);
    } finally {
      isGuarding = false;
    }
  }

  const model = createModel(table, {
    readProp: () =>
      getProps().rowSelectionModel === undefined ? undefined : readGuarded(),
    // The first render comes before `storeInitial`. Later, every write to the state is guarded.
    readState: () =>
      isInitialStored ? getState().rowSelectionModel : readGuarded(),
    writeState: (rowSelectionModel) => setState({ rowSelectionModel }),
    onChange: (next) => getProps().onRowSelectionModelChange?.(next),
    event: { name: "rowSelectionChange", toParams: (next) => next },
  });

  return {
    ...model,
    storeInitial() {
      if (isInitialStored) return;
      const { rowSelectionModel } = getState();
      setState({
        rowSelectionModel: guardRowSelection(table, rowSelectionModel),
      });
      isInitialStored = true;
    },
  };
}

/** Whether an `exclude` model selects no row, and the table knows every row. */
function excludesEveryRow(table: Table, { type, ids }: RowSelectionModel) {
  if (type === "include" || canHaveUnloadedRows(table)) return false;
  for (const id of table.selectors.rowTree().nodes.keys()) {
    if (!ids.has(id) && isRowSelectable(table, id)) return false;
  }
  return true;
}

/** Creates the selection of the rows. */
export default function createRowSelection(table: Table): RowSelection {
  const model = createRowModel(table);

  function set(next: RowSelectionModel) {
    const known = guardRowSelection(table, getKnownSelection(table, next));
    if (!isSameRowSelection(model.get(), known)) model.set(known);
    return known;
  }

  return {
    get: model.get,
    set,
    storeInitial: model.storeInitial,
    isSelected(id) {
      const { type, ids } = model.get();
      if (type === "include") return ids.has(id);
      return !ids.has(id) && isRowSelectable(table, id);
    },
    select(ids, isSelected, resets) {
      const usable = isSelected
        ? ids.filter((id) => isRowSelectable(table, id))
        : ids;
      if (ids.length > 0 && usable.length === 0) return model.get();
      const replaces = isSelected && isSingle(table);
      const base = resets || replaces ? EMPTY_ROW_SELECTION : model.get();
      const changed = replaces ? usable.slice(0, 1) : usable;
      const next = changeRowSelection(table, base, changed, isSelected);
      // An `exclude` model would select each row that comes later.
      const isCleared = !isSelected && excludesEveryRow(table, next);
      return set(isCleared ? EMPTY_ROW_SELECTION : next);
    },
    selectAll(isSelected, isPageOnly) {
      if (isSingle(table)) return;
      set(getAllRowsSelection(table, isSelected, isPageOnly));
    },
    dropUnknown() {
      // `set` of the model does nothing if the two steps return the model that they got.
      const known = getKnownSelection(table, model.get());
      model.set(guardRowSelection(table, known));
    },
  };
}
