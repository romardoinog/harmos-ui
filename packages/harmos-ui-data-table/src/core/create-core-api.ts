import { hasOwnEnd } from "../features/pagination/utils/create-confirmed-page";
import { type RowId } from "../features/rows/types";
import { type CoreApi } from "../types/api";
import { type CellParams } from "../types/column";
import { type DataTableProps } from "../types/props";
import createSelector from "./create-selector";
import { type Table } from "./table";
import getCellText, { EMPTY_ROW } from "./utils/get-cell-text";
import getExportedState from "./utils/get-exported-state";
import getInitialState from "./utils/get-initial-state";
import getStateChanges from "./utils/get-state-changes";
import readCell from "./utils/read-cell";
import restoreState from "./utils/restore-state";
import toColumnState from "./utils/to-column-state";

/** Returns the column of the list view. Its cell needs params although no column has its field. */
const selectListColumn = createSelector(
  (table: Table) => {
    const { listView, listViewColumn } = table.store.getProps();
    return { column: listView === true ? listViewColumn : null };
  },
  ({ column }) => (column == null ? null : toColumnState(column)),
);

function createGetCellParams(table: Table): CoreApi["getCellParams"] {
  let isCheckingEditable = false;

  function getListColumn(field: string) {
    const column = selectListColumn(table);
    return column?.field === field ? column : null;
  }

  /** `isCellEditable` can ask for the params of the same cell, which then skip the check. */
  function getIsEditable(id: RowId, field: string) {
    if (isCheckingEditable) return true;
    isCheckingEditable = true;
    try {
      return table.api.isCellEditable(id, field);
    } finally {
      isCheckingEditable = false;
    }
  }

  return (id, field): CellParams | null => {
    const colDef =
      table.selectors.columns().byField.get(field) ?? getListColumn(field);
    const rowNode = table.api.getRowNode(id);
    if (colDef == null || rowNode == null) return null;
    const content = readCell(table, id, colDef);
    const { focused } = table.store.getState();
    const hasFocus =
      focused?.kind === "cell" && focused.id === id && focused.field === field;
    return {
      id,
      field,
      row: content.row ?? EMPTY_ROW,
      rowNode,
      value: content.value,
      formattedValue: getCellText(table, id, colDef, content),
      colDef,
      cellMode: table.api.getCellMode(id, field),
      isEditable: colDef.editable === true && getIsEditable(id, field),
      hasFocus,
      tabIndex: hasFocus ? 0 : -1,
      api: table.api,
    };
  };
}

function getCellValue(table: Table, id: RowId, field: string): unknown {
  const column = table.selectors.columns().byField.get(field);
  if (column != null) return readCell(table, id, column).value;
  const row = table.api.getRow(id);
  return row == null ? null : (Reflect.get(row, field) ?? null);
}

/** Tells the app about each new state. The subscription lives as long as the store. */
function reportStateChanges(table: Table) {
  let last = table.store.getState();
  table.store.subscribe(() => {
    const state = table.store.getState();
    // New props also call the subscribers, without a new state.
    if (Object.is(state, last)) return;
    last = state;
    table.store.getProps().onStateChange?.(state);
    table.events.publish("stateChange", state);
  });
}

/**
 * Returns the exported state of a table without `initialState` and without a controlled model.
 * What the app knows about its server is no setting, so those props count as defaults. So do the
 * page sizes, because they can set the first one.
 */
function getDefaultState({ label, columns, ...props }: DataTableProps) {
  const { rowCount, paginationMeta, pageSizeOptions } = props;
  const serverProps = { rowCount, paginationMeta };
  const defaultProps = { label, columns, ...serverProps, pageSizeOptions };
  const state = getInitialState({ props: defaultProps, initialState: {} });
  return getExportedState(state, defaultProps, state.rowSelectionModel);
}

/** Creates the methods that no single feature owns. */
export default function createCoreApi(table: Table): CoreApi {
  const { getState, getProps, setState } = table.store;
  reportStateChanges(table);
  return {
    getCellParams: createGetCellParams(table),
    getCellValue: (id, field) => getCellValue(table, id, field),
    getState,
    subscribeEvent: (eventName, handler, options) =>
      table.events.subscribe(eventName, handler, options),
    exportState: (options) => {
      const selection = table.api.getRowSelectionModel();
      const state = getExportedState(getState(), getProps(), selection);
      // The table's own "no next page" holds for one page of this visit, so no saved state has it.
      if (hasOwnEnd(table)) state.pagination.meta = {};
      if (options?.onlyChanges !== true) return state;
      return getStateChanges(state, getDefaultState(getProps()));
    },
    restoreState: (state) => restoreState(table, state),
    showPanel: (panel) => setState({ openPanel: panel }),
    hidePanel: () => setState({ openPanel: null }),
  };
}
