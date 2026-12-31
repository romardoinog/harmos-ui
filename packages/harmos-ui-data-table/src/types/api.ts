import { type EventHandler } from "../core/create-events";
import {
  type AggregationApi,
  type AggregationEvents,
} from "../features/aggregation/types";
import { type ColumnsApi, type ColumnsEvents } from "../features/columns/types";
import {
  type ComputedColumnsApi,
  type ComputedColumnsEvents,
} from "../features/computed-columns/types";
import { type DataSourceApi } from "../features/data-source/types";
import { type EditingApi, type EditingEvents } from "../features/editing/types";
import {
  type ExportingApi,
  type ExportingEvents,
} from "../features/exporting/types";
import {
  type FilteringApi,
  type FilteringEvents,
} from "../features/filtering/types";
import { type FocusApi, type FocusEvents } from "../features/focus/types";
import {
  type FormulasApi,
  type FormulasEvents,
} from "../features/formulas/types";
import { type HistoryApi, type HistoryEvents } from "../features/history/types";
import {
  type PaginationApi,
  type PaginationEvents,
} from "../features/pagination/types";
import {
  type PivotingApi,
  type PivotingEvents,
} from "../features/pivoting/types";
import {
  type RowLayoutApi,
  type RowLayoutEvents,
} from "../features/row-layout/types";
import {
  type RowId,
  type RowsApi,
  type RowsEvents,
} from "../features/rows/types";
import {
  type SelectionApi,
  type SelectionEvents,
} from "../features/selection/types";
import { type SortingApi, type SortingEvents } from "../features/sorting/types";
import { type TreeApi, type TreeEvents } from "../features/tree/types";
import { type CellParams } from "./column";
import {
  type DataTableInitialState,
  type DataTableState,
  type PanelName,
} from "./state";

/** Every event of a table with its data. `subscribeEvent` takes the name. */
export interface DataTableEvents<Row extends object = object>
  extends RowsEvents,
    ColumnsEvents,
    SortingEvents,
    FilteringEvents,
    PaginationEvents,
    RowLayoutEvents,
    SelectionEvents<Row>,
    EditingEvents<Row>,
    TreeEvents,
    AggregationEvents,
    PivotingEvents,
    ExportingEvents,
    HistoryEvents,
    FormulasEvents,
    ComputedColumnsEvents,
    FocusEvents<Row> {
  /** Any part of the state changed. */
  stateChange: DataTableState;
}

/** The methods that no single feature owns. */
export interface CoreApi<Row extends object = object> {
  /** Returns the data of a cell, or null if the row or the column is unknown. */
  getCellParams(id: RowId, field: string): CellParams<Row> | null;
  /**
   * Returns the value of a cell after `valueGetter`, a formula or an aggregation. Without a column
   * with that field, it returns `row[field]`, and for an unknown row null.
   */
  getCellValue(id: RowId, field: string): unknown;
  /**
   * Returns the whole state of the table. If the app controls a `…Model` prop, the state does not
   * follow that prop, so read it with its method, for example `getSortModel`.
   */
  getState(): DataTableState;
  /**
   * Calls the handler on each event of that name, and returns a function that ends it. With
   * `isFirst`, the handler runs before the table reacts, and can set `event.defaultTablePrevented`
   * to stop the table.
   */
  subscribeEvent<Name extends keyof DataTableEvents>(
    eventName: Name,
    handler: EventHandler<DataTableEvents<Row>[Name]>,
    options?: { isFirst?: boolean },
  ): () => void;
  /**
   * Returns the state to store, for example in `localStorage`. With `onlyChanges`, it leaves out
   * every setting that has the default of the table. The open groups are not in the result.
   */
  exportState(options?: { onlyChanges?: boolean }): DataTableInitialState;
  /**
   * Applies a state of `exportState`. A setting that is missing in it stays as it is. For a model
   * that the app controls, only the callback runs. A state with computed columns is applied when
   * the code of the formulas has loaded, which can be after the call returns. A table with a
   * `dataSource` applies it at once.
   */
  restoreState(state: DataTableInitialState): void;
  /**
   * Opens a panel at its button, in place of the open one. The panel does not show if the app turned it off,
   * or if it has nothing that a person can change.
   */
  showPanel(panel: PanelName): void;
  /** Closes the open panel. */
  hidePanel(): void;
}

/** Reads and changes a table from the outside. `useDataTableApiRef` returns a ref to it. */
export interface DataTableApi<Row extends object = object>
  extends CoreApi<Row>,
    RowsApi<Row>,
    ColumnsApi<Row>,
    SortingApi,
    FilteringApi,
    PaginationApi,
    RowLayoutApi,
    SelectionApi<Row>,
    EditingApi<Row>,
    TreeApi,
    AggregationApi,
    PivotingApi,
    DataSourceApi<Row>,
    ExportingApi,
    HistoryApi,
    FormulasApi,
    ComputedColumnsApi,
    FocusApi {}
