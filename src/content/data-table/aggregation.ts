import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "aggregation",
  title: "Aggregation",
  group: "Grouping and analysis",
  order: 3,
  summary:
    "Aggregation calculates one value from the values of a column, for example a sum or an average. Use it to show a total for the table, or for each group of rows.",
  api: ["DataTable"],
  props: [
    "aggregationModel",
    "onAggregationModelChange",
    "aggregationFunctions",
    "aggregationRowsScope",
    "getAggregationPosition",
    "disableAggregation",
  ],
  columnOptions: ["aggregable", "availableAggregationFunctions"],
  methods: ["getAggregationModel", "setAggregationModel"],
  types: ["AggregationModel", "AggregationFunction", "AggregationPosition"],
  examples: [
    {
      file: "Total",
      title: "A total row",
      text: "Set each field in `aggregation` of `initialState` to the name of a function. The last row shows the results in the format of their column. The built-in functions are `sum`, `avg`, `min`, `max`, `size`, `size(true)` and `size(false)`.",
    },
    {
      file: "GroupTotals",
      title: "Totals of groups",
      text: '`getAggregationPosition` sets the position of a result. Return `"inline"` for the row of the group, `"footer"` for an extra row below, and null for no result. For the whole table, the function gets null.',
    },
    {
      file: "ChooseFunction",
      title: "Let a person choose",
      text: "Open the menu of a column to select a function. `availableAggregationFunctions` limits the choice, and `aggregable: false` removes it. Use `aggregationModel` with `onAggregationModelChange` to keep the choice in your state.",
    },
    {
      file: "OwnFunction",
      title: "Your own function",
      text: "`apply` gets the values of the column and returns one value. `aggregationFunctions` replaces the built-in functions. To keep them, spread `AGGREGATION_FUNCTIONS`. If the result is not in the unit of the column, such as a count, set `hasCellUnit: false`.",
    },
    {
      file: "AllRows",
      title: "Filtered rows or all rows",
      text: 'A result counts only the rows that match the filter. To count the hidden rows too, set `aggregationRowsScope="all"`. If the switch is on, the sum also counts the hidden rows, but the table does not show them.',
    },
  ],
} satisfies DataTableDoc;
