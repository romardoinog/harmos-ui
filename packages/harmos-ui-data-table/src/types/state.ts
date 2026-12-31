import {
  type AggregationInitialState,
  type AggregationState,
} from "../features/aggregation/types";
import {
  type ColumnsInitialState,
  type ColumnsState,
} from "../features/columns/types";
import {
  type ComputedColumnsInitialState,
  type ComputedColumnsState,
} from "../features/computed-columns/types";
import { type DataSourceState } from "../features/data-source/types";
import { type EditingState } from "../features/editing/types";
import {
  type FilteringInitialState,
  type FilteringState,
} from "../features/filtering/types";
import { type FocusState } from "../features/focus/types";
import { type FormulasState } from "../features/formulas/types";
import { type HistoryState } from "../features/history/types";
import {
  type PaginationInitialState,
  type PaginationState,
} from "../features/pagination/types";
import {
  type PivotingInitialState,
  type PivotingState,
} from "../features/pivoting/types";
import {
  type RowLayoutInitialState,
  type RowLayoutState,
} from "../features/row-layout/types";
import { type RowsState } from "../features/rows/types";
import {
  type SelectionInitialState,
  type SelectionState,
} from "../features/selection/types";
import {
  type SortingInitialState,
  type SortingState,
} from "../features/sorting/types";
import { type TreeInitialState, type TreeState } from "../features/tree/types";

/** The panel of the toolbar that is open. */
export type PanelName = "columns" | "filters" | "pivot";

/** The part of the state about the open panel. */
export interface PanelState {
  /** Null if no panel is open. */
  openPanel: PanelName | null;
}

/** Everything that one table remembers. Each feature owns the keys of its own part. */
export interface DataTableState
  extends RowsState,
    ColumnsState,
    SortingState,
    FilteringState,
    PaginationState,
    RowLayoutState,
    SelectionState,
    EditingState,
    TreeState,
    AggregationState,
    PivotingState,
    DataSourceState,
    HistoryState,
    ComputedColumnsState,
    FormulasState,
    FocusState,
    PanelState {}

/** The state that a table starts with, and what `exportState` returns. It is safe to store as JSON. */
export interface DataTableInitialState
  extends ColumnsInitialState,
    SortingInitialState,
    FilteringInitialState,
    PaginationInitialState,
    RowLayoutInitialState,
    SelectionInitialState,
    TreeInitialState,
    AggregationInitialState,
    PivotingInitialState,
    ComputedColumnsInitialState {
  /** The panel that is open at the start. Default: none. */
  openPanel?: PanelName | null;
}
