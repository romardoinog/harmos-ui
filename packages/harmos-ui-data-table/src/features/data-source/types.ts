import { type AggregationModel } from "../aggregation/types";
import { type FilterModel } from "../filtering/types";
import { type PaginationMeta, type PaginationModel } from "../pagination/types";
import { type PivotModel } from "../pivoting/types";
import { type RowId, type RowReplacement } from "../rows/types";
import { type SortModel } from "../sorting/types";

/** What the table asks a server for. */
export interface GetRowsParams {
  /** The columns that sort the rows. The first one counts most. Empty without a sort. */
  sortModel: SortModel;
  /** The filter rules, and the words of the search box in `quickFilterValues`. */
  filterModel: FilterModel;
  /**
   * The page that `start` belongs to. It is page 0 with the size -1 if the table asks for every row at
   * once. Without `lazyLoading`, it does so for the rows of a group.
   */
  paginationModel: PaginationModel;
  /** The index of the first row, from 0. */
  start: number;
  /**
   * The index of the last row, which is part of the answer. It is `Number.MAX_SAFE_INTEGER` if the
   * table asks for every row, for example the rows of a group. So a server must cap the range.
   */
  end: number;
  /** The keys of the open group whose rows are asked for. Empty for the top level. */
  groupKeys: ReadonlyArray<string>;
  /** The fields of the row grouping. Empty for tree data. */
  groupFields: ReadonlyArray<string>;
  /** The function per field. Empty with `disableAggregation` or while a pivot is active. */
  aggregationModel: AggregationModel;
  /** The visible fields of the pivot. Null if the pivot is not active. */
  pivotModel: PivotModel | null;
}

/** What `getRows` gets beside the request. */
export interface GetRowsContext {
  /** The table aborts it when it no longer needs the answer. Pass it to `fetch`. */
  signal: AbortSignal;
}

/** One column group of a pivot that the server made. */
export interface ServerPivotColumn {
  /** A finished title, or a row whose value the table formats and sorts. */
  group: string | object;
  /** The name of the group in the fields of its columns. Default: the title. */
  key?: string;
  /** The groups of the next column field. */
  children?: ReadonlyArray<ServerPivotColumn>;
}

/** What a server returns for one request. */
export interface GetRowsResponse<Row extends object = object> {
  /** The rows from `start` to `end` of the request, sorted and filtered. */
  rows: ReadonlyArray<Row>;
  /** The number of rows over all pages. -1 if the number is unknown. The `rowCount` prop wins. */
  rowCount?: number;
  /** What the server knows about the next page if it does not know the number of rows. */
  pageInfo?: PaginationMeta & { nextCursor?: string };
  /** The aggregated values of the whole table. Without it, the table shows no totals. */
  aggregateRow?: Row;
  /** The column groups of an active pivot. */
  pivotColumns?: ReadonlyArray<ServerPivotColumn>;
}

/** Loads the rows from a server. The table calls it when the sort, the filter or the page changes. */
export interface DataSource<Row extends object = object> {
  /** Returns the rows of one page or of one group. A rejection shows an error with "Try again". */
  getRows(
    params: GetRowsParams,
    context: GetRowsContext,
  ): Promise<GetRowsResponse<Row>>;
  /**
   * Saves an edited row and returns it as the server stored it. `processRowUpdate` then does not
   * run. Without it, `processRowUpdate` saves the edit.
   */
  updateRow?(params: {
    rowId: RowId;
    updatedRow: Row;
    previousRow: Row;
  }): Promise<Row | RowReplacement<Row>>;
  /** Returns the key of a group row, for `groupKeys`. Tree data and row grouping need it. */
  getGroupKey?(row: Row): string;
  /**
   * Returns the number of children, or -1 if there are some and the number is unknown. Tree data and
   * row grouping need it, because without it no row can open.
   */
  getChildrenCount?(row: Row): number;
  /** Reads a result of the aggregation from a group row or `aggregateRow`. Default: `row[field]`. */
  getAggregatedValue?(row: Row, field: string): unknown;
}

/** Keeps the answers of a server. The table can split one page into several entries. */
export interface DataSourceCache {
  /** Returns the stored answer, or null if there is none. */
  get(params: GetRowsParams): GetRowsResponse | null;
  /** Stores an answer. */
  set(params: GetRowsParams, response: GetRowsResponse): void;
  /** Removes every answer. The table calls it after an edit and for a new `dataSource`. */
  clear(): void;
}

/** What failed, with the request to try it again. */
export type DataSourceError =
  | { type: "getRows"; params: GetRowsParams; cause: unknown }
  | { type: "updateRow"; rowId: RowId; cause: unknown };

/** The props of a `DataTable` that loads its rows from a server. */
export interface DataSourceProps<Row extends object = object> {
  /**
   * Loads the rows in place of `rows`, and the server then sorts, filters and groups them. Keep the
   * same object, because a new one loads everything again from the first page.
   */
  dataSource?: DataSource<Row>;
  /** Null turns the cache off. Without it, an answer stays in memory for 5 minutes. */
  dataSourceCache?: DataSourceCache | null;
  /**
   * Shows the old rows until the new ones are there. It has no effect on a table with groups or a
   * tree. Default false.
   */
  dataSourceKeepPreviousData?: boolean;
  /**
   * Asks again for the shown rows in the background, in milliseconds. Default 0, which is off. While
   * the last background request of a list still runs, the table sends no other one for it.
   */
  dataSourceRevalidateMs?: number;
  /**
   * Runs if `getRows` or `updateRow` rejects, or if the table cannot show the rows of an answer.
   * Without it, an error that the table does not show goes to the console.
   */
  onDataSourceError?(error: DataSourceError): void;
  /**
   * Loads more rows while a person scrolls, without pages. One request asks for as many rows as the
   * page size. It has no effect without a `dataSource`. Default false. The table keeps a place for
   * each row of the server, so an answer takes longer in a long list: about 50 ms of work with
   * 100,000 rows, and about 0.7 s with 1,000,000 rows. Use pages for a list of that length.
   */
  lazyLoading?: boolean;
  /** The shortest time between two requests of a scroll, in milliseconds. Default 500. */
  lazyLoadingRequestThrottleMs?: number;
}

/** The rows that a server gave for one group, or for the top level. */
export interface ServerBranch {
  /** Null for a row that is not loaded yet. */
  rowIds: ReadonlyArray<RowId | null>;
  /** -1 if the number is unknown. */
  rowCount: number;
}

/** The part of the state about the rows of a server. */
export interface DataSourceState {
  /** The loaded rows by parent id. `ROOT_ROW_ID` has the top level. Null without a data source. */
  serverBranches: ReadonlyMap<RowId, ServerBranch> | null;
  /** The group keys by row id. */
  serverGroupKeys: ReadonlyMap<RowId, string>;
  /** The parents whose rows load now. */
  loadingBranches: ReadonlySet<RowId>;
  /** Why the rows of a parent did not load, by parent id. */
  branchErrors: ReadonlyMap<RowId, unknown>;
  /** The `aggregateRow` of the last answer. */
  serverAggregateRow: object | null;
  /** The `pivotColumns` of the last answer. */
  serverPivotColumns: ReadonlyArray<ServerPivotColumn> | null;
}

/** The methods of a table with a `dataSource`. */
export interface DataSourceApi<Row extends object = object> {
  dataSource: {
    /**
     * Loads the top level, or the rows of one parent. It does nothing without a `dataSource` or for
     * an unknown parent. `skipCache` and `keepRows` are false and `keepChildrenExpanded` is true by
     * default. Every other option replaces a part of the request.
     */
    fetchRows(
      parentId?: RowId,
      options?: Partial<GetRowsParams> & {
        skipCache?: boolean;
        keepChildrenExpanded?: boolean;
        /**
         * With `lazyLoading`, adds the rows to the loaded ones also for a `start` of 0, which
         * otherwise replaces the list.
         */
        keepRows?: boolean;
      },
    ): Promise<void>;
    /**
     * Saves a row with `updateRow`, clears the cache and shows the returned row. Null if the data
     * source cannot save. It rejects if the save fails. If a new `dataSource` arrives during the
     * save, it still resolves with the returned row, but the table and the cache stay as they are.
     */
    editRow(params: {
      rowId: RowId;
      updatedRow: Row;
      previousRow: Row;
    }): Promise<Row | RowReplacement<Row> | null>;
    /** Removes the stored answers. It loads nothing, so call `fetchRows` after it for new rows. */
    clearCache(): void;
  };
}
