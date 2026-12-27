import {
  type CellReference,
  type FormulaReference,
  type RangeEnd,
  type RangeReference,
} from "../nodes";
import {
  printAddress,
  printReference,
  replaceReferences,
} from "./formula-text";
import { isFormulaError } from "./formula-values";
import parseFormula from "./parse-formula";
import { type FormulaCellPlace } from "./resolve-reference";
import { type FormulaView } from "./select-formula-view";

const MISSING = "#REF!";

/** How far a copied formula moves in the shown order. */
interface Shift {
  view: FormulaView;
  rows: number;
  columns: number;
}

/**
 * Moves an item of a list. In front of the first one it stays where it is, and an item that does
 * not show also stays. Behind the last one it is null.
 */
function moveItem<Item>(
  item: Item,
  list: ReadonlyArray<Item>,
  position: number | null,
  distance: number,
): Item | null {
  if (position == null || position + distance < 1) return item;
  return list[position + distance - 1] ?? null;
}

function moveField(field: string, { view, columns }: Shift) {
  const position = view.getColumnPosition(field);
  return moveItem(field, view.fields, position, columns);
}

/** Moves a cell. The parts that name a position stay, like the `$` parts of an address. */
function moveCell({ column, row }: CellReference, shift: Shift) {
  const { view } = shift;
  if (column.by === "relative" || row.by === "relative") {
    return moveAddress({ kind: "cell", column, row }, shift);
  }
  const field = column.by === "field" ? moveField(column.field, shift) : null;
  const id =
    row.by === "id"
      ? moveItem(row.id, view.rowIds, view.getRowPosition(row.id), shift.rows)
      : null;
  if (column.by === "field" && field == null) return MISSING;
  if (row.by === "id" && id == null) return MISSING;
  return printReference({
    kind: "cell",
    column: field == null ? column : { by: "field", field },
    row: id == null ? row : { by: "id", id },
  });
}

/** Moves a stored `B2`, which has no field and no row id. */
function moveAddress({ column, row }: CellReference, shift: Shift) {
  if (column.by === "field" || row.by === "id") return MISSING;
  const move = (part: typeof column, distance: number) => {
    if (part.by === "position") return part.position;
    const moved = part.position + distance;
    return moved < 1 ? part.position : moved;
  };
  const columnPosition = move(column, shift.columns);
  const rowPosition = move(row, shift.rows);
  if (columnPosition > shift.view.fields.length) return MISSING;
  if (rowPosition > shift.view.rowIds.length) return MISSING;
  return printAddress({
    column: columnPosition,
    row: rowPosition,
    isColumnFixed: column.by === "position",
    isRowFixed: row.by === "position",
  });
}

/** Moves one edge. A fixed one stays, and an anchor moves with its cell without a new text. */
function moveEnd(end: RangeEnd, distance: number, count: number) {
  if (end.by === "fixed" || end.by === "anchor") return end;
  const value = end.value + distance;
  return value < 1 || value > count ? null : { by: end.by, value };
}

function moveRange(range: RangeReference, { view, rows, columns }: Shift) {
  const columnFrom = moveEnd(range.columnFrom, columns, view.fields.length);
  const columnTo = moveEnd(range.columnTo, columns, view.fields.length);
  const rowFrom = moveEnd(range.rowFrom, rows, view.rowIds.length);
  const rowTo = moveEnd(range.rowTo, rows, view.rowIds.length);
  if (columnFrom == null || columnTo == null) return MISSING;
  if (rowFrom == null || rowTo == null) return MISSING;
  return printReference({
    kind: "range",
    columnFrom,
    rowFrom,
    columnTo,
    rowTo,
  });
}

function moveReference(reference: FormulaReference, shift: Shift) {
  switch (reference.kind) {
    case "field": {
      const field = moveField(reference.field, shift);
      return field == null ? MISSING : printReference({ kind: "field", field });
    }
    case "cell":
      return moveCell(reference, shift);
    case "range":
      return moveRange(reference, shift);
    case "column":
      // A whole column names its field, and stays like a `$` part.
      return null;
  }
}

/**
 * Adjusts a formula that a fill or a paste copies to another cell. The distance counts in the
 * shown order of the rows and the columns.
 *
 * @example
 * // One column to the right of `price` stands `qty`.
 * shiftFormula("=price*2", { from, to, view, isA1: false }) // → "=qty*2"
 */
export default function shiftFormula(
  source: string,
  options: {
    from: FormulaCellPlace;
    to: FormulaCellPlace;
    view: FormulaView;
    isA1: boolean;
  },
): string {
  const { from, to, view, isA1 } = options;
  const parsed = parseFormula(source, isA1);
  if (isFormulaError(parsed)) return source;
  const measure = (last: number | null, next: number | null) =>
    last == null || next == null ? 0 : next - last;
  const shift: Shift = {
    view,
    rows: measure(view.getRowPosition(from.id), view.getRowPosition(to.id)),
    columns: measure(
      view.getColumnPosition(from.field),
      view.getColumnPosition(to.field),
    ),
  };
  return replaceReferences(source, parsed, (reference) =>
    moveReference(reference, shift),
  );
}
