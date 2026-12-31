import { getAggregationInitialState } from "../../features/aggregation/create-aggregation";
import { getColumnsInitialState } from "../../features/columns/create-columns";
import { getComputedColumnsInitialState } from "../../features/computed-columns/create-computed-columns";
import { getDataSourceInitialState } from "../../features/data-source/create-data-source";
import { getEditingInitialState } from "../../features/editing/create-editing";
import { getFilteringInitialState } from "../../features/filtering/create-filtering";
import { getFocusInitialState } from "../../features/focus/create-focus";
import { getFormulasInitialState } from "../../features/formulas/create-formulas";
import { getHistoryInitialState } from "../../features/history/create-history";
import { getPaginationInitialState } from "../../features/pagination/create-pagination";
import { getPivotingInitialState } from "../../features/pivoting/create-pivoting";
import { getRowLayoutInitialState } from "../../features/row-layout/create-row-layout";
import { getRowsInitialState } from "../../features/rows/create-rows";
import { getSelectionInitialState } from "../../features/selection/create-selection";
import { getSortingInitialState } from "../../features/sorting/create-sorting";
import { getTreeInitialState } from "../../features/tree/create-tree";
import { type DataTableState } from "../../types/state";
import { type InitialStateInput } from "../table";

/** Joins the start state of each feature. A missing key is a type error here. */
export default function getInitialState(
  input: InitialStateInput,
): DataTableState {
  return {
    ...getRowsInitialState(input),
    ...getColumnsInitialState(input),
    ...getSortingInitialState(input),
    ...getFilteringInitialState(input),
    ...getPaginationInitialState(input),
    ...getRowLayoutInitialState(input),
    ...getSelectionInitialState(input),
    ...getEditingInitialState(input),
    ...getTreeInitialState(input),
    ...getAggregationInitialState(input),
    ...getPivotingInitialState(input),
    ...getDataSourceInitialState(input),
    ...getHistoryInitialState(input),
    ...getComputedColumnsInitialState(input),
    ...getFormulasInitialState(input),
    ...getFocusInitialState(input),
    openPanel: input.initialState.openPanel ?? null,
  };
}
