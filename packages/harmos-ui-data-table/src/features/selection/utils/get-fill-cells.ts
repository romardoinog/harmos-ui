import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type CellCoordinates } from "../types";
import {
  type CellBlock,
  countCells,
  getDataFields,
  getSelectedBlock,
  isCellSelectable,
} from "./cell-blocks";
import { getSingleCell } from "./get-copy-text";
import { type FillCell } from "./run-fill";

/** One row or column that takes the values of another one. */
interface FillLine<Line> {
  from: Line;
  to: Line;
}

/**
 * Pairs the lines after or before a block with the ones of the block, up to the given line. The
 * block repeats, so rows A and B fill the next three rows with A, B and A.
 */
function pairLines<Line>(
  lines: ReadonlyArray<Line>,
  block: ReadonlyArray<Line>,
  toIndex: number,
): ReadonlyArray<FillLine<Line>> {
  const firstLine = block[0];
  const lastLine = block.at(-1);
  if (firstLine === undefined || lastLine === undefined) return [];
  const first = lines.indexOf(firstLine);
  const last = lines.indexOf(lastLine);
  if (first === -1 || last === -1 || toIndex === -1) return [];
  const isBefore = toIndex < first;
  const sources = isBefore ? block.toReversed() : block;
  const targets = isBefore
    ? lines.slice(toIndex, first).toReversed()
    : lines.slice(last + 1, toIndex + 1);
  const pairs: Array<FillLine<Line>> = [];
  targets.forEach((to, index) => {
    const from = sources[index % sources.length];
    if (from !== undefined) pairs.push({ from, to });
  });
  return pairs;
}

function toRowFill(
  pairs: ReadonlyArray<FillLine<RowId>>,
  fields: ReadonlyArray<string>,
): ReadonlyArray<FillCell> {
  return pairs.flatMap(({ from, to }) =>
    fields.map((field) => ({
      from: { id: from, field },
      to: { id: to, field },
    })),
  );
}

function toColumnFill(
  pairs: ReadonlyArray<FillLine<string>>,
  rowIds: ReadonlyArray<RowId>,
): ReadonlyArray<FillCell> {
  return pairs.flatMap(({ from, to }) =>
    rowIds.map((id) => ({ from: { id, field: from }, to: { id, field: to } })),
  );
}

/**
 * Lists the cells that a drag of the handle fills: rows or columns, whichever are further away
 * from the selection. It lists nothing while the pointer is inside of the selection.
 */
export function getDraggedFill(
  table: Table,
  { id, field }: CellCoordinates,
): ReadonlyArray<FillCell> {
  const block = getSelectedBlock(table, table.api.getCellSelectionModel());
  const selectedIds = new Set(block.rowIds);
  const rowIds = table.selectors.pageRowIds();
  // A pinned row takes no value, so the fill leaves it out.
  const sourceIds = rowIds.filter((rowId) => selectedIds.has(rowId));
  const fields = getDataFields(table);
  const rows = pairLines(rowIds, sourceIds, rowIds.indexOf(id));
  const columns = pairLines(fields, block.fields, fields.indexOf(field));
  return rows.length >= columns.length
    ? toRowFill(rows, block.fields)
    : toColumnFill(columns, sourceIds);
}

/** Returns the selected cells as a block if there are several, or else the one cell. */
function getSourceBlock(table: Table): CellBlock {
  const model = table.api.getCellSelectionModel();
  if (countCells(model) > 1) return getSelectedBlock(table, model);
  const cell = getSingleCell(table);
  if (cell == null || !isCellSelectable(table, cell)) {
    return { rowIds: [], fields: [] };
  }
  return { rowIds: [cell.id], fields: [cell.field] };
}

/**
 * Lists the cells that Ctrl and D fills: the first selected cell of a column goes down to the
 * others. A single row goes to the row below.
 */
export function getFillDown(table: Table): ReadonlyArray<FillCell> {
  const { rowIds, fields } = getSourceBlock(table);
  const [firstId, ...otherIds] = rowIds;
  if (firstId === undefined) return [];
  if (otherIds.length === 0) {
    const pageIds = table.selectors.pageRowIds();
    const nextIndex = pageIds.indexOf(firstId) + 1;
    return toRowFill(pairLines(pageIds, rowIds, nextIndex), fields);
  }
  return fields.flatMap((field) => {
    const ids = rowIds.filter((id) => table.api.isCellSelected(id, field));
    const [first, ...others] = ids;
    if (first === undefined) return [];
    return others.map((id) => ({
      from: { id: first, field },
      to: { id, field },
    }));
  });
}

/**
 * Lists the cells that Ctrl and R fills: the first selected cell of a row goes to the others. A
 * single column goes to the next column.
 */
export function getFillRight(table: Table): ReadonlyArray<FillCell> {
  const { rowIds, fields } = getSourceBlock(table);
  const [firstField, ...otherFields] = fields;
  if (firstField === undefined) return [];
  if (otherFields.length === 0) {
    const allFields = getDataFields(table);
    const nextIndex = allFields.indexOf(firstField) + 1;
    return toColumnFill(pairLines(allFields, fields, nextIndex), rowIds);
  }
  return rowIds.flatMap((id) => {
    const [first, ...others] = fields.filter((field) =>
      table.api.isCellSelected(id, field),
    );
    if (first === undefined) return [];
    return others.map((field) => ({
      from: { id, field: first },
      to: { id, field },
    }));
  });
}
