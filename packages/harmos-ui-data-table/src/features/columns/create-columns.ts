import createSelector from "../../core/create-selector";
import { type FeaturePart } from "../../core/feature";
import {
  type ColumnLookup,
  type InitialStateInput,
  type Table,
} from "../../core/table";
import showsCards from "../../core/utils/shows-cards";
import { type ColumnState } from "../../types/column";
import {
  type ColumnHeaderParams,
  type ColumnsApi,
  type ColumnsState,
  type SpanLookup,
} from "./types";
import createColumnPlaces from "./utils/create-column-places";
import createColumnWidths from "./utils/create-column-widths";
import getColumnLookup from "./utils/get-column-lookup";
import getSpanLookup from "./utils/get-span-lookup";
import moveColumnByKey from "./utils/move-column-by-key";
import resizeColumnByKey from "./utils/resize-column-by-key";
import selectAddedColumns from "./utils/select-added-columns";
import selectGroupPaths from "./utils/select-group-paths";

const NO_SPANS: SpanLookup = {
  getSpan: () => null,
  getOrigin: () => null,
};

const HEADER_KEYS = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);
/** On a cell, Alt with Home or End moves the row. */
const CELL_KEYS = new Set(["ArrowLeft", "ArrowRight"]);

/** The place for the number of a row, in pixels. It fits five digits. */
const ROW_NUMBER_WIDTH = 40;

/** Returns the width of the row numbers, which only a table with formulas like `=B2` shows. */
function getRowNumberWidth({ api, store }: Table): number {
  const { formulaA1Notation, disableFormulas, dataSource, listView } =
    store.getProps();
  if (formulaA1Notation !== true || disableFormulas === true) return 0;
  // Formulas do not support the rows of a data source and of a pivot.
  if (dataSource != null || api.isPivotActive()) return 0;
  return listView === true ? 0 : ROW_NUMBER_WIDTH;
}

/** Reads what decides the columns, except their widths. No value changes during a resize. */
function readColumnInput(table: Table) {
  const state = table.store.getState();
  const { columnVisibilityModel } = table.store.getProps();
  return {
    addedColumns: selectAddedColumns(table),
    sourceColumns: table.selectors.sourceColumns(),
    columnOrder: state.columnOrder,
    visibility: columnVisibilityModel ?? state.columnVisibilityModel,
    pinned: table.api.getPinnedColumns(),
    rowNumberWidth: getRowNumberWidth(table),
  };
}

const selectColumns = createSelector((table: Table) => {
  const { columnWidths, viewportWidth } = table.store.getState();
  return { ...readColumnInput(table), columnWidths, viewportWidth };
}, getColumnLookup);

function hasColSpan({ byField }: ColumnLookup) {
  for (const column of byField.values())
    if (column.colSpan != null) return true;
  return false;
}

const selectSpans = createSelector(
  (table: Table) => ({
    // Not `columns()`: a new width must not read the values of the whole page again.
    ...readColumnInput(table),
    rowIds: table.selectors.pageRowIds(),
    // The values of the cells come from the rows, so new rows need new spans.
    rows: table.selectors.sourceRows(),
    rowSpanning: table.store.getProps().rowSpanning === true,
    expandedRowIds: table.api.getExpandedDetailPanels(),
    hasNoSpans: showsCards(table) || table.store.getProps().listView === true,
  }),
  (input, table) => {
    // Cards and the list view draw every cell, so no cell covers another one.
    if (input.hasNoSpans) return NO_SPANS;
    const canSpan = input.rowSpanning || hasColSpan(table.selectors.columns());
    if (!canSpan) return NO_SPANS;
    return getSpanLookup(table, input);
  },
);

function listColumns(
  lookup: ColumnLookup,
  fields: ReadonlyArray<string>,
): Array<ColumnState> {
  const list: Array<ColumnState> = [];
  for (const field of fields) {
    const column = lookup.byField.get(field);
    if (column != null) list.push(column);
  }
  return list;
}

function createReaders(table: Table) {
  const getLookup = () => table.selectors.columns();
  return {
    getColumn: (field) => getLookup().byField.get(field) ?? null,
    getAllColumns: () => listColumns(getLookup(), getLookup().orderedFields),
    getVisibleColumns: () =>
      listColumns(getLookup(), getLookup().visibleFields),
    getColumnIndex: (field, useVisibleColumns = true) => {
      const { visibleFields, orderedFields } = getLookup();
      return (useVisibleColumns ? visibleFields : orderedFields).indexOf(field);
    },
    getColumnGroupPath: (field) =>
      (selectGroupPaths(table).get(field) ?? []).map((group) => group.groupId),
  } satisfies Partial<ColumnsApi>;
}

function getHeaderParams(
  { api }: Table,
  field: string,
): ColumnHeaderParams | null {
  const colDef = api.getColumn(field);
  return colDef == null ? null : { field, colDef, api };
}

/** Reacts to a person: a click on a title, a drag of its edge, and the keys that move a column. */
function subscribeToEvents(
  table: Table,
  resize: (change: { field: string; width: number }) => void,
) {
  const { events } = table;
  events.subscribe("columnResize", resize);
  events.subscribe("headerClick", ({ field }) => {
    const params = getHeaderParams(table, field);
    if (params != null) table.store.getProps().onColumnHeaderClick?.(params);
  });
  events.subscribe("headerDoubleClick", ({ field }) => {
    const params = getHeaderParams(table, field);
    if (params == null) return;
    table.store.getProps().onColumnHeaderDoubleClick?.(params);
  });
  events.subscribe("headerKeyDown", ({ field, event }) => {
    resizeColumnByKey(table, field, event);
    moveColumnByKey(table, field, event, HEADER_KEYS);
  });
  events.subscribe("cellKeyDown", ({ params, event }) => {
    if (params.cellMode === "edit") return;
    moveColumnByKey(table, params.field, event, CELL_KEYS);
  });
}

/** Returns the state of the columns from the initial state. */
export function getColumnsInitialState(input: InitialStateInput): ColumnsState {
  const { columns, pinnedColumns } = input.initialState;
  const { columnVisibilityModel = columns?.columnVisibilityModel ?? {} } =
    input.props;
  return {
    // `createModel` never writes a controlled model here, so this stays the one of the start.
    columnVisibilityModel,
    columnOrder: columns?.orderedFields ?? [],
    columnWidths: new Map(Object.entries(columns?.widths ?? {})),
    pinnedColumns: pinnedColumns ?? {},
    openColumnMenu: null,
    columnDrag: null,
  };
}

/** Creates the columns: their order, width, visibility, pins, groups and spans. */
export default function createColumns(
  table: Table,
): FeaturePart<ColumnsApi, "columns" | "spans"> {
  const { getProps, setState } = table.store;
  const { resize, ...widthsApi } = createColumnWidths(table);
  subscribeToEvents(table, resize);

  return {
    api: {
      ...createReaders(table),
      ...createColumnPlaces(table),
      ...widthsApi,
      showColumnMenu: (field) => setState({ openColumnMenu: field }),
      hideColumnMenu: () => setState({ openColumnMenu: null }),
    },
    selectors: {
      columns: () => selectColumns(table),
      spans: () => selectSpans(table),
    },
    onPropsChange(previous) {
      if (Object.is(previous.columns, getProps().columns)) return;
      // A new array is a new set of columns, so their order and widths start again.
      setState({ columnOrder: [], columnWidths: new Map() });
      const fields = table.selectors.columns().orderedFields;
      table.events.publish("columnsChange", { fields });
    },
  };
}
