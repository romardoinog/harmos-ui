import { type ColumnLookup, type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";
import { type SpanLookup } from "../types";

/** What the spans of a page depend on, next to the columns of the table. */
export interface SpanInput {
  /** The rows of the page, in order. */
  rowIds: ReadonlyArray<RowId>;
  rowSpanning: boolean;
  /** Each of these rows has a panel under it, which a cell cannot cover. */
  expandedRowIds: ReadonlySet<RowId>;
}

/** The cells of one row that cover others, and the ones that are covered. */
interface RowSpans {
  sizes: ReadonlyMap<string, number>;
  /** The field of the covering cell, by covered field. */
  origins: ReadonlyMap<string, string>;
}

/** The cells of one column that cover others, and the ones that are covered. */
interface ColumnRuns {
  sizes: ReadonlyMap<RowId, number>;
  /** The id of the covering row, by covered row. */
  origins: ReadonlyMap<RowId, RowId>;
}

const NO_RUNS: ColumnRuns = { sizes: new Map(), origins: new Map() };
const NO_ROW_SPANS: RowSpans = { sizes: new Map(), origins: new Map() };

function isSameValue(a: unknown, b: unknown) {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  return Object.is(a, b);
}

function readColSpan(
  table: Table,
  id: RowId,
  row: object,
  column: ColumnState,
) {
  const { colSpan = 1, field } = column;
  if (typeof colSpan === "number") return colSpan;
  const value = table.api.getCellValue(id, field);
  return colSpan(value, row, column, table.api) ?? 1;
}

/** Returns the row if it is one of the app. The rows that the table makes join nothing. */
function getAppRow(table: Table, id: RowId) {
  return table.selectors.sourceRows().get(id) ?? table.api.getRow(id);
}

function getRowSpans(
  table: Table,
  id: RowId,
  { byField, visibleFields }: ColumnLookup,
): RowSpans {
  const row = getAppRow(table, id);
  if (row == null) return NO_ROW_SPANS;
  const sizes = new Map<string, number>();
  const origins = new Map<string, string>();
  for (let index = 0; index < visibleFields.length; index++) {
    const origin = visibleFields[index] ?? "";
    const column = byField.get(origin);
    if (column == null || column.colSpan == null) continue;
    const wanted = readColSpan(table, id, row, column);
    let size = 1;
    while (size < wanted) {
      const covered = byField.get(visibleFields[index + size] ?? "");
      // A cell ends at the edge of its section, because only one of the two scrolls.
      if (covered == null || covered.pinnedSide !== column.pinnedSide) break;
      origins.set(covered.field, origin);
      size++;
    }
    if (size > 1) sizes.set(origin, size);
    // A covered cell does not show, so its own span does not count.
    index += size - 1;
  }
  return { sizes, origins };
}

/** Returns the value that decides if a cell joins the one above. Null joins nothing. */
function readJoinValue(table: Table, id: RowId, column: ColumnState): unknown {
  const row = getAppRow(table, id);
  if (row == null) return null;
  const value = table.api.getCellValue(id, column.field);
  if (column.rowSpanValueGetter == null) return value;
  return column.rowSpanValueGetter(value, row, column, table.api) ?? null;
}

/** Joins the cells of a column that follow each other with the same value and the same width. */
function getColumnRuns(
  table: Table,
  { rowIds, expandedRowIds }: SpanInput,
  column: ColumnState,
  getRow: (id: RowId) => RowSpans,
): ColumnRuns {
  const { field } = column;
  const sizes = new Map<RowId, number>();
  const origins = new Map<RowId, RowId>();
  let origin: { id: RowId; value: unknown; width: number } | null = null;
  for (const id of rowIds) {
    const row = getRow(id);
    const value = row.origins.has(field)
      ? null
      : readJoinValue(table, id, column);
    const width = row.sizes.get(field) ?? 1;
    if (
      origin != null &&
      value != null &&
      width === origin.width &&
      isSameValue(value, origin.value)
    ) {
      origins.set(id, origin.id);
      sizes.set(origin.id, (sizes.get(origin.id) ?? 1) + 1);
    } else {
      origin = { id, value, width };
    }
    if (expandedRowIds.has(id)) origin = null;
  }
  return { sizes, origins };
}

/**
 * Creates the spans of a page. It reads a row or a column of cells only when something asks for it,
 * so a page with many rows stays fast. It stays in use after a new column width, so it reads the
 * columns from the table each time and never keeps an old width.
 */
export default function getSpanLookup(
  table: Table,
  input: SpanInput,
): SpanLookup {
  const rowCache = new Map<RowId, RowSpans>();
  const columnCache = new Map<string, ColumnRuns>();

  function getRow(id: RowId) {
    const known = rowCache.get(id);
    if (known != null) return known;
    const spans = getRowSpans(table, id, table.selectors.columns());
    rowCache.set(id, spans);
    return spans;
  }

  function getRuns(field: string) {
    const known = columnCache.get(field);
    if (known != null) return known;
    const column = table.selectors.columns().byField.get(field);
    const canJoin =
      input.rowSpanning && column != null && !column.isAutoGenerated;
    const runs = canJoin
      ? getColumnRuns(table, input, column, getRow)
      : NO_RUNS;
    columnCache.set(field, runs);
    return runs;
  }

  return {
    getSpan(id, field) {
      const size = {
        columns: getRow(id).sizes.get(field) ?? 1,
        rows: getRuns(field).sizes.get(id) ?? 1,
      };
      return size.columns === 1 && size.rows === 1 ? null : size;
    },
    getOrigin(id, field) {
      const originField = getRow(id).origins.get(field) ?? field;
      const originId = getRuns(originField).origins.get(id) ?? id;
      if (originField === field && originId === id) return null;
      return { id: originId, field: originField };
    },
  };
}
