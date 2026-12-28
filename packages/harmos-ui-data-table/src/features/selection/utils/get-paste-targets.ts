import { type Table } from "../../../core/table";
import {
  type CellCoordinates,
  type CellSelectionModel,
  type SelectionEvents,
} from "../types";
import {
  type CellBlock,
  countCells,
  getDataFields,
  getPageSelection,
  getSelectedBlock,
} from "./cell-blocks";
import { getSingleCell } from "./get-copy-text";

/** The texts of a paste, row by row. */
export type PasteData = SelectionEvents["clipboardPasteStart"]["data"];

/** One cell with the text that it gets. */
export interface PasteTarget extends CellCoordinates {
  text: string;
}

/** Where a paste goes. */
export interface PasteTargets {
  cells: ReadonlyArray<PasteTarget>;
  /** The first cell of the block, from which the references of a formula count. */
  origin: CellCoordinates | null;
  /** The rows of the text that stand below the last row of the table. */
  extraData: PasteData;
  /** The columns of the extra rows. */
  fields: ReadonlyArray<string>;
}

/** Repeats the data only if it fits a whole number of times. */
function getDataIndex(index: number, dataSize: number, targetSize: number) {
  return targetSize % dataSize === 0 ? index % dataSize : index;
}

/** Lays the data over a block. With a model, the cells outside of the selection stay. */
function coverBlock(
  data: PasteData,
  { rowIds, fields }: CellBlock,
  options: { repeatsColumns: boolean; model: CellSelectionModel | null },
): ReadonlyArray<PasteTarget> {
  const { repeatsColumns, model } = options;
  let width = 0;
  for (const row of data) width = Math.max(width, row.length);
  if (data.length === 0 || width === 0) return [];
  const targets: Array<PasteTarget> = [];
  rowIds.forEach((id, rowIndex) => {
    const row = data[getDataIndex(rowIndex, data.length, rowIds.length)] ?? [];
    fields.forEach((field, columnIndex) => {
      if (model != null && model.get(id)?.has(field) !== true) return;
      const index = repeatsColumns
        ? getDataIndex(columnIndex, width, fields.length)
        : columnIndex;
      const text = row[index];
      if (text !== undefined) targets.push({ id, field, text });
    });
  });
  return targets;
}

function getOrigin({ rowIds, fields }: CellBlock): CellCoordinates | null {
  const [id] = rowIds;
  const [field] = fields;
  return id === undefined || field === undefined ? null : { id, field };
}

/** Lists the selected rows in the order that a person sees. */
function getSelectedRowIds({ api, selectors, store }: Table) {
  const { type, ids } = api.getRowSelectionModel();
  if (store.getProps().rowSelection === false) return [];
  if (type === "include" && ids.size === 0) return [];
  return selectors.visibleRowIds().filter(api.isRowSelected);
}

/**
 * Decides which cells a paste changes: the selected cells if there are several, else the selected
 * rows, else a block that starts at the one selected or focused cell.
 */
export default function getPasteTargets(
  table: Table,
  data: PasteData,
): PasteTargets {
  const { selectors, store } = table;
  const none = { extraData: [], fields: [] };
  const model = getPageSelection(table);
  if (store.getProps().cellSelection === true && countCells(model) > 1) {
    const block = getSelectedBlock(table, model);
    const cells = coverBlock(data, block, { repeatsColumns: true, model });
    return { ...none, cells, origin: getOrigin(block) };
  }

  const fields = getDataFields(table);
  const options = { repeatsColumns: false, model: null };
  const selectedIds = getSelectedRowIds(table);
  if (selectedIds.length > 0) {
    const block = { rowIds: selectedIds, fields };
    const cells = coverBlock(data, block, options);
    return { ...none, cells, origin: getOrigin(block) };
  }

  const start = getSingleCell(table);
  const pageIds = selectors.pageRowIds();
  const rowIndex = start == null ? -1 : pageIds.indexOf(start.id);
  const columnIndex = start == null ? -1 : fields.indexOf(start.field);
  if (rowIndex === -1 || columnIndex === -1) {
    return { ...none, cells: [], origin: null };
  }
  const block = {
    rowIds: pageIds.slice(rowIndex, rowIndex + data.length),
    fields: fields.slice(columnIndex),
  };
  const isLastPage = pageIds.at(-1) === selectors.visibleRowIds().at(-1);
  return {
    cells: coverBlock(data.slice(0, block.rowIds.length), block, options),
    origin: start,
    extraData: isLastPage ? data.slice(block.rowIds.length) : [],
    fields: block.fields,
  };
}
