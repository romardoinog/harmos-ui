import { type ComponentType, type ReactNode } from "react";

import { type DataTableApi } from "../../types/api";
import { type ColumnState } from "../../types/column";
import { type RowId } from "../rows/types";

/** With `and`, a row must pass every rule. With `or`, one is enough. */
export type LogicOperator = "and" | "or";

/** One rule, for example `{ field: "age", operator: ">", value: 18 }`. */
export interface FilterItem {
  /** Needed as soon as there is more than one rule. */
  id?: string | number;
  /** The column that the rule checks. */
  field: string;
  /** The `value` of an operator of the column, for example `contains`. */
  operator: string;
  /**
   * What a cell is compared with; without it, a rule filters nothing if its operator needs one.
   * A typed value of a `date` column is `YYYY-MM-DD`, a day with no time zone, and one of a
   * `dateTime` column is a UTC ISO text, for example `2026-12-30T16:00:00.000Z`.
   */
  value?: unknown;
}

/** Every filter of a table. */
export interface FilterModel {
  /** The rules of the filter panel, the header filters and the methods. */
  items: ReadonlyArray<FilterItem>;
  /** How the rules work together. Default `and`. */
  logicOperator?: LogicOperator;
  /** The words of the search box. */
  quickFilterValues?: ReadonlyArray<unknown>;
  /** How the words of the search box work together. Default `and`. */
  quickFilterLogicOperator?: LogicOperator;
  /**
   * Leaves the hidden columns out of the search. The search still finds the names of the groups,
   * because they show without their column. Default true.
   */
  quickFilterExcludeHiddenColumns?: boolean;
}

/** Says if a cell passes a rule. */
export type CellFilter<Row extends object = object> = (
  value: unknown,
  row: Row,
  column: ColumnState<Row>,
  api: DataTableApi<Row>,
) => boolean;

/** The props of the field where a person types the value of a rule. */
export interface FilterInputProps {
  /** The rule now. */
  item: FilterItem;
  /** Call it with the whole rule and its new value. */
  applyValue: (item: FilterItem) => void;
  column: ColumnState;
  /** Set in a header filter, where the field has no visible label. */
  isHeaderFilter?: boolean;
  disabled?: boolean;
}

/** One way to compare a cell with a value. */
export interface FilterOperator<Row extends object = object> {
  /** The name that a rule holds in `operator`. */
  value: string;
  /** The shown name. Default: the built-in text of `value`, or `value` itself. */
  label?: string;
  /** The short name in a header filter, for example `>`. */
  headerLabel?: string;
  /** Returns null if the rule is not complete. It then filters nothing. */
  getApplyFilterFn(
    item: FilterItem,
    column: ColumnState<Row>,
  ): CellFilter<Row> | null;
  /** Without it, the operator takes no value, for example `isEmpty`. */
  InputComponent?: ComponentType<FilterInputProps>;
  /** Turns the value into a text for the tooltip of the filter button. */
  getValueAsString?(value: unknown): string;
  /** Whether the operator needs a value. False also clears the value of a rule. Default true. */
  requiresFilterValue?: boolean;
}

/** An operator of `FILTER_OPERATORS`. It reads only the value, so it fits a column of every row type. */
export interface BuiltInFilterOperator
  extends Omit<FilterOperator, "getApplyFilterFn"> {
  /**
   * Returns the function that says if a value passes the rule. Null if the rule is not complete. It
   * then filters nothing.
   */
  getApplyFilterFn(item: FilterItem): ((value: unknown) => boolean) | null;
}

/** The settings of a column about the filter and the search. */
export interface FilteringColumn<Row extends object = object> {
  /** Whether a person can filter the column. A rule of the model still counts. Default true. */
  filterable?: boolean;
  /**
   * Replaces the operators of the column type. Spread the ones of `FILTER_OPERATORS` to keep them.
   */
  filterOperators?: ReadonlyArray<FilterOperator<Row>>;
  /**
   * Returns the check of the search box for one word. Null leaves the column out. Without it, the
   * search leaves out dates, booleans and actions, and a number must match as a whole.
   */
  getApplyQuickFilterFn?(value: unknown): CellFilter<Row> | null;
  /** Replaces the field in the header filter row. Null leaves the cell empty. */
  renderHeaderFilter?(params: {
    field: string;
    colDef: ColumnState<Row>;
    api: DataTableApi<Row>;
  }): ReactNode;
}

/** The props of a `DataTable` about the filter and the search. */
export interface FilteringProps {
  /**
   * The rules and the words of the search, if the app keeps them. Change them in
   * `onFilterModelChange`.
   */
  filterModel?: FilterModel;
  /** Runs when a person or a method changes the filter or the search. */
  onFilterModelChange?(model: FilterModel): void;
  /** With `server`, the app filters the rows. A `dataSource` always filters them. Default `client`. */
  filterMode?: "client" | "server";
  /**
   * Takes the filter panel and the filter item of the column menu away. The fields of
   * `headerFilters` and the search stay. Default false.
   */
  disableColumnFilter?: boolean;
  /** Allows only one rule at a time. A new rule replaces the old one. Default false. */
  disableMultipleColumnsFiltering?: boolean;
  /** The wait after the last key, in milliseconds. Default 150. */
  filterDebounceMs?: number;
  /** Finds "José" with "jose". Default false. */
  ignoreDiacritics?: boolean;
  /**
   * Adds a row of filter fields under the column titles. Cards leave the row out if no shown column
   * has a filter. Default false.
   */
  headerFilters?: boolean;
  /** In pixels, before the density. Default: `columnHeaderHeight`. */
  headerFilterHeight?: number;
}

/** The part of the state about the filter. */
export interface FilteringState {
  /** The filter rules and the words of the search. It does not follow the `filterModel` prop. */
  filterModel: FilterModel;
}

/** The filter part of `initialState`. */
export interface FilteringInitialState {
  /** `filterModel` holds the filter rules and the words of the search. Default: no filter. */
  filter?: { filterModel?: FilterModel };
}

/**
 * The result of a filter. Null means that the filter hides nothing. A parent is in the set if one
 * of its descendants passes.
 */
export type FilteredRowIds = ReadonlySet<RowId> | null;

/** The methods about the filter. Each change of the filter opens the first page. */
export interface FilteringApi {
  /** Returns the rules and the words of the search. */
  getFilterModel(): FilterModel;
  /**
   * Replaces the rules and the words of the search. With `disableMultipleColumnsFiltering`, only the
   * first rule stays.
   */
  setFilterModel(model: FilterModel): void;
  /** Adds a rule, or changes the one with the same id. */
  upsertFilterItem(item: FilterItem): void;
  /**
   * Adds or changes several rules in one step. With `disableMultipleColumnsFiltering`, only the last
   * one stays.
   */
  upsertFilterItems(items: ReadonlyArray<FilterItem>): void;
  /** Removes the rule with the same id. It does nothing if no rule has it. */
  deleteFilterItem(item: FilterItem): void;
  /** Sets how the rules work together. It does not change the search. */
  setFilterLogicOperator(operator: LogicOperator): void;
  /** Sets the words of the search. An empty list ends the search. */
  setQuickFilterValues(values: ReadonlyArray<unknown>): void;
  /**
   * Returns the rows that a filter would leave, without using it. It returns null with
   * `filterMode="server"` or a `dataSource`, because the table then has not every row.
   */
  getFilterState(model: FilterModel): FilteredRowIds;
  /** The operators of a column: its own ones, or the ones of its type. Empty for an unknown field. */
  getFilterOperators(field: string): ReadonlyArray<FilterOperator>;
  /**
   * Opens the filter panel. With a field, the panel also gets an empty rule for that column, unless
   * it has a rule already or `filterable` is false.
   */
  showFilterPanel(field?: string): void;
  /** Closes the filter panel. It does nothing if another panel is open. */
  hideFilterPanel(): void;
}

/** The events about the filter. */
export interface FilteringEvents {
  /** The rules or the words of the search changed. */
  filterModelChange: FilterModel;
}
