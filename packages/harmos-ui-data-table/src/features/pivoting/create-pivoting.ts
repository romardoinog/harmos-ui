import createModel from "../../core/create-model";
import createSelector from "../../core/create-selector";
import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { type ColumnState, type DataTableColumn } from "../../types/column";
import { type ColumnGroup } from "../columns/types";
import { type PivotingApi, type PivotingState } from "./types";
import getComputedColumns from "./utils/get-computed-columns";
import getPivotFields from "./utils/get-pivot-fields";
import selectPivot from "./utils/select-pivot";

const NO_COLUMN_GROUPS: ReadonlyArray<ColumnGroup> = [];

/** Returns the state of the pivot from the initial state. */
export function getPivotingInitialState(
  input: InitialStateInput,
): PivotingState {
  const initial = input.initialState.pivoting;
  return {
    pivotModel: initial?.model ?? { rows: [], columns: [], values: [] },
    pivotActive: initial?.active ?? false,
  };
}

const allowsFormulas = (column: DataTableColumn) =>
  column.allowFormulas === true;

/** Returns the columns as ones that hold no formula. A list without such a column stays the same. */
function withoutFormulas(
  columns: ReadonlyArray<DataTableColumn>,
): ReadonlyArray<DataTableColumn> {
  if (!columns.some(allowsFormulas)) return columns;
  return columns.map((column) =>
    allowsFormulas(column) ? { ...column, allowFormulas: false } : column,
  );
}

/** Returns the columns of the app, with the ones that a formula fills after them. */
export const selectAppColumns = createSelector(
  (table: Table) => {
    const { columns, computedColDef, disableComputedColumns, dataSource } =
      table.store.getProps();
    return {
      columns,
      computedColDef,
      model: table.api.getComputedColumns(),
      hasRows: dataSource == null,
      hasComputed: disableComputedColumns !== true && dataSource == null,
      formulaEngine: table.store.getState().formulaEngine,
    };
  },
  (input, table): ReadonlyArray<DataTableColumn> => {
    const { columns, model, hasRows, hasComputed, formulaEngine } = input;
    const isWaiting = formulaEngine === "loading" || formulaEngine === "failed";
    // While the code of the formulas is not here, a formula is a text and no computed column shows.
    // The columns change when it arrives, so everything that has read a cell computes again.
    // "idle" hides nothing: the change that brings the first formula also places its column.
    // A data source computes no formula. Its columns stay the same, or the editor of an open cell
    // would change when the code arrives and end the edit.
    if (isWaiting && hasRows) return withoutFormulas(columns);
    if (!hasComputed || model.length === 0) return columns;
    // A computed column must not replace a column of the app that has the same field.
    const fields = new Set(columns.map((column) => column.field));
    const added = model.filter(({ field }) => !fields.has(field));
    return [...columns, ...getComputedColumns(table, added)];
  },
);

const selectPivotableColumns = createSelector(
  (table: Table) => {
    const { columns, dataSource, getPivotDerivedColumns } =
      table.store.getProps();
    return { columns, dataSource, getPivotDerivedColumns };
  },
  (_input, table): ReadonlyArray<ColumnState> => {
    const columns: Array<ColumnState> = [];
    for (const field of getPivotFields(table.store.getProps()).values()) {
      if (field.isPivotable) columns.push(field.column);
    }
    return columns;
  },
);

/** Creates the pivot, which replaces the columns and the rows of the app while it is active. */
export default function createPivoting(
  table: Table,
): FeaturePart<PivotingApi, "sourceColumns" | "columnGroups" | "sourceRows"> {
  const { getState, getProps, setState } = table.store;
  const model = createModel(table, {
    readProp: () => getProps().pivotModel,
    readState: () => getState().pivotModel,
    writeState: (pivotModel) => setState({ pivotModel }),
    onChange: (next) => getProps().onPivotModelChange?.(next),
    event: { name: "pivotModelChange", toParams: (next) => next },
  });
  const active = createModel(table, {
    readProp: () => getProps().pivotActive,
    readState: () => getState().pivotActive,
    writeState: (pivotActive) => setState({ pivotActive }),
    onChange: (next) => getProps().onPivotActiveChange?.(next),
    event: { name: "pivotActiveChange", toParams: (next) => next },
  });
  const isPivotActive = () =>
    getProps().disablePivoting !== true && active.get();

  return {
    api: {
      getPivotModel: model.get,
      setPivotModel: model.set,
      isPivotActive,
      setPivotActive: active.set,
      getPivotFields: () => selectPivotableColumns(table),
    },
    selectors: {
      sourceColumns: () =>
        isPivotActive() ? selectPivot(table).columns : selectAppColumns(table),
      columnGroups: () =>
        isPivotActive()
          ? selectPivot(table).columnGroups
          : (getProps().columnGroupingModel ?? NO_COLUMN_GROUPS),
      sourceRows: () =>
        isPivotActive() ? selectPivot(table).rows : getState().rowsById,
    },
  };
}
