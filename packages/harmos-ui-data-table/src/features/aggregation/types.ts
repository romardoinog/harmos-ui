import { type ColumnType } from "../../types/column";
import { type RowId, type RowNode } from "../rows/types";

/** The name of the function per field, for example `{ total: "sum" }`. */
export type AggregationModel = Readonly<Record<string, string>>;

/** Shows a result in a row of totals below the rows, or in the row of the group. */
export type AggregationPosition = "footer" | "inline";

/** Turns the values of a column into one. */
export interface AggregationFunction<Row extends object = object> {
  /**
   * Returns the result for the values of a group. An `undefined` value is left out. Not needed with
   * a data source, where the server computes the result.
   */
  apply?(params: {
    values: ReadonlyArray<unknown>;
    field: string;
    groupId: RowId;
  }): unknown;
  /** Reads the value of a row. Without it, the value of the cell counts. */
  getCellValue?(params: { row: Row; field: string }): unknown;
  /** The name in the menu and beside the title. Default: a built-in text, or the function name. */
  label?: string;
  /** The column types that offer the function. Without it, all of them. */
  columnTypes?: ReadonlyArray<ColumnType>;
  /** Turns the result into the shown text. Without it, the column formats the result. */
  valueFormatter?(value: unknown): string;
  /** False if the result is not in the unit of the column, for example a count. Default true. */
  hasCellUnit?: boolean;
  /** Passes the values in the order of the sorted rows. Default false. */
  applySorting?: boolean;
}

/** The settings of a column about aggregation. */
export interface AggregationColumn {
  /** Whether a person can pick a function for the column. The model still counts. Default true. */
  aggregable?: boolean;
  /**
   * The names of the functions that a person can pick. Default: every function that fits the type of
   * the column.
   */
  availableAggregationFunctions?: ReadonlyArray<string>;
}

/** The props of a `DataTable` about aggregation. */
export interface AggregationProps<Row extends object = object> {
  /**
   * The function per field, if the app keeps it. Change it in `onAggregationModelChange`. An entry
   * with an unknown field or function shows nothing.
   */
  aggregationModel?: AggregationModel;
  /** Runs when a person or a method picks another function. */
  onAggregationModelChange?(model: AggregationModel): void;
  /**
   * Replaces the built-in `sum`, `avg`, `min`, `max`, `size`, `size(true)` and `size(false)`. A table
   * with a `dataSource` has no built-in ones, so name the functions of the server here.
   */
  aggregationFunctions?: Readonly<Record<string, AggregationFunction<Row>>>;
  /**
   * Which rows count: the ones that the filter leaves, or all of them. Default `filtered`. It has no
   * effect with a `dataSource`.
   */
  aggregationRowsScope?: "filtered" | "all";
  /**
   * Says where a group shows its results. The node is null for the whole table, and null as the
   * result shows none. Default: `inline` for a group, and `footer` for the whole table. An active
   * pivot ignores it.
   */
  getAggregationPosition?(node: RowNode | null): AggregationPosition | null;
  /** Turns the aggregation off. An active pivot still computes its values. Default false. */
  disableAggregation?: boolean;
}

/** The part of the state about aggregation. */
export interface AggregationState {
  /** The function per field. It does not follow the `aggregationModel` prop. */
  aggregationModel: AggregationModel;
}

/** The aggregation part of `initialState`. */
export interface AggregationInitialState {
  /** `model` holds the name of the aggregation function per field. Default: no aggregation. */
  aggregation?: { model?: AggregationModel };
}

/** The result of one group in one column. */
export interface AggregationResult {
  value: unknown;
  functionName: string;
  /** The shown text. */
  formattedValue: string;
  /** Whether the result is in the unit of the column. */
  hasCellUnit: boolean;
}

/** The results by group id, then by field. `ROOT_ROW_ID` has the ones of the whole table. */
export type AggregationLookup = ReadonlyMap<
  RowId,
  Readonly<Record<string, AggregationResult>>
>;

/** The methods about aggregation. */
export interface AggregationApi {
  /** Returns the function per field. While a pivot is active, these are the ones of the pivot. */
  getAggregationModel(): AggregationModel;
  /** Replaces the whole model. While a pivot is active, the new model counts after the pivot ends. */
  setAggregationModel(model: AggregationModel): void;
}

/** The events about aggregation. */
export interface AggregationEvents {
  /** A person or a method picked another function. */
  aggregationModelChange: AggregationModel;
}
