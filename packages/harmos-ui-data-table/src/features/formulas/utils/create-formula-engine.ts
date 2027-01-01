import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type FormulaResult } from "../types";
import {
  type FormulaCell,
  type FormulaGraph,
  getGraphCell,
  markDirty,
  removeGraphCell,
} from "./formula-graph";
import FormulaPause from "./formula-pause";
import { createFormulaError } from "./formula-values";
import { type FormulaCellPlace } from "./resolve-reference";
import runFormulaCell, {
  type FormulaRun,
  readFormulaSource,
} from "./run-formula-cell";
import selectFormulaDefinitions from "./select-formula-definitions";
import selectFormulaRows, { type FormulaRows } from "./select-formula-rows";
import {
  getUnsortedView,
  isSameView,
  selectFormulaView,
} from "./select-formula-view";

/** Computes the formulas of one table and keeps the results until an input changes. */
export interface FormulaEngine {
  /** Returns the same object until the source or the value of the cell changes. */
  getResult: (id: RowId, field: string) => FormulaResult | null;
  /** Runs the formulas that a change made old. Returns the cells that got another value. */
  refresh: () => ReadonlyArray<FormulaCellPlace>;
}

interface EngineState extends FormulaRun {
  /** The cells that had a result before a change, or that got a new formula. */
  waitingCells: Set<FormulaCell>;
  /** More than 0 while a formula runs, and its inputs must not change then. */
  runDepth: number;
  isReadingView: boolean;
}

function createState(table: Table): EngineState {
  const graph: FormulaGraph = {
    cells: new Map(),
    rowReaders: new Map(),
    viewReaders: new Set(),
    areaReaders: new Map(),
  };
  return {
    table,
    graph,
    definitions: selectFormulaDefinitions(table),
    rows: selectFormulaRows(table),
    view: null,
    columnValues: new Map(),
    changedCells: new Set(),
    waitingCells: new Set(),
    runDepth: 0,
    isReadingView: false,
  };
}

/** Marks cells as old, and drops the ones whose formula is gone. */
function expireCells(state: EngineState, cells: Iterable<FormulaCell>) {
  state.columnValues.clear();
  for (const cell of markDirty(cells)) {
    if (readFormulaSource(state, cell.id, cell.field) == null) {
      removeGraphCell(state.graph, cell);
      state.waitingCells.delete(cell);
    } else {
      state.waitingCells.add(cell);
    }
  }
}

function listCells({ cells }: FormulaGraph) {
  const list: Array<FormulaCell> = [];
  for (const row of cells.values()) list.push(...row.values());
  return list;
}

/** Adds the cells of known rows that got a new formula, which nobody has read yet. */
function addNewFormulas(state: EngineState, last: FormulaRows) {
  const { definitions, graph, rows } = state;
  if (definitions.cellFields.size === 0) return;
  for (const [id, row] of rows.byId) {
    const lastRow = last.byId.get(id);
    if (lastRow == null || lastRow === row) continue;
    for (const field of definitions.cellFields) {
      const source = readFormulaSource(state, id, field);
      if (source == null || Reflect.get(lastRow, field) === source) continue;
      state.waitingCells.add(getGraphCell(graph, id, field));
    }
  }
}

/**
 * Lists the formulas whose range or position got another value. A range can hold thousands of
 * cells, so a change of a column that no range reads must run none of them.
 */
function listAreaReaders(state: EngineState, last: FormulaRows) {
  const { definitions, graph, rows } = state;
  const readers = new Set<FormulaCell>();
  const addReaders = (cells: ReadonlySet<FormulaCell>) => {
    for (const cell of cells) readers.add(cell);
  };
  const unchanged = new Map<string, ReadonlySet<FormulaCell>>();
  for (const [field, cells] of graph.areaReaders) {
    if (cells.size === 0) graph.areaReaders.delete(field);
    else if (definitions.plainFields.has(field)) unchanged.set(field, cells);
    // A formula or a `valueGetter` can give another value for any change of the rows.
    else addReaders(cells);
  }
  const hasReaders = graph.viewReaders.size > 0;
  if (!hasReaders || rows.byId.size !== last.byId.size)
    return graph.viewReaders;
  for (const [id, row] of rows.byId) {
    const lastRow = last.byId.get(id);
    if (lastRow === row) continue;
    // With as many rows as before, one new row means that another one is gone.
    if (lastRow == null) return graph.viewReaders;
    for (const [field, cells] of unchanged) {
      const value: unknown = Reflect.get(row, field);
      if (Object.is(value, Reflect.get(lastRow, field))) continue;
      addReaders(cells);
      unchanged.delete(field);
    }
  }
  return readers;
}

function takeRows(state: EngineState, rows: FormulaRows) {
  const last = state.rows;
  state.rows = rows;
  const readers = new Set(listAreaReaders(state, last));
  for (const [id, rowReaders] of state.graph.rowReaders) {
    if (last.get(id) === rows.get(id)) continue;
    for (const reader of rowReaders) readers.add(reader);
    if (rowReaders.size === 0) state.graph.rowReaders.delete(id);
  }
  expireCells(state, readers);
  addNewFormulas(state, last);
}

/**
 * Takes the order that the table shows. The sort can itself read a formula that needs the order.
 * Such a formula then uses the last order, and runs once more with the new one.
 */
function readView(state: EngineState) {
  const { table, graph } = state;
  const last = state.view ?? getUnsortedView(table);
  state.view = last;
  state.isReadingView = true;
  try {
    state.view = selectFormulaView(table);
  } finally {
    state.isReadingView = false;
  }
  if (state.view === last || isSameView(state.view, last)) return;
  expireCells(state, graph.viewReaders);
}

/** Compares the inputs with the ones of the last run, and marks what depends on a new one. */
function takeInputs(state: EngineState) {
  if (state.runDepth > 0) return;
  const { table, graph } = state;
  const definitions = selectFormulaDefinitions(table);
  const rows = selectFormulaRows(table);
  if (rows !== state.rows) takeRows(state, rows);
  if (definitions !== state.definitions) {
    state.definitions = definitions;
    expireCells(state, listCells(graph));
  }
  if (state.isReadingView || state.view == null) return;
  // Without a reader the order gets old, so the next reader asks for it again.
  if (graph.viewReaders.size === 0) state.view = null;
  else readView(state);
}

/** Runs a cell. It starts again with the shown order if a formula turns out to need it. */
function runCell(state: EngineState, cell: FormulaCell) {
  for (;;) {
    state.runDepth++;
    try {
      runFormulaCell(state, cell);
      return;
    } catch (error) {
      const needsView = error instanceof FormulaPause && error.cells == null;
      // An outer run must stop too, because the order can change what it has read.
      if (!needsView || state.runDepth > 1) throw error;
    } finally {
      state.runDepth--;
    }
    readView(state);
  }
}

function getResult(
  state: EngineState,
  id: RowId,
  field: string,
): FormulaResult | null {
  takeInputs(state);
  const source = readFormulaSource(state, id, field);
  if (source == null) return null;
  const cell = getGraphCell(state.graph, id, field);
  if (cell.status === "running") {
    // A `valueGetter` asks for the cell that waits for it.
    const value = createFormulaError("#CYCLE!", "The formula reads itself.", {
      name: "readsItself",
    });
    return { source, value };
  }
  if (cell.status === "dirty") runCell(state, cell);
  return cell.result;
}

/** Creates the engine at the first formula, because the table is not complete before. */
export default function createFormulaEngine(table: Table): FormulaEngine {
  let lazyState: EngineState | null = null;
  const getState = () => {
    lazyState ??= createState(table);
    return lazyState;
  };
  return {
    getResult: (id, field) => getResult(getState(), id, field),
    refresh() {
      const state = getState();
      takeInputs(state);
      for (const cell of state.waitingCells) {
        const last = cell.result;
        getResult(state, cell.id, cell.field);
        if (cell.result !== last) state.changedCells.add(cell);
      }
      state.waitingCells.clear();
      const places: Array<FormulaCellPlace> = [];
      for (const { id, field } of state.changedCells)
        places.push({ id, field });
      state.changedCells.clear();
      return places;
    },
  };
}
