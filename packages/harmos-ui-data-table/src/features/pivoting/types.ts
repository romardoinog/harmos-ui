import { type ColumnState, type DataTableColumn } from "../../types/column";
import { type SortDirection } from "../sorting/types";

/**
 * Which fields make the rows, the columns and the values of a pivot table. A field with `hidden`
 * stays in the pivot panel and does not count.
 */
export interface PivotModel {
  /** The fields whose values make the rows. The first one is the outer group. */
  rows: ReadonlyArray<{ field: string; hidden?: boolean }>;
  /** `sort` orders the column groups. Default `asc`. */
  columns: ReadonlyArray<{
    field: string;
    sort?: SortDirection;
    hidden?: boolean;
  }>;
  /**
   * `aggFunc` is the name of an aggregation function, for example `sum`. Name each field once,
   * because a column of the pivot has one function. For the sum and the average of one field, give
   * the table a second column with a `valueGetter`.
   */
  values: ReadonlyArray<{ field: string; aggFunc: string; hidden?: boolean }>;
}

/** The settings of a column about the pivot. */
export interface PivotingColumn {
  /**
   * Whether a person can use the column in a pivot table. The model can still name it. Default true.
   */
  pivotable?: boolean;
}

/** What `pivotingColDef` can change on a column that the pivot made. */
export type PivotColumnOverrides = Partial<
  Pick<
    DataTableColumn,
    | "field"
    | "headerName"
    | "description"
    | "width"
    | "minWidth"
    | "maxWidth"
    | "flex"
    | "align"
    | "headerAlign"
    | "headerClassName"
    | "cellClassName"
    | "resizable"
    | "sortingOrder"
  >
>;

/** The props of a `DataTable` about the pivot. */
export interface PivotingProps<Row extends object = object> {
  /**
   * The fields of the pivot, if the app keeps them. Change them in `onPivotModelChange`. They have no
   * effect until the pivot is active.
   */
  pivotModel?: PivotModel;
  /** Runs when a person or a method changes the fields of the pivot. */
  onPivotModelChange?(model: PivotModel): void;
  /**
   * Whether the pivot shows, if the app keeps it. Change it in `onPivotActiveChange`. Without it, the
   * pivot starts off. An active pivot replaces the columns, their groups, the row grouping and the
   * tree data of the app. While the pivot is active, the filter rules on the columns of the app do not
   * count. They stay in the filter model and count again after the pivot ends. The table says how many
   * rules it ignores, except with a `dataSource` or `filterMode="server"`.
   */
  pivotActive?: boolean;
  /** Runs when a person or a method turns the pivot on or off. */
  onPivotActiveChange?(isActive: boolean): void;
  /**
   * Turns the pivot off and takes its panel away. With `paginationMode="server"` and no
   * `dataSource`, the panel is also gone, because the table has only one page to count. Default false.
   */
  disablePivoting?: boolean;
  /**
   * Changes to the columns that the pivot makes, for example their width. Only the form with a
   * function can change `field`, because each column needs its own one.
   */
  pivotingColDef?:
    | PivotColumnOverrides
    | ((
        originalField: string,
        columnGroupPath: ReadonlyArray<string>,
      ) => PivotColumnOverrides | null);
  /**
   * Returns more fields for a column. Without it, a date column offers its year and quarter. With a
   * `dataSource`, a date column offers nothing more, because the server does not know those fields.
   */
  getPivotDerivedColumns?(
    column: ColumnState<Row>,
  ): ReadonlyArray<DataTableColumn<Row>> | null;
}

/** The part of the state about the pivot. */
export interface PivotingState {
  /** The fields of the pivot. It does not follow the `pivotModel` prop. */
  pivotModel: PivotModel;
  pivotActive: boolean;
}

/** The pivot part of `initialState`. */
export interface PivotingInitialState {
  /** `model` holds the fields of the pivot, and `active` turns it on. Default: no fields, and off. */
  pivoting?: { model?: PivotModel; active?: boolean };
}

/** The methods about the pivot. */
export interface PivotingApi {
  /** Returns the fields of the pivot, also while the pivot is not active. */
  getPivotModel(): PivotModel;
  /** Replaces the fields of the pivot. It does not turn the pivot on. */
  setPivotModel(model: PivotModel): void;
  /** Whether the table shows the pivot now. It is always false with `disablePivoting`. */
  isPivotActive(): boolean;
  /** Turns the pivot on or off. The table shows no pivot with `disablePivoting`. */
  setPivotActive(isActive: boolean): void;
  /** The columns of the app that a pivot can use, each one followed by the fields derived from it. */
  getPivotFields(): ReadonlyArray<ColumnState>;
}

/** The events about the pivot. */
export interface PivotingEvents {
  /** The fields of the pivot changed. */
  pivotModelChange: PivotModel;
  /** The pivot was turned on or off. */
  pivotActiveChange: boolean;
}
