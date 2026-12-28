import { type RowId } from "../rows/types";

/** Ascending puts the smallest value first, and descending the largest one. */
export type SortDirection = "asc" | "desc";

/** One column that sorts the table. */
export interface SortItem {
  /** The column that sorts the rows. */
  field: string;
  /** `asc` puts the smallest value first, and `desc` the largest one. */
  sort: SortDirection;
}

/** The sorted columns. The first one counts most. */
export type SortModel = ReadonlyArray<SortItem>;

/** Compares two values. Less than 0 puts the first one before the second one. */
export type SortComparator = (
  a: unknown,
  b: unknown,
  aCell: { id: RowId; field: string },
  bCell: { id: RowId; field: string },
) => number;

/** The settings of a column about the sort. */
export interface SortingColumn {
  /** Whether a person can sort by the column. The model and the methods still can. Default true. */
  sortable?: boolean;
  /**
   * Compares two values for an ascending sort. The table turns the result around for a descending
   * one. Default: by the column type, with empty cells first.
   */
  sortComparator?: SortComparator;
  /**
   * Returns a comparator per direction, which counts as it is. It wins over `sortComparator`. Null
   * means that `sortComparator` counts.
   */
  getSortComparator?(direction: SortDirection): SortComparator | null;
  /**
   * What each click on the title does. Null is the order of the app. Default: the `sortingOrder` of
   * the table.
   */
  sortingOrder?: ReadonlyArray<SortDirection | null>;
  /** Shows no arrow in the title. A click still sorts. Default false. */
  hideSortIcons?: boolean;
}

/** The props of a `DataTable` about the sort. */
export interface SortingProps {
  /** The sorted columns, if the app keeps them. Change them in `onSortModelChange`. */
  sortModel?: SortModel;
  /** Runs when a person or a method changes the sort. */
  onSortModelChange?(model: SortModel): void;
  /** With `server`, the app sorts the rows. A `dataSource` always sorts them. Default `client`. */
  sortingMode?: "client" | "server";
  /** What each click on a title does. Default: ascending, descending, then the order of the app. */
  sortingOrder?: ReadonlyArray<SortDirection | null>;
  /** Stops a person from sorting. The model and the methods still sort. Default false. */
  disableColumnSorting?: boolean;
  /** Allows only one sorted column. Default false. */
  disableMultipleColumnsSorting?: boolean;
  /**
   * With `withModifierKey`, a click adds a column to the sort only with Ctrl, Cmd or Shift. With
   * `always`, each click does. Default `withModifierKey`. No effect with
   * `disableMultipleColumnsSorting`.
   */
  multipleColumnsSortingMode?: "withModifierKey" | "always";
}

/** The part of the state about the sort. */
export interface SortingState {
  /** The sorted columns. It does not follow the `sortModel` prop. */
  sortModel: SortModel;
}

/** The sort part of `initialState`. */
export interface SortingInitialState {
  /** `sortModel` holds the sorted columns. The first one counts most. Default: no sort. */
  sorting?: { sortModel?: SortModel };
}

/** The methods about the sort. They also work for a column that a person cannot sort. */
export interface SortingApi {
  /** Returns the sorted columns. */
  getSortModel(): SortModel;
  /** Replaces the sorted columns. With `disableMultipleColumnsSorting`, only the first one stays. */
  setSortModel(model: SortModel): void;
  /**
   * Sorts by a column, and null ends its sort. Without a direction, the column takes the next one of
   * its `sortingOrder`. `allowMultipleSorting` keeps the other sorted columns, and its default is
   * false.
   */
  sortColumn(
    field: string,
    direction?: SortDirection | null,
    allowMultipleSorting?: boolean,
  ): void;
  /** The ids of every row after the sort, also the ones that a filter hides. */
  getSortedRowIds(): ReadonlyArray<RowId>;
}

/** The events about the sort. */
export interface SortingEvents {
  /** The sorted columns changed. */
  sortModelChange: SortModel;
}
