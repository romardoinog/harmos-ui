import { type RowSelectionModel } from "../../features/selection/types";
import { type DataTableProps } from "../../types/props";
import {
  type DataTableInitialState,
  type DataTableState,
} from "../../types/state";

function getPagination(state: DataTableState, props: DataTableProps) {
  const rowCount = props.rowCount ?? state.rowCount;
  return {
    paginationModel: props.paginationModel ?? state.paginationModel,
    meta: props.paginationMeta ?? state.paginationMeta,
    ...(rowCount == null ? {} : { rowCount }),
  };
}

/**
 * Returns the state in the shape of `initialState`. The value of a controlled model is its prop.
 * The selected rows come on their own, because their prop can hold rows that nobody can select.
 */
export default function getExportedState(
  state: DataTableState,
  props: DataTableProps,
  { type, ids }: RowSelectionModel,
): Required<DataTableInitialState> {
  const expandedRowIds =
    props.detailPanelExpandedRowIds ?? state.detailPanelExpandedRowIds;
  return {
    columns: {
      columnVisibilityModel:
        props.columnVisibilityModel ?? state.columnVisibilityModel,
      orderedFields: state.columnOrder,
      widths: Object.fromEntries(state.columnWidths),
    },
    pinnedColumns: props.pinnedColumns ?? state.pinnedColumns,
    sorting: { sortModel: props.sortModel ?? state.sortModel },
    filter: { filterModel: props.filterModel ?? state.filterModel },
    pagination: getPagination(state, props),
    density: props.density ?? state.density,
    detailPanel: { expandedRowIds: [...expandedRowIds] },
    scroll: { top: state.scrollTop, start: state.scrollStart },
    rowSelection: { model: { type, ids: [...ids] } },
    rowGrouping: { model: props.rowGroupingModel ?? state.rowGroupingModel },
    aggregation: { model: props.aggregationModel ?? state.aggregationModel },
    pivoting: {
      model: props.pivotModel ?? state.pivotModel,
      active: props.pivotActive ?? state.pivotActive,
    },
    computedColumns: { model: props.computedColumns ?? state.computedColumns },
    openPanel: state.openPanel,
  };
}
