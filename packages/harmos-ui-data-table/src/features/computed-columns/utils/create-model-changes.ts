import createModel from "../../../core/create-model";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { getFormulaRuntime } from "../../formulas/utils/load-formula-runtime";
import { type ComputedColumnsModel } from "../types";
import resetFilterItems from "./reset-filter-items";

/** The place of new columns among all columns, by field. */
type ColumnPlaces = ReadonlyMap<string, number>;

const NO_PLACES: ColumnPlaces = new Map();

/** The model of the computed columns, with what a change of it does to the table. */
export interface ModelChanges {
  get: () => ComputedColumnsModel;
  change: (
    next: ComputedColumnsModel,
    options: { undoable?: boolean; places?: ColumnPlaces },
  ) => void;
  /** Takes over a model that the app changed. */
  takeProps: (previous: DataTableProps) => void;
}

function isSameModel(a: ComputedColumnsModel, b: ComputedColumnsModel) {
  // An app can store the model as JSON, so the objects can be copies.
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

function readPlaces(table: Table, columns: ComputedColumnsModel): ColumnPlaces {
  const places = new Map<string, number>();
  for (const { field } of columns) {
    const index = table.api.getColumnIndex(field, false);
    if (index >= 0) places.set(field, index);
  }
  return places;
}

/** Brings the order and the filter in line with a model that now counts. */
function followModel(
  table: Table,
  { previous, next }: Record<"previous" | "next", ComputedColumnsModel>,
  places: ColumnPlaces,
) {
  const known = new Set(previous.map(({ field }) => field));
  const newPlaces = [...places].filter(([field]) => !known.has(field));
  // From left to right, so a later column does not push an earlier one away.
  newPlaces.sort(([, a], [, b]) => a - b);
  for (const [field, index] of newPlaces) {
    table.api.setColumnIndex(field, index);
  }
  resetFilterItems(table, previous, next);
}

/** Creates the changes of the model, and their steps in the undo history. */
export default function createModelChanges(table: Table): ModelChanges {
  const { getState, getProps, setState, batch } = table.store;
  // An app that controls the model adds the column later, so its place has to wait.
  let waitingPlaces = NO_PLACES;

  const model = createModel(table, {
    readProp: () => getProps().computedColumns,
    readState: () => getState().computedColumns,
    writeState: (computedColumns) => setState({ computedColumns }),
    onChange: (next) => getProps().onComputedColumnsChange?.(next),
    event: { name: "computedColumnsChange", toParams: (next) => next },
  });

  function apply(next: ComputedColumnsModel, places: ColumnPlaces) {
    const previous = model.get();
    const isControlled = getProps().computedColumns !== undefined;
    if (isControlled) waitingPlaces = places;
    batch(() => {
      model.set(next);
      if (isControlled) return;
      followModel(table, { previous, next }, places);
      // The first formula of a table has its place now. Its code is not here, so no subscriber
      // must see the column yet: it has no values, and a filter on it would hide every row.
      // The state and not `next`: the callback of the app can have emptied the model again.
      const { formulaEngine, computedColumns } = getState();
      const isFirst = formulaEngine === "idle" && computedColumns.length > 0;
      if (isFirst && getFormulaRuntime() == null) {
        setState({ formulaEngine: "loading" });
      }
    });
  }

  return {
    get: model.get,
    change(next, { undoable = false, places = NO_PLACES }) {
      const previous = model.get();
      const previousPlaces = undoable ? readPlaces(table, previous) : NO_PLACES;
      apply(next, places);
      if (!undoable) return;
      table.api.history.add({
        undo: () => apply(previous, previousPlaces),
        redo: () => apply(next, places),
        isValid: (direction) =>
          isSameModel(model.get(), direction === "undo" ? next : previous),
      });
    },
    takeProps({ computedColumns: lastProp }) {
      const next = getProps().computedColumns;
      if (next === undefined || next === lastProp) return;
      const previous = lastProp ?? getState().computedColumns;
      const places = waitingPlaces;
      waitingPlaces = NO_PLACES;
      followModel(table, { previous, next }, places);
    },
  };
}
