import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "filtering",
  title: "Filtering",
  group: "Sort, filter and page",
  order: 2,
  summary:
    "A filter hides the rows that do not match its rules. A person sets the rules in the filter dropdown, and your code can set them too. To find a word in any column, use the search box.",
  api: ["DataTable", "FilterPanelTrigger"],
  props: [
    "filterModel",
    "onFilterModelChange",
    "initialState",
    "filterMode",
    "loadingRowCount",
    "disableColumnFilter",
    "disableMultipleColumnsFiltering",
    "filterDebounceMs",
    "ignoreDiacritics",
  ],
  columnOptions: ["filterable", "filterOperators", "type", "valueOptions"],
  methods: [
    "showFilterPanel",
    "hideFilterPanel",
    "setFilterModel",
    "getFilterModel",
    "upsertFilterItem",
    "upsertFilterItems",
    "deleteFilterItem",
    "setFilterLogicOperator",
    "getFilterState",
    "getFilterOperators",
  ],
  types: [
    "FilterModel",
    "FilterItem",
    "FilterOperator",
    "BuiltInFilterOperator",
    "FilterInputProps",
    "CellFilter",
    "LogicOperator",
    "FilteredRowIds",
  ],
  examples: [
    {
      file: "Panel",
      title: "The filter dropdown",
      text: "`showToolbar` adds the button that opens the filter dropdown. The `type` of a column decides its operators and its field. This table starts with one rule from `initialState`, and the button shows the number of rules. While a filter or the search is active, the toolbar says how many rows are left, for example `2 filters · 14 of 240 rows`.",
    },
    {
      file: "SeveralRules",
      title: "Several rules",
      text: 'Give each rule its own `id`. With `logicOperator: "or"`, a row must match one of the rules. Without it, a row must match all of them. A person can change this in the dropdown.',
    },
    {
      file: "PickOperators",
      title: "Choose some operators",
      text: "`filterOperators` replaces the operators of a column. `FILTER_OPERATORS` has the operators of the table for each column type. Filter this list to keep some operators, or spread it to add your own. A new rule starts with the first operator. Here, Title has two operators, and Copies has one more.",
    },
    {
      file: "OwnOperator",
      title: "Your own operators",
      text: "A column can also have only your own operators. `getApplyFilterFn` returns the check of a cell, which also gets the row. If the operator needs no value, set `requiresFilterValue: false`.",
    },
    {
      file: "OwnField",
      title: "Your own field",
      text: "`InputComponent` draws the field for the value of a rule. Call `applyValue` with the changed rule. `getValueAsString` writes the value in the tooltip of the filter button.",
    },
    {
      file: "Controlled",
      title: "Filter from outside",
      text: "Keep the rules in your own state with `filterModel` and `onFilterModelChange`. Here, the buttons above the table and the filter dropdown change the same rules.",
    },
    {
      file: "ServerFilter",
      title: "Filter on a server",
      text: 'With `filterMode="server"`, the table shows the rows that you pass. `onFilterModelChange` sends you each change, also a rule without a value. If the server also sorts and pages, use a data source.',
    },
  ],
} satisfies DataTableDoc;
