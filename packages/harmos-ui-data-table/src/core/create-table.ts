import createAggregation from "../features/aggregation/create-aggregation";
import createColumns from "../features/columns/create-columns";
import createComputedColumns from "../features/computed-columns/create-computed-columns";
import createDataSource from "../features/data-source/create-data-source";
import createEditing from "../features/editing/create-editing";
import createExporting from "../features/exporting/create-exporting";
import createFiltering from "../features/filtering/create-filtering";
import createFocus from "../features/focus/create-focus";
import createFormulas from "../features/formulas/create-formulas";
import createHistory from "../features/history/create-history";
import createPagination from "../features/pagination/create-pagination";
import createPivoting from "../features/pivoting/create-pivoting";
import createRowLayout from "../features/row-layout/create-row-layout";
import createRows from "../features/rows/create-rows";
import createSelection from "../features/selection/create-selection";
import createSorting from "../features/sorting/create-sorting";
import createTree from "../features/tree/create-tree";
import { type DataTableApi, type DataTableEvents } from "../types/api";
import { type DataTableProps } from "../types/props";
import createCoreApi from "./create-core-api";
import createEvents from "./create-events";
import createStore from "./create-store";
import { type Table, type TableSelectors } from "./table";
import dropDamagedState from "./utils/drop-damaged-state";
import getInitialState from "./utils/get-initial-state";

/** A table with what its React root needs to run it. */
export interface TableController {
  table: Table;
  /** Takes the props of a new render, and lets each feature react once. */
  updateProps: (props: DataTableProps) => void;
  /** Starts timers and subscriptions. Returns the function that stops them. */
  start: () => () => void;
}

function createParts(table: Table) {
  return {
    rows: createRows(table),
    columns: createColumns(table),
    sorting: createSorting(table),
    filtering: createFiltering(table),
    pagination: createPagination(table),
    rowLayout: createRowLayout(table),
    selection: createSelection(table),
    editing: createEditing(table),
    tree: createTree(table),
    aggregation: createAggregation(table),
    pivoting: createPivoting(table),
    dataSource: createDataSource(table),
    exporting: createExporting(table),
    history: createHistory(table),
    formulas: createFormulas(table),
    computedColumns: createComputedColumns(table),
    focus: createFocus(table),
  };
}

/** Joins what the features derive. A missing step is a type error here. */
function joinSelectors(parts: ReturnType<typeof createParts>): TableSelectors {
  return {
    ...parts.rows.selectors,
    ...parts.columns.selectors,
    ...parts.sorting.selectors,
    ...parts.filtering.selectors,
    ...parts.pagination.selectors,
    ...parts.rowLayout.selectors,
    ...parts.tree.selectors,
    ...parts.aggregation.selectors,
    ...parts.pivoting.selectors,
  };
}

/** Joins the public methods. A missing method is a type error here. */
function joinApi(
  table: Table,
  parts: ReturnType<typeof createParts>,
): DataTableApi {
  return {
    ...createCoreApi(table),
    ...parts.rows.api,
    ...parts.columns.api,
    ...parts.sorting.api,
    ...parts.filtering.api,
    ...parts.pagination.api,
    ...parts.rowLayout.api,
    ...parts.selection.api,
    ...parts.editing.api,
    ...parts.tree.api,
    ...parts.aggregation.api,
    ...parts.pivoting.api,
    ...parts.dataSource.api,
    ...parts.exporting.api,
    ...parts.history.api,
    ...parts.formulas.api,
    ...parts.computedColumns.api,
    ...parts.focus.api,
  };
}

/** Creates a table without React, so a test can run every feature through `table.api`. */
export default function createTable(props: DataTableProps): TableController {
  const input = { props, initialState: dropDamagedState(props.initialState) };
  const store = createStore(getInitialState(input), props);
  const events = createEvents<DataTableEvents>();
  // The features need the table, and the table needs the features. The getters close the circle.
  const table: Table = {
    store,
    events,
    elements: { root: null, viewport: null, rows: null },
    get selectors() {
      return selectors;
    },
    get api() {
      return api;
    },
  };
  const parts = createParts(table);
  const selectors = joinSelectors(parts);
  const api = joinApi(table, parts);
  const partList = Object.values(parts);

  return {
    table,
    updateProps(next) {
      const previous = store.getProps();
      if (Object.is(previous, next)) return;
      store.batch(() => {
        store.setProps(next);
        for (const part of partList) part.onPropsChange?.(previous);
      });
    },
    start() {
      const cleanUps: Array<() => void> = [];
      for (const part of partList) {
        if (part.start != null) cleanUps.push(part.start());
      }
      return () => {
        for (const cleanUp of cleanUps) cleanUp();
      };
    },
  };
}
