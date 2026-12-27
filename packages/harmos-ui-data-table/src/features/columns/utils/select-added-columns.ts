import createSelector from "../../../core/create-selector";
import { CHECK_FIELD, DETAIL_FIELD, REORDER_FIELD } from "../../../core/fields";
import { type Table } from "../../../core/table";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableColumn } from "../../../types/column";
import hasCheckboxSelection from "../../selection/utils/has-checkbox-selection";
import getGroupingColumns from "./get-grouping-columns";

// A column with one control in each row. It holds no data, so nothing can be done with it.
const CONTROL_DEFAULTS = {
  type: "custom",
  headerName: "",
  width: 50,
  align: "center",
  headerAlign: "center",
  aggregable: false,
  disableColumnMenu: true,
  disableExport: true,
  disableReorder: true,
  editable: false,
  filterable: false,
  groupable: false,
  hideable: false,
  pivotable: false,
  resizable: false,
  sortable: false,
} as const satisfies Partial<DataTableColumn>;

const REORDER_COLUMN = { ...CONTROL_DEFAULTS, field: REORDER_FIELD };
const CHECK_COLUMN = { ...CONTROL_DEFAULTS, field: CHECK_FIELD };
const DETAIL_COLUMN = { ...CONTROL_DEFAULTS, field: DETAIL_FIELD };
const NO_COLUMNS: ReadonlyArray<DataTableColumn> = [];

const selectGroupingColumns = createSelector(
  (table: Table) => {
    const props = table.store.getProps();
    const { groupingColDef, treeData, rowGroupingColumnMode } = props;
    const isPivotActive = table.api.isPivotActive();
    return {
      isTreeData: treeData === true && !isPivotActive,
      fields: table.api.getRowGroupingModel(),
      columnMode: rowGroupingColumnMode,
      groupingColDef: isPivotActive ? undefined : groupingColDef,
      defaultTitle: props.localeText?.groupColumn ?? ROWS_LABELS.groupColumn,
      // A pivot shows other columns, but its groups come from the ones of the app.
      sourceColumns: isPivotActive
        ? props.columns
        : table.selectors.sourceColumns(),
    };
  },
  ({ isTreeData, ...input }) => {
    if (isTreeData) return getGroupingColumns({ ...input, fields: [] });
    return input.fields.length > 0 ? getGroupingColumns(input) : NO_COLUMNS;
  },
);

/** Returns the columns that the table adds for its features, in the order that they show. */
const selectAddedColumns = createSelector(
  (table: Table) => {
    const props = table.store.getProps();
    return {
      hasReorder: props.rowReordering === true,
      hasCheck: hasCheckboxSelection(props),
      hasDetail: props.getDetailPanelContent != null,
      groupingColumns: selectGroupingColumns(table),
    };
  },
  ({ hasReorder, hasCheck, hasDetail, groupingColumns }) => {
    const columns: Array<DataTableColumn> = [];
    if (hasReorder) columns.push(REORDER_COLUMN);
    if (hasCheck) columns.push(CHECK_COLUMN);
    if (hasDetail) columns.push(DETAIL_COLUMN);
    columns.push(...groupingColumns);
    return columns;
  },
);

export default selectAddedColumns;
