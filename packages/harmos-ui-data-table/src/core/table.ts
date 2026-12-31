import { type AggregationLookup } from "../features/aggregation/types";
import { type ColumnGroup, type SpanLookup } from "../features/columns/types";
import { type FilteredRowIds } from "../features/filtering/types";
import { type PaginationModel } from "../features/pagination/types";
import { type RenderRange } from "../features/row-layout/types";
import { type RowId, type RowTree } from "../features/rows/types";
import { type DataTableApi, type DataTableEvents } from "../types/api";
import { type ColumnState, type DataTableColumn } from "../types/column";
import { type DataTableProps } from "../types/props";
import {
  type DataTableInitialState,
  type DataTableState,
} from "../types/state";
import { type Events } from "./create-events";
import { type Store } from "./create-store";

/** The columns after the order, the pins and the widths. */
export interface ColumnLookup<Row extends object = object> {
  byField: ReadonlyMap<string, ColumnState<Row>>;
  /** Every field in order, also the hidden ones. */
  orderedFields: ReadonlyArray<string>;
  /** The shown fields: pinned at the start, the middle, pinned at the end. */
  visibleFields: ReadonlyArray<string>;
  /** The distance of each shown column from the start edge, in pixels. */
  offsets: ReadonlyMap<string, number>;
  /** The place for the row numbers before the first column, in pixels. 0 without them. */
  rowNumberWidth: number;
  totalWidth: number;
}

/** The place of each row of the page, in pixels from the top of the first one. */
export interface RowPositions {
  tops: ReadonlyArray<number>;
  /** The height of each row with its spacing and its detail panel. */
  heights: ReadonlyArray<number>;
  totalHeight: number;
}

/**
 * What one feature derives for the others. The steps run in the order of this list, and each one
 * reads only the steps above it. A feature reads them here and never imports another feature.
 */
export interface TableSelectors<Row extends object = object> {
  /**
   * The row of the app after the updates that still wait for `throttleRowsMs`, or null if there is
   * none. An edit starts from it. To show a row, read `api.getRow`, because the store does not tell
   * its subscribers about a waiting update.
   */
  latestRow(id: RowId): Row | null;
  /** The columns of the app, or the ones that an active pivot or a computed column adds. */
  sourceColumns(): ReadonlyArray<DataTableColumn<Row>>;
  columnGroups(): ReadonlyArray<ColumnGroup>;
  columns(): ColumnLookup<Row>;
  /** The rows before the tree: the ones of the app, or the ones of an active pivot. */
  sourceRows(): ReadonlyMap<RowId, Row>;
  rowTree(): RowTree;
  filteredRowIds(): FilteredRowIds;
  aggregation(): AggregationLookup;
  /** Every row in order, level by level inside its parent. */
  sortedRowIds(): ReadonlyArray<RowId>;
  /** The rows after the filter, the sort and the closed groups, with the footers. */
  visibleRowIds(): ReadonlyArray<RowId>;
  /** The rows of the current page. */
  pageRowIds(): ReadonlyArray<RowId>;
  /** The page of these rows. While a server loads another page, `getPaginationModel` names that one. */
  confirmedPage(): PaginationModel;
  rowPositions(): RowPositions;
  renderRange(): RenderRange;
  spans(): SpanLookup;
}

/** The elements that a feature measures, scrolls or gives the focus to. */
export interface TableElements {
  root: HTMLElement | null;
  /** The scroll area. */
  viewport: HTMLElement | null;
  /** Holds the rows of the page, without the titles and the pinned rows. */
  rows: HTMLElement | null;
}

/** One table for its features: the state, the events, the derived data and the public methods. */
export interface Table<Row extends object = object> {
  store: Store<DataTableState, DataTableProps<Row>>;
  events: Events<DataTableEvents>;
  selectors: TableSelectors<Row>;
  /** Filled before the first render. A feature reads it only inside of a callback. */
  api: DataTableApi<Row>;
  elements: TableElements;
}

/** What the state of a feature starts from. */
export interface InitialStateInput<Row extends object = object> {
  props: DataTableProps<Row>;
  initialState: DataTableInitialState;
}
