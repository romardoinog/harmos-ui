import createModel from "../../../core/create-model";
import { type Table } from "../../../core/table";
import { type CellCoordinates, type CellSelectionModel } from "../types";
import {
  EMPTY_CELL_SELECTION,
  getBlockBetween,
  getDataFields,
  isCellSelectable,
  isSameCellSelection,
  mergeCells,
  toCellSelection,
  toggleCell,
} from "./cell-blocks";

/** The cells between the first and the last one that a person chose. */
interface CellRange {
  start: CellCoordinates;
  end: CellCoordinates;
  /** The cells that stay selected next to the range. */
  base: CellSelectionModel;
}

/** Reads and changes the selected cells. */
export interface CellSelection {
  get: () => CellSelectionModel;
  set: (model: CellSelectionModel) => void;
  selectBetween: (
    start: CellCoordinates,
    end: CellCoordinates,
    keepsOthers: boolean,
  ) => void;
  /** Selects only this cell. */
  selectOnly: (cell: CellCoordinates) => void;
  /** Changes one cell and keeps the others. */
  toggle: (cell: CellCoordinates) => void;
  /** Selects up to a cell. A range that ends at `from` goes on, else a new one starts there. */
  extend: (from: CellCoordinates, to: CellCoordinates) => void;
  /** Selects from the last chosen cell to the pointer. */
  dragTo: (
    start: CellCoordinates,
    end: CellCoordinates,
    base: CellSelectionModel,
  ) => void;
  /** Selects the cells with data on the page. */
  selectPage: () => void;
  /** Lets the next range start where the last one ended. */
  restartRange: () => void;
}

function isSameCell(a: CellCoordinates, b: CellCoordinates) {
  return a.id === b.id && a.field === b.field;
}

function createCellModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  return createModel(table, {
    readProp: () => getProps().cellSelectionModel,
    readState: () => getState().cellSelectionModel,
    writeState: (cellSelectionModel) => setState({ cellSelectionModel }),
    onChange: (model) => getProps().onCellSelectionModelChange?.(model),
    event: { name: "cellSelectionChange", toParams: (model) => model },
  });
}

/** Creates the selection of the cells. */
export default function createCellSelection(table: Table): CellSelection {
  const model = createCellModel(table);
  let range: CellRange | null = null;

  function set(next: CellSelectionModel) {
    if (!isSameCellSelection(model.get(), next)) model.set(next);
  }

  function dragTo(
    start: CellCoordinates,
    end: CellCoordinates,
    base: CellSelectionModel,
  ) {
    const block = getBlockBetween(table, start, end);
    if (block == null) return;
    set(mergeCells(base, block));
    range = { start, end, base };
  }

  return {
    get: model.get,
    set,
    selectBetween(start, end, keepsOthers) {
      const block = getBlockBetween(table, start, end);
      if (block == null) return;
      set(keepsOthers ? mergeCells(model.get(), block) : block);
      range = null;
    },
    selectOnly(cell) {
      if (!isCellSelectable(table, cell)) return;
      set(new Map([[cell.id, new Set([cell.field])]]));
      range = { start: cell, end: cell, base: EMPTY_CELL_SELECTION };
    },
    toggle(cell) {
      if (!isCellSelectable(table, cell)) return;
      const next = toggleCell(model.get(), cell);
      set(next);
      range = { start: cell, end: cell, base: next };
    },
    extend(from, to) {
      const last = range;
      const isGoingOn = last != null && isSameCell(last.end, from);
      if (isGoingOn) dragTo(last.start, to, last.base);
      else dragTo(from, to, EMPTY_CELL_SELECTION);
    },
    dragTo,
    selectPage() {
      const rowIds = table.selectors.pageRowIds();
      set(toCellSelection(table, { rowIds, fields: getDataFields(table) }));
    },
    restartRange() {
      if (range == null) return;
      const { end } = range;
      range = { start: end, end, base: EMPTY_CELL_SELECTION };
    },
  };
}
