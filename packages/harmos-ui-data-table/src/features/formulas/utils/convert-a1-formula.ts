import {
  type CellReference,
  type FormulaReference,
  type PositionAddress,
  type RangeEnd,
  type RangeReference,
} from "../nodes";
import { toColumnLetters } from "./column-letters";
import {
  printAddress,
  printReference,
  replaceReferences,
} from "./formula-text";
import { isFormulaError } from "./formula-values";
import parseFormula from "./parse-formula";
import { type FormulaCellPlace } from "./resolve-reference";
import { type FormulaView } from "./select-formula-view";

/** Where a formula stands, and the order that its `B2` counts in. */
export interface FormulaPlace {
  view: FormulaView;
  cell: FormulaCellPlace;
}

/**
 * Turns the relative parts of `B2` into the field and the row id. A `$` part stays a position. Null
 * if a relative part names no cell. The typed text then stays, because a position would get a `$`.
 */
function nameCell(
  { column, row }: CellReference,
  view: FormulaView,
): CellReference | null {
  const field =
    column.by === "relative" ? view.fields[column.position - 1] : null;
  const id = row.by === "relative" ? view.rowIds[row.position - 1] : null;
  if (field === undefined || id === undefined) return null;
  return {
    kind: "cell",
    column: field == null ? column : { by: "field", field },
    row: id == null ? row : { by: "id", id },
  };
}

/** Turns a relative edge into a distance from the cell. A cell without a place keeps it. */
function anchorEnd(end: RangeEnd, ownPosition: number | null): RangeEnd {
  if (end.by !== "relative" || ownPosition == null) return end;
  return { by: "anchor", value: end.value - ownPosition };
}

function anchorRange(
  range: RangeReference,
  { view, cell }: FormulaPlace,
): RangeReference {
  // A formula in a pinned row keeps the positions, because no range reaches a pinned row.
  const isPinned = view.pinnedIds.has(cell.id);
  const row = isPinned ? null : view.getRowPosition(cell.id);
  const column = isPinned ? null : view.getColumnPosition(cell.field);
  return {
    kind: "range",
    columnFrom: anchorEnd(range.columnFrom, column),
    rowFrom: anchorEnd(range.rowFrom, row),
    columnTo: anchorEnd(range.columnTo, column),
    rowTo: anchorEnd(range.rowTo, row),
  };
}

/** Returns the reference that the row stores. Null if the typed one can stay. */
function toStoredReference(
  reference: FormulaReference,
  place: FormulaPlace,
): FormulaReference | null {
  if (reference.kind === "cell") return nameCell(reference, place.view);
  if (reference.kind === "range") return anchorRange(reference, place);
  if (reference.kind !== "column" || reference.column.by === "field") {
    return null;
  }
  const field = place.view.fields[reference.column.position - 1];
  if (field == null) return null;
  return { kind: "column", column: { by: "field", field } };
}

/**
 * Turns what a person typed with the A1 notation into the text that the row stores.
 *
 * @example
 * toStoredFormula("=B2*2", place) // → '=REF(COLUMN("price"),ROW(7))*2'
 */
export function toStoredFormula(source: string, place: FormulaPlace): string {
  const parsed = parseFormula(source, true);
  // An invalid formula is stored as it is, so a person can correct it later.
  if (isFormulaError(parsed)) return source;
  return replaceReferences(source, parsed, (reference) => {
    const stored = toStoredReference(reference, place);
    return stored == null ? null : printReference(stored);
  });
}

/** Finds the position of a named part. Null if it does not show, so A1 has no name for it. */
function findPosition(
  address: PositionAddress | { by: "field" | "id" },
  named: number | null,
) {
  return "position" in address ? address.position : named;
}

function toA1Cell({ column, row }: CellReference, view: FormulaView) {
  const columnPosition = findPosition(
    column,
    column.by === "field" ? view.getColumnPosition(column.field) : null,
  );
  const rowPosition = findPosition(
    row,
    row.by === "id" ? view.getRowPosition(row.id) : null,
  );
  if (columnPosition == null || rowPosition == null) return null;
  return printAddress({
    column: columnPosition,
    row: rowPosition,
    isColumnFixed: column.by === "position",
    isRowFixed: row.by === "position",
  });
}

/** Returns one corner of a range. Null for a plain position, which A1 cannot write. */
function toA1Corner(
  column: RangeEnd,
  row: RangeEnd,
  own: { column: number | null; row: number | null },
) {
  const find = ({ by, value }: RangeEnd, position: number | null) => {
    if (by === "position") return null;
    if (by !== "anchor") return value;
    return position == null || position + value < 1 ? null : position + value;
  };
  const columnPosition = find(column, own.column);
  const rowPosition = find(row, own.row);
  if (columnPosition == null || rowPosition == null) return null;
  return printAddress({
    column: columnPosition,
    row: rowPosition,
    isColumnFixed: column.by === "fixed",
    isRowFixed: row.by === "fixed",
  });
}

function toA1Reference(
  reference: FormulaReference,
  { view, cell }: FormulaPlace,
): string | null {
  switch (reference.kind) {
    case "field":
      return null;
    case "cell":
      return toA1Cell(reference, view);
    case "column": {
      const { column } = reference;
      if (column.by !== "field") return null;
      const position = view.getColumnPosition(column.field);
      if (position == null) return null;
      const letters = toColumnLetters(position);
      return `${letters}:${letters}`;
    }
    case "range": {
      const own = {
        column: view.getColumnPosition(cell.field),
        row: view.getRowPosition(cell.id),
      };
      const from = toA1Corner(reference.columnFrom, reference.rowFrom, own);
      const to = toA1Corner(reference.columnTo, reference.rowTo, own);
      return from == null || to == null ? null : `${from}:${to}`;
    }
  }
}

/** Turns a stored formula into the A1 text for the editor. What A1 cannot say stays as it is. */
export function toA1Formula(source: string, place: FormulaPlace): string {
  const parsed = parseFormula(source, true);
  if (isFormulaError(parsed)) return source;
  return replaceReferences(source, parsed, (reference) =>
    toA1Reference(reference, place),
  );
}
