import { type Table } from "../../../core/table";
import {
  type CellReference,
  type FormulaReference,
} from "../../formulas/nodes";
import { printAddress } from "../../formulas/utils/formula-text";
import { isFormulaError } from "../../formulas/utils/formula-values";
import {
  type FormulaArea,
  type FormulaCellPlace,
  resolveArea,
  resolveCell,
} from "../../formulas/utils/resolve-reference";
import { selectFormulaView } from "../../formulas/utils/select-formula-view";
import { type RowId } from "../../rows/types";
import { type ExportData } from "./get-export-data";

/** What a formula shows for a cell that is not in the sheet. */
export const MISSING_REFERENCE = "#REF!";

type AreaReference = Extract<FormulaReference, { kind: "range" | "column" }>;

/** Where each exported row and column stands in the sheet, counted from 1. */
interface SheetPlaces {
  rows: ReadonlyMap<RowId, number>;
  columns: ReadonlyMap<string, number>;
  /** How many rows of the app stand in the sheet above each row and in it. */
  leafCounts: ReadonlyMap<number, number>;
}

function createPlaces(
  table: Table,
  { rowIds, columns }: ExportData,
  rowsAbove: number,
): SheetPlaces {
  const { nodes } = table.selectors.rowTree();
  const rows = new Map<RowId, number>();
  const leafCounts = new Map<number, number>();
  let leafCount = 0;
  for (const [index, id] of rowIds.entries()) {
    const place = rowsAbove + index + 1;
    rows.set(id, place);
    if (nodes.get(id)?.type === "leaf") leafCount++;
    leafCounts.set(place, leafCount);
  }
  const columnPlaces = new Map<string, number>();
  for (const [index, { field }] of columns.entries()) {
    columnPlaces.set(field, index + 1);
  }
  return { rows, columns: columnPlaces, leafCounts };
}

/** Returns the first and the last place. Null if an item is not in the sheet. */
function getEnds<Item>(
  items: ReadonlyArray<Item>,
  places: ReadonlyMap<Item, number>,
): { first: number; last: number } | null {
  let first = Number.POSITIVE_INFINITY;
  let last = 0;
  for (const item of items) {
    const place = places.get(item);
    if (place == null) return null;
    first = Math.min(first, place);
    last = Math.max(last, place);
  }
  return last === 0 ? null : { first, last };
}

/**
 * Returns the edges of a range in the sheet. Null if a cell is missing, or if the sheet has a cell
 * between them that the range does not read. A group in between is fine, as it holds no input.
 */
function getSheetArea({ ids, fields }: FormulaArea, places: SheetPlaces) {
  const rows = getEnds(ids, places.rows);
  const columns = getEnds(fields, places.columns);
  if (rows == null || columns == null) return null;
  if (columns.last - columns.first + 1 !== fields.length) return null;
  const { leafCounts } = places;
  const countAbove = leafCounts.get(rows.first - 1) ?? 0;
  const leafCount = (leafCounts.get(rows.last) ?? 0) - countAbove;
  return leafCount > ids.length ? null : { rows, columns };
}

/** Writes a range such as `B2:C$5`. The rows of a whole column never move with a copy. */
function printEdges(
  reference: AreaReference,
  {
    rows,
    columns,
  }: Record<"rows" | "columns", { first: number; last: number }>,
) {
  const isRange = reference.kind === "range";
  const from = printAddress({
    column: columns.first,
    row: rows.first,
    isColumnFixed: isRange && reference.columnFrom.by === "fixed",
    isRowFixed: !isRange || reference.rowFrom.by === "fixed",
  });
  const to = printAddress({
    column: columns.last,
    row: rows.last,
    isColumnFixed: isRange && reference.columnTo.by === "fixed",
    isRowFixed: !isRange || reference.rowTo.by === "fixed",
  });
  return `${from}:${to}`;
}

/** A reference as the sheet writes it. */
export interface SheetReference {
  /** `#REF!` if a cell is not in the sheet. Null for a range without cells, which has no address. */
  text: string | null;
  /** The columns that it reads. */
  fields: ReadonlyArray<string>;
}

const BROKEN: SheetReference = { text: MISSING_REFERENCE, fields: [] };

/** Turns the references of a formula into addresses of the sheet, for example `price` into `B2`. */
export default function createReferencePrinter(
  table: Table,
  data: ExportData,
  rowsAbove: number,
): (reference: FormulaReference, owner: FormulaCellPlace) => SheetReference {
  const view = selectFormulaView(table);
  const places = createPlaces(table, data, rowsAbove);
  // Every formula of a column often reads the same whole column.
  const columnReferences = new Map<string, SheetReference>();

  function printCell(
    { id, field }: FormulaCellPlace,
    fixed: { isColumnFixed: boolean; isRowFixed: boolean },
  ): SheetReference {
    const column = places.columns.get(field);
    const row = places.rows.get(id);
    if (column == null || row == null) return BROKEN;
    const text = printAddress({ column, row, ...fixed });
    return { text, fields: [field] };
  }

  function printSingle(reference: CellReference) {
    const place = resolveCell(reference, view);
    if (isFormulaError(place)) return BROKEN;
    return printCell(place, {
      isColumnFixed: reference.column.by === "position",
      isRowFixed: reference.row.by === "position",
    });
  }

  function printArea(
    reference: AreaReference,
    owner: FormulaCellPlace,
  ): SheetReference {
    const area = resolveArea(reference, view, owner);
    if (isFormulaError(area)) return BROKEN;
    const { ids, fields } = area;
    if (ids.length === 0 || fields.length === 0) return { text: null, fields };
    const edges = getSheetArea(area, places);
    if (edges == null) return BROKEN;
    return { text: printEdges(reference, edges), fields };
  }

  return (reference, owner) => {
    if (reference.kind === "field") {
      const place = { id: owner.id, field: reference.field };
      return printCell(place, { isColumnFixed: false, isRowFixed: false });
    }
    if (reference.kind === "cell") return printSingle(reference);
    if (reference.kind === "range") return printArea(reference, owner);
    const key = JSON.stringify(reference.column);
    const printed = columnReferences.get(key) ?? printArea(reference, owner);
    columnReferences.set(key, printed);
    return printed;
  };
}
