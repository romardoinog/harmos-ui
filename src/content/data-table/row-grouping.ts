import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "row-grouping",
  title: "Row grouping",
  group: "Grouping and analysis",
  order: 1,
  summary:
    "Row grouping puts the rows with the same value under one row that a person opens and closes. For a list that has natural groups, such as orders by status, use row grouping.",
  api: ["DataTable"],
  props: [
    "rowGroupingModel",
    "onRowGroupingModelChange",
    "groupingColDef",
    "rowGroupingColumnMode",
    "defaultGroupingExpansionDepth",
    "isGroupExpandedByDefault",
    "disableChildrenFiltering",
    "disableChildrenSorting",
    "disableRowGrouping",
  ],
  columnOptions: ["groupable", "groupingValueGetter", "groupingValueSetter"],
  methods: [
    "isRowExpanded",
    "setRowChildrenExpansion",
    "expandAllRows",
    "collapseAllRows",
    "getRowGroupChildren",
    "getRowGroupingModel",
    "setRowGroupingModel",
    "addRowGroupingCriteria",
    "removeRowGroupingCriteria",
    "setRowGroupingCriteriaIndex",
  ],
  types: ["RowGroupingModel", "GroupingColumn", "RowGroupingKey", "RowNode"],
  examples: [
    {
      file: "OneLevel",
      title: "Group by one column",
      text: "Name the field in `rowGrouping` of `initialState`. The table adds a column with the groups, and the number of rows behind each name. The grouped column stays in the table, so hide it with `columnVisibilityModel`. On a narrow screen, the card of a group shows only the columns with a value. The card of a row does not show the empty column of the groups.",
    },
    {
      file: "SeveralLevels",
      title: "Groups inside groups",
      text: "The first field of the model makes the outer groups. `defaultGroupingExpansionDepth` sets how many levels are open at the start, and `-1` opens all of them. `leafField` in `groupingColDef` shows the name of each row in the same column.",
    },
    {
      file: "ColumnPerLevel",
      title: "One column per level",
      text: 'Set `rowGroupingColumnMode="multiple"`. Each level then has its own column with its own title.',
    },
    {
      file: "OwnGroups",
      title: "Your own groups",
      text: "`groupingValueGetter` returns the name of the group for a row, here the month of a date. The cells still show the full date. A row without a name stays outside the groups.",
    },
    {
      file: "ChooseGroups",
      title: "Let a person choose the groups",
      text: "The menu of each column has the item “Group by”. To remove it from one column, use `groupable: false`. To remove it from all columns, use `disableRowGrouping`. Here, two buttons also set the groups through `rowGroupingModel`.",
    },
    {
      file: "OpenAndClose",
      title: "Open and close groups",
      text: "`isGroupExpandedByDefault` selects the groups that are open at the start, here the late orders. `expandAllRows` and `collapseAllRows` change all groups at once. For one group, use `setRowChildrenExpansion`.",
    },
  ],
} satisfies DataTableDoc;
