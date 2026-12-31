import { type RowId } from "../../rows/types";
import { type FormulaResult } from "../types";

/** One cell with a formula, and the formulas that read it. */
export interface FormulaCell {
  readonly id: RowId;
  readonly field: string;
  /** `running` finds a circle: a cell that is needed while it waits for others. */
  status: "dirty" | "running" | "done";
  /** The last result. It stays while the cell is dirty, to see if a new one differs. */
  result: FormulaResult | null;
  readers: Set<FormulaCell>;
  /** The sets of readers that this cell stands in. */
  memberships: Set<Set<FormulaCell>>;
}

/** Knows which formulas must run again after a change. */
export interface FormulaGraph {
  cells: Map<RowId, Map<string, FormulaCell>>;
  /** The formulas that stand in a row or read a cell of it. */
  rowReaders: Map<RowId, Set<FormulaCell>>;
  /** The formulas that read a position or a range, so the shown order counts. */
  viewReaders: Set<FormulaCell>;
  /** Per column, the formulas that read a range or a position in it, so no row names them. */
  areaReaders: Map<string, Set<FormulaCell>>;
}

/** Returns the cell of the graph, and adds it if a formula asks for it for the first time. */
export function getGraphCell(
  { cells }: FormulaGraph,
  id: RowId,
  field: string,
): FormulaCell {
  let row = cells.get(id);
  if (row == null) {
    row = new Map();
    cells.set(id, row);
  }
  let cell = row.get(field);
  if (cell == null) {
    cell = {
      id,
      field,
      status: "dirty",
      result: null,
      readers: new Set(),
      memberships: new Set(),
    };
    row.set(field, cell);
  }
  return cell;
}

/** Remembers that a cell must run again when the owner of the set changes. */
export function addReader(readers: Set<FormulaCell>, cell: FormulaCell): void {
  readers.add(cell);
  cell.memberships.add(readers);
}

function addKeyedReader<Key>(
  readersByKey: Map<Key, Set<FormulaCell>>,
  key: Key,
  cell: FormulaCell,
) {
  let readers = readersByKey.get(key);
  if (readers == null) {
    readers = new Set();
    readersByKey.set(key, readers);
  }
  addReader(readers, cell);
}

/** Remembers that a cell reads something of a row. */
export function addRowReader(
  { rowReaders }: FormulaGraph,
  id: RowId,
  cell: FormulaCell,
): void {
  addKeyedReader(rowReaders, id, cell);
}

/** Remembers that a cell reads a column in other rows than the ones it names. */
export function addAreaReader(
  { areaReaders }: FormulaGraph,
  field: string,
  cell: FormulaCell,
): void {
  addKeyedReader(areaReaders, field, cell);
}

/** Forgets what a cell read, before it runs again. */
export function clearReads(cell: FormulaCell): void {
  for (const readers of cell.memberships) readers.delete(cell);
  cell.memberships.clear();
}

/** Takes a cell out of the graph after its formula is gone. */
export function removeGraphCell(
  { cells }: FormulaGraph,
  cell: FormulaCell,
): void {
  clearReads(cell);
  const row = cells.get(cell.id);
  row?.delete(cell.field);
  if (row?.size === 0) cells.delete(cell.id);
}

/**
 * Marks cells and everything that depends on them. It returns the ones that were up to date. A
 * loop does the work, because a chain of formulas can be longer than the stack.
 */
export function markDirty(
  start: Iterable<FormulaCell>,
): ReadonlyArray<FormulaCell> {
  const marked: Array<FormulaCell> = [];
  const open = [...start];
  for (let cell = open.pop(); cell != null; cell = open.pop()) {
    // The readers of a dirty cell are dirty already.
    if (cell.status !== "done") continue;
    cell.status = "dirty";
    marked.push(cell);
    for (const reader of cell.readers) open.push(reader);
  }
  return marked;
}
