import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type ReferenceNode } from "../nodes";
import {
  type FormulaArgument,
  type FormulaError,
  type FormulaRange,
  type FormulaScalar,
} from "../types";
import evaluateFormula from "./evaluate-formula";
import {
  addAreaReader,
  addReader,
  addRowReader,
  clearReads,
  type FormulaCell,
  type FormulaGraph,
  getGraphCell,
} from "./formula-graph";
import FormulaPause from "./formula-pause";
import { createFormulaError, isFormulaError, toScalar } from "./formula-values";
import {
  type FormulaArea,
  type FormulaCellPlace,
  resolveArea,
  resolveCell,
  usesPosition,
} from "./resolve-reference";
import { type FormulaDefinitions } from "./select-formula-definitions";
import { type FormulaRows } from "./select-formula-rows";
import { type FormulaView } from "./select-formula-view";
import toComputedValue from "./to-computed-value";

/** What the formulas of a table read, all from the same moment. */
export interface FormulaRun {
  table: Table;
  graph: FormulaGraph;
  definitions: FormulaDefinitions;
  rows: FormulaRows;
  /** Null until the first formula needs the shown order. */
  view: FormulaView | null;
  /** The values of the whole columns that a formula has read, until an input changes. */
  columnValues: Map<string, FormulaRange>;
  /** The cells that got another value since the last `formulaEvaluated` event. */
  changedCells: Set<FormulaCell>;
}

/** Returns the text of the formula in a cell. Null for a cell without a formula. */
export function readFormulaSource(
  { definitions, rows }: Pick<FormulaRun, "definitions" | "rows">,
  id: RowId,
  field: string,
): string | null {
  const computed = definitions.computed.get(field);
  if (computed == null && !definitions.cellFields.has(field)) return null;
  const row = rows.get(id);
  if (row == null) return null;
  if (computed != null) return computed.definition.formula;
  const value: unknown = Reflect.get(row, field);
  return typeof value === "string" && value.startsWith("=") ? value : null;
}

/**
 * Reads a cell for a formula. A cell that must run first goes to `missing`. The reader is null for
 * a range, which runs again if one of its columns changes in any row.
 */
function readCell(
  run: FormulaRun,
  reader: FormulaCell | null,
  { id, field }: FormulaCellPlace,
  missing: Array<FormulaCell>,
): FormulaScalar | FormulaError {
  if (!run.definitions.fields.has(field)) {
    return createFormulaError("#REF!", `There is no column ${field}.`, {
      name: "noColumn",
      field,
    });
  }
  if (reader != null) addRowReader(run.graph, id, reader);
  if (run.rows.get(id) == null) {
    return createFormulaError("#REF!", `There is no row ${id}.`, {
      name: "noRow",
      id,
    });
  }
  if (readFormulaSource(run, id, field) == null) {
    return toScalar(run.table.api.getCellValue(id, field));
  }
  const cell = getGraphCell(run.graph, id, field);
  if (reader != null) addReader(cell.readers, reader);
  if (cell.status === "done" && cell.result != null) return cell.result.value;
  missing.push(cell);
  return null;
}

/** Reads every cell of a range before it stops for the missing ones, so it runs only twice. */
function readArea(run: FormulaRun, area: FormulaArea): FormulaRange {
  const values: Array<FormulaScalar | FormulaError> = [];
  const missing: Array<FormulaCell> = [];
  for (const id of area.ids) {
    for (const field of area.fields) {
      values.push(readCell(run, null, { id, field }, missing));
    }
  }
  if (missing.length > 0) throw new FormulaPause(missing);
  return { kind: "range", values };
}

/** Reads a whole column once for all the formulas that need it, for example a share of a total. */
function readColumn(run: FormulaRun, area: FormulaArea): FormulaRange {
  const field = area.fields[0] ?? "";
  const known = run.columnValues.get(field);
  if (known != null) return known;
  const range = readArea(run, area);
  run.columnValues.set(field, range);
  return range;
}

/** Says if a range or a whole column holds a cell. It compares places, because an area can be long. */
function isInArea(
  { id, field }: FormulaCellPlace,
  { ids, fields }: FormulaArea,
  view: FormulaView | null,
) {
  if (view == null || !fields.includes(field)) return false;
  if (ids === view.sortedIds) return view.getSortedPosition(id) != null;
  const [firstId] = ids;
  const lastId = ids.at(-1);
  if (firstId == null || lastId == null || view.pinnedIds.has(id)) return false;
  const position = view.getRowPosition(id) ?? 0;
  const first = view.getRowPosition(firstId) ?? 0;
  return position >= first && position <= (view.getRowPosition(lastId) ?? 0);
}

/** Reads what a reference names. It throws a `FormulaPause` if something must run first. */
function readReference(
  run: FormulaRun,
  reader: FormulaCell,
  { reference, isFormatted }: ReferenceNode,
): FormulaArgument {
  if (usesPosition(reference)) addReader(run.graph.viewReaders, reader);
  if (usesPosition(reference) && run.view == null) throw new FormulaPause(null);
  if (reference.kind === "range" || reference.kind === "column") {
    const area = resolveArea(reference, run.view, reader);
    if (isFormulaError(area)) return area;
    for (const field of area.fields) addAreaReader(run.graph, field, reader);
    // Found here, a circle costs no read of the whole range for each of its cells.
    if (isInArea(reader, area, run.view)) throw new FormulaPause([reader]);
    const isColumn = reference.kind === "column";
    return isColumn ? readColumn(run, area) : readArea(run, area);
  }
  const place =
    reference.kind === "field"
      ? { id: reader.id, field: reference.field }
      : resolveCell(reference, run.view);
  if (isFormulaError(place)) return place;
  // The row of a plain cell is known here, but a `valueGetter` can read other rows too.
  const isPlain = run.definitions.plainFields.has(place.field);
  if (usesPosition(reference) && !isPlain) {
    addAreaReader(run.graph, place.field, reader);
  }
  const missing: Array<FormulaCell> = [];
  const value = readCell(run, reader, place, missing);
  if (missing.length > 0) throw new FormulaPause(missing);
  if (!isFormatted || isFormulaError(value)) return value;
  const params = run.table.api.getCellParams(place.id, place.field);
  return params?.formattedValue ?? "";
}

function computeCell(run: FormulaRun, cell: FormulaCell, source: string) {
  const { definitions } = run;
  const computed = definitions.computed.get(cell.field) ?? null;
  if (computed?.error != null) return computed.error;
  const parsed = definitions.parse(source);
  if (isFormulaError(parsed)) return parsed;
  const value = evaluateFormula(parsed.root, {
    functions: definitions.functions,
    currentCell: { id: cell.id, field: cell.field },
    readReference: (node) => readReference(run, cell, node),
  });
  if (computed == null) return value;
  return toComputedValue(value, computed.definition.type);
}

function isSameValue(
  a: FormulaScalar | FormulaError,
  b: FormulaScalar | FormulaError,
) {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (isFormulaError(a) && isFormulaError(b)) {
    return a.code === b.code && a.message === b.message;
  }
  return Object.is(a, b);
}

function finishCell(
  run: FormulaRun,
  cell: FormulaCell,
  value: FormulaScalar | FormulaError,
) {
  const source = readFormulaSource(run, cell.id, cell.field) ?? "";
  const last = cell.result;
  cell.status = "done";
  if (last != null && isSameValue(last.value, value)) {
    // The same object tells the shown cell that nothing changed.
    if (last.source !== source) cell.result = { source, value };
    return;
  }
  cell.result = { source, value };
  if (last != null) run.changedCells.add(cell);
}

/** Gives `#CYCLE!` to every cell of a circle, which ends at the last cell of the list. */
function finishCircle(
  run: FormulaRun,
  waiting: Array<FormulaCell>,
  running: ReadonlyArray<FormulaCell>,
) {
  let start = waiting.length - 1;
  for (const cell of running) {
    // -1 means that an outer run waits for the cell, through a `valueGetter`.
    start = Math.max(Math.min(start, waiting.lastIndexOf(cell)), 0);
  }
  for (const cell of waiting.splice(start)) {
    // The cells in between that did not start only stand next to the circle.
    if (cell.status !== "running") continue;
    finishCell(
      run,
      cell,
      createFormulaError("#CYCLE!", "The formula reads its own cell.", {
        name: "ownCell",
      }),
    );
  }
}

/**
 * Computes a cell and the cells it needs. The cells that wait stand in a list and not on the
 * stack, so a chain of references can have any length.
 */
export default function runFormulaCell(
  run: FormulaRun,
  target: FormulaCell,
): void {
  const waiting = [target];
  try {
    while (waiting.length > 0) {
      const cell = waiting[waiting.length - 1];
      if (cell == null) break;
      const source = readFormulaSource(run, cell.id, cell.field);
      if (cell.status === "done" || source == null) {
        waiting.pop();
        continue;
      }
      cell.status = "running";
      clearReads(cell);
      addRowReader(run.graph, cell.id, cell);
      const missing = tryCell(run, cell, source);
      if (missing == null) {
        waiting.pop();
        continue;
      }
      const running = missing.filter((item) => item.status === "running");
      if (running.length > 0) finishCircle(run, waiting, running);
      else for (const item of missing) waiting.push(item);
    }
  } finally {
    for (const cell of waiting) {
      if (cell.status === "running") cell.status = "dirty";
    }
  }
}

/** Runs a cell. Returns the cells it still needs, or null if the cell has its value now. */
function tryCell(run: FormulaRun, cell: FormulaCell, source: string) {
  try {
    finishCell(run, cell, computeCell(run, cell, source));
    return null;
  } catch (error) {
    if (!(error instanceof FormulaPause)) {
      // For example an error of a `valueGetter`. Thrown from here, it would end the render.
      const reason = error instanceof Error ? error.message : String(error);
      finishCell(run, cell, createFormulaError("#ERROR!", reason));
      return null;
    }
    if (error.cells == null) throw error;
    return error.cells;
  }
}
