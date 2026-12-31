import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "column-visibility",
  title: "Column visibility",
  group: "Columns",
  order: 4,
  summary:
    "A person can hide a column and show it again. Hide the less important columns at the start, so that the table stays easy to read.",
  api: ["DataTable"],
  props: [
    "columnVisibilityModel",
    "onColumnVisibilityModelChange",
    "disableColumnSelector",
    "initialState",
  ],
  columnOptions: ["hideable"],
  methods: [
    "setColumnVisibility",
    "setColumnVisibilityModel",
    "getVisibleColumns",
    "showPanel",
    "hidePanel",
  ],
  types: ["ColumnVisibilityModel", "ColumnsInitialState"],
  examples: [
    {
      file: "HiddenAtStart",
      title: "Hidden at the start",
      text: "To hide a column at the start, set its field to `false` in `initialState`. The `Columns` button in the toolbar opens a dropdown with a checkbox for each column.",
    },
    {
      file: "AlwaysShown",
      title: "A column that always shows",
      text: "With `hideable: false`, a person cannot hide the column. Its checkbox in the dropdown is disabled, and its menu has no `Hide column`.",
    },
    {
      file: "Controlled",
      title: "Visibility from the app",
      text: "To control the visibility from the app, pass `columnVisibilityModel`. Store each new model of `onColumnVisibilityModelChange`. If you do not, the dropdown and the column menu have no effect.",
    },
    {
      file: "OpenPanel",
      title: "Open the dropdown with your own button",
      text: 'To open the dropdown, call `showPanel("columns")` through `apiRef`. The table needs no toolbar for it. Without a toolbar button, the dropdown opens at the button that called `showPanel`. To remove the dropdown, set `disableColumnSelector`.',
    },
  ],
} satisfies DataTableDoc;
