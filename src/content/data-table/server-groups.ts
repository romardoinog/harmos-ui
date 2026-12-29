import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "server-groups",
  title: "Groups from a server",
  group: "Server data",
  order: 3,
  summary:
    "A data source can load a tree, groups, sums and a pivot table. If a person opens a group, the table asks for its rows. If there are too many rows to group in the browser, use a data source.",
  api: ["DataTable"],
  props: [
    "dataSource",
    "loadingRowCount",
    "treeData",
    "rowGroupingModel",
    "onRowGroupingModelChange",
    "initialState",
    "groupingColDef",
    "defaultGroupingExpansionDepth",
    "isGroupExpandedByDefault",
    "aggregationFunctions",
    "aggregationModel",
    "onAggregationModelChange",
    "getAggregationPosition",
    "pivotModel",
    "pivotActive",
    "pivotingColDef",
  ],
  columnOptions: ["groupable", "aggregable", "pivotable"],
  methods: [
    "dataSource.fetchRows",
    "dataSource.editRow",
    "dataSource.clearCache",
    "setRowChildrenExpansion",
    "isRowExpanded",
  ],
  types: [
    "DataSource",
    "GetRowsParams",
    "GetRowsResponse",
    "ServerPivotColumn",
    "AggregationFunction",
    "GroupingColumn",
  ],
  examples: [
    {
      file: "Tree",
      title: "A tree",
      text: "Set `treeData`. `getChildrenCount` says if a row can open, and `getGroupKey` gives the name of the row. `getRows` gets the names of the open rows in `groupKeys`. Return the rows directly under them.",
    },
    {
      file: "Groups",
      title: "Row groups",
      text: "The table sends the grouped columns in `groupFields` and the open groups in `groupKeys`. Return one row per group, and the data rows below the last group. Give each group row its own `id`.",
    },
    {
      file: "Totals",
      title: "Sums from the server",
      text: "Name the functions of your server in `aggregationFunctions`. Without this prop, the table shows no sums from a server. `getAggregatedValue` reads the sum of a group. `aggregateRow` holds the sums of the last row.",
    },
    {
      file: "LoadAgain",
      title: "Load one group again",
      text: "To load only one group again, call `fetchRows` with the id of the group. `skipCache` asks the server and not the cache. `defaultGroupingExpansionDepth` opens the groups at the start.",
    },
    {
      file: "Pivot",
      title: "A pivot table",
      text: "While a pivot is active, `getRows` gets its fields in `pivotModel`. Return the column groups in `pivotColumns` and one row per line of the pivot. `pivotingColDef` sets the field of each column, so the table finds the values in your rows.",
    },
  ],
} satisfies DataTableDoc;
