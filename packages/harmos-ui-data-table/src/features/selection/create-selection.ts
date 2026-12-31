import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { type RowId } from "../rows/types";
import {
  type CellCoordinates,
  type SelectionApi,
  type SelectionState,
} from "./types";
import { EMPTY_CELL_SELECTION } from "./utils/cell-blocks";
import changeRowSelection from "./utils/change-row-selection";
import copyText from "./utils/copy-text";
import createCellSelection, {
  type CellSelection,
} from "./utils/create-cell-selection";
import createPaste from "./utils/create-paste";
import createRowRange from "./utils/create-row-range";
import createRowSelection, {
  type RowSelection,
} from "./utils/create-row-selection";
import getCopyText from "./utils/get-copy-text";
import getRowsBetween from "./utils/get-rows-between";
import isRowSelectable from "./utils/is-row-selectable";
import { type PointerGesture } from "./utils/pointer-gesture";
import {
  canHaveUnloadedRows,
  EMPTY_ROW_SELECTION,
} from "./utils/row-selection-model";
import subscribeCellPointer from "./utils/subscribe-cell-pointer";
import subscribeClipboardKeys from "./utils/subscribe-clipboard-keys";
import subscribeFillHandle from "./utils/subscribe-fill-handle";
import subscribeRowClicks from "./utils/subscribe-row-clicks";
import subscribeSelectionKeys from "./utils/subscribe-selection-keys";

/** Returns the state of the selection from the initial state. */
export function getSelectionInitialState(
  input: InitialStateInput,
): SelectionState {
  const model = input.initialState.rowSelection?.model ?? null;
  return {
    rowSelectionModel:
      model == null
        ? EMPTY_ROW_SELECTION
        : { type: model.type, ids: new Set(model.ids) },
    cellSelectionModel: EMPTY_CELL_SELECTION,
    fillPreview: null,
  };
}

/** Drops the selected rows that are gone or refused, each time the rows or the filter change. */
function watchRows({ store, selectors }: Table, rows: RowSelection) {
  let lastTree = selectors.rowTree();
  let lastFilteredIds = selectors.filteredRowIds();
  return store.subscribe(() => {
    const { type, ids } = rows.get();
    // An `exclude` model without ids selects every row, so only an empty `include` model can wait.
    if (type === "include" && ids.size === 0) return;
    const tree = selectors.rowTree();
    const filteredIds = selectors.filteredRowIds();
    if (tree === lastTree && filteredIds === lastFilteredIds) return;
    lastTree = tree;
    lastFilteredIds = filteredIds;
    rows.dropUnknown();
  });
}

/** Drops the selected cells of rows that are gone, each time the rows change. */
function watchCells(table: Table, cells: CellSelection) {
  const { api, selectors, store } = table;
  let lastTree = selectors.rowTree();
  return store.subscribe(() => {
    const selected = cells.get();
    // A row of a server also leaves with its page, and it can come back.
    if (selected.size === 0 || canHaveUnloadedRows(table)) return;
    const tree = selectors.rowTree();
    if (tree === lastTree) return;
    lastTree = tree;
    const known = new Map(selected);
    for (const id of selected.keys()) {
      if (api.getRowNode(id) == null) known.delete(id);
    }
    if (known.size < selected.size) cells.set(known);
  });
}

function createApi(
  table: Table,
  rows: RowSelection,
  cells: CellSelection,
): Omit<SelectionApi, "copySelection" | "pasteText"> {
  function getSelectedRows() {
    const selected = new Map<RowId, object>();
    for (const id of table.selectors.sortedRowIds()) {
      const row = rows.isSelected(id) ? table.api.getRow(id) : null;
      if (row != null) selected.set(id, row);
    }
    return selected;
  }

  function getSelectedCells() {
    const selected: Array<CellCoordinates> = [];
    for (const [id, fields] of cells.get()) {
      for (const field of fields) selected.push({ id, field });
    }
    return selected;
  }

  return {
    getRowSelectionModel: rows.get,
    setRowSelectionModel: rows.set,
    isRowSelected: rows.isSelected,
    isRowSelectable: (id) => isRowSelectable(table, id),
    selectRow: (id, isSelected = true, resets = false) =>
      rows.select([id], isSelected, resets),
    selectRows: (ids, isSelected = true, resets = false) =>
      rows.select(ids, isSelected, resets),
    selectRowRange({ startId, endId }, isSelected = true, resets = false) {
      const ids = getRowsBetween(table, startId, endId);
      if (ids != null) rows.select(ids, isSelected, resets);
    },
    getSelectedRows,
    getPropagatedRowSelectionModel: (model) =>
      changeRowSelection(
        table,
        model,
        [...model.ids],
        model.type === "include",
      ),
    getCellSelectionModel: cells.get,
    setCellSelectionModel: cells.set,
    isCellSelected: (id, field) => cells.get().get(id)?.has(field) ?? false,
    getSelectedCellsAsArray: getSelectedCells,
    selectCellRange: (start, end, keepsOthers = false) =>
      cells.selectBetween(start, end, keepsOthers),
  };
}

/** Creates the selection of rows and cells, with the copy, the paste and the fill. */
export default function createSelection(
  table: Table,
): FeaturePart<SelectionApi> {
  const rows = createRowSelection(table);
  const cells = createCellSelection(table);
  // The keys and the method share it, so two pastes never add rows at the same time.
  const paste = createPaste(table);

  return {
    api: {
      ...createApi(table, rows, cells),
      async copySelection() {
        const text = getCopyText(table);
        if (text != null) await copyText(table, text);
      },
      pasteText: paste,
    },
    selectors: {},
    start() {
      rows.storeInitial();
      const range = createRowRange(table, rows);
      const gesture: PointerGesture = { isDrag: false };
      const stops = [
        watchRows(table, rows),
        watchCells(table, cells),
        // The handle lies on a cell, so it must see the pointer first.
        ...subscribeFillHandle(table, cells, gesture),
        ...subscribeCellPointer(table, cells, gesture),
        ...subscribeRowClicks(table, { rows, range }, gesture),
        ...subscribeSelectionKeys(table, { rows, range, cells }),
        ...subscribeClipboardKeys(table, cells, paste),
      ];
      return () => {
        for (const stop of stops) stop();
      };
    },
  };
}
