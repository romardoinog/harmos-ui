import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";

/** The rows that a formula can stand in or read. */
export interface FormulaRows {
  /** The rows of the app, without the pinned ones. */
  byId: ReadonlyMap<RowId, object>;
  topIds: ReadonlyArray<RowId>;
  bottomIds: ReadonlyArray<RowId>;
  /** Also finds a pinned row. Null for a group, a footer and an unknown id. */
  get: (id: RowId) => object | null;
}

const NO_ROWS: ReadonlyMap<RowId, object> = new Map();

/** A pivot table and a data source show other rows, which formulas do not support. */
export function hasFormulaRows(table: Table): boolean {
  const { dataSource } = table.store.getProps();
  return dataSource == null && !table.api.isPivotActive();
}

/**
 * Whether the table shows column letters and row numbers, so a formula can say `B2`. It reads the
 * props alone, so the titles and the rows need no code of the formulas for it.
 */
export function hasA1Positions(table: Table): boolean {
  const { formulaA1Notation, disableFormulas } = table.store.getProps();
  if (formulaA1Notation !== true || disableFormulas === true) return false;
  return hasFormulaRows(table);
}

/** Returns the rows of the app and the pinned rows. */
const selectFormulaRows = createSelector(
  (table: Table) => ({
    // A pivot can ask for a formula while it builds `sourceRows`, which must not start again.
    byId: hasFormulaRows(table) ? table.selectors.sourceRows() : NO_ROWS,
    pinnedRows: table.store.getProps().pinnedRows,
    pinnedRowsOverride: table.store.getState().pinnedRowsOverride,
  }),
  ({ byId, pinnedRows, pinnedRowsOverride }, table): FormulaRows => {
    const pinned = new Map<RowId, object>();
    const addRows = (rows: ReadonlyArray<object> = []) => {
      const ids: Array<RowId> = [];
      for (const row of rows) {
        const id = table.api.getRowId(row);
        ids.push(id);
        pinned.set(id, pinnedRowsOverride?.get(id) ?? row);
      }
      return ids;
    };
    return {
      byId,
      topIds: addRows(pinnedRows?.top),
      bottomIds: addRows(pinnedRows?.bottom),
      get: (id) => byId.get(id) ?? pinned.get(id) ?? null,
    };
  },
);

export default selectFormulaRows;
