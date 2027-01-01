import { type RowId } from "../../rows/types";
import {
  type CellReference,
  type FormulaReference,
  type RangeEnd,
  type RangeReference,
} from "../nodes";
import { type FormulaError } from "../types";
import { createFormulaError } from "./formula-values";
import { type FormulaView } from "./select-formula-view";

export interface FormulaCellPlace {
  id: RowId;
  field: string;
}

/** The cells of a range, as its rows and its columns. */
export interface FormulaArea {
  ids: ReadonlyArray<RowId>;
  fields: ReadonlyArray<string>;
}

/** Says if a reference counts in the shown order, so a sort can change what it reads. */
export function usesPosition(reference: FormulaReference): boolean {
  if (reference.kind === "field") return false;
  if (reference.kind !== "cell") return true;
  return reference.column.by !== "field" || reference.row.by !== "id";
}

/** Returns the cell of a reference. The view is null for one that uses no position. */
export function resolveCell(
  { column, row }: CellReference,
  view: FormulaView | null,
): FormulaCellPlace | FormulaError {
  const field =
    column.by === "field" ? column.field : view?.fields[column.position - 1];
  const id = row.by === "id" ? row.id : view?.rowIds[row.position - 1];
  if (field != null && id != null) return { id, field };
  return createFormulaError("#REF!", "There is no cell at this position.", {
    name: "noCell",
  });
}

/** Returns the first and the last position of one side. Null if an anchor leaves the table. */
function resolveSide(
  from: RangeEnd,
  to: RangeEnd,
  ownPosition: number | null,
  count: number,
): { first: number; last: number } | null {
  const positions: Array<number> = [];
  for (const { by, value } of [from, to]) {
    if (by !== "anchor") {
      positions.push(value);
      continue;
    }
    if (ownPosition == null) return null;
    const position = ownPosition + value;
    if (position < 1 || position > count) return null;
    positions.push(position);
  }
  // A window that is partly outside shrinks. One that is fully outside has no cells.
  return {
    first: Math.max(Math.min(...positions), 1),
    last: Math.min(Math.max(...positions), count),
  };
}

function resolveRange(
  range: RangeReference,
  view: FormulaView,
  owner: FormulaCellPlace,
): FormulaArea | FormulaError {
  const rows = resolveSide(
    range.rowFrom,
    range.rowTo,
    view.getRowPosition(owner.id),
    view.rowIds.length,
  );
  const columns = resolveSide(
    range.columnFrom,
    range.columnTo,
    view.getColumnPosition(owner.field),
    view.fields.length,
  );
  if (rows == null || columns == null) {
    return createFormulaError("#REF!", "The range leaves the table.", {
      name: "rangeOutside",
    });
  }
  const ids = view.rowIds.slice(rows.first - 1, Math.max(rows.last, 0));
  return {
    ids: ids.filter((id) => !view.pinnedIds.has(id)),
    fields: view.fields.slice(columns.first - 1, Math.max(columns.last, 0)),
  };
}

/** Returns the cells of a range or of a whole column, in the shown order. */
export function resolveArea(
  reference: Extract<FormulaReference, { kind: "range" | "column" }>,
  view: FormulaView | null,
  owner: FormulaCellPlace,
): FormulaArea | FormulaError {
  if (view != null && reference.kind === "range") {
    return resolveRange(reference, view, owner);
  }
  if (view != null && reference.kind === "column") {
    const { column } = reference;
    const field =
      column.by === "field" ? column.field : view.fields[column.position - 1];
    if (field != null) return { ids: view.sortedIds, fields: [field] };
  }
  return createFormulaError("#REF!", "There is no column at this position.", {
    name: "noColumnAt",
  });
}
