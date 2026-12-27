import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "row-selection",
  title: "Row selection",
  group: "Selection",
  order: 1,
  summary:
    "A person selects rows to do something with them, for example to delete or export them. By default, a click on a row selects it. For a table without a selection, set `rowSelection={false}`.",
  api: ["DataTable"],
  props: [
    "rowSelection",
    "checkboxSelection",
    "rowSelectionModel",
    "onRowSelectionModelChange",
    "isRowSelectable",
    "disableMultipleRowSelection",
    "disableRowSelectionOnClick",
    "checkboxSelectionVisibleOnly",
    "disableRowSelectionExcludeModel",
    "rowSelectionPropagation",
    "keepNonExistentRowsSelected",
    "hideFooterSelectedRowCount",
  ],
  methods: [
    "getSelectedRows",
    "getRowSelectionModel",
    "setRowSelectionModel",
    "selectRow",
    "selectRows",
    "selectRowRange",
    "isRowSelected",
    "isRowSelectable",
    "getPropagatedRowSelectionModel",
  ],
  types: ["RowSelectionModel", "RowSelectionPropagation"],
  examples: [
    {
      file: "Basic",
      title: "Select with a click",
      text: "Click a row to select it. To add a row, hold Ctrl or Cmd and click it. To select every row up to the clicked row, hold Shift and click. The footer shows the number of selected rows.",
    },
    {
      file: "Checkboxes",
      title: "Checkboxes and an action",
      text: "`checkboxSelection` adds a checkbox to each row, and one in the column title for all rows. With `disableRowSelectionOnClick`, a click on a row does not select it. When a person starts the action, read the rows with `getSelectedRows`.",
    },
    {
      file: "Controlled",
      title: "Selection in the state of the app",
      text: 'Pass `rowSelectionModel` and store each change. The checkbox in the column title gives a model of the type "exclude": every row is selected, except the rows in `ids`.',
    },
    {
      file: "SelectableRows",
      title: "Only some rows",
      text: "If a person must not select a row, return false from `isRowSelectable`. The checkbox of that row is disabled, and the checkbox in the column title ignores it.",
    },
    {
      file: "SingleRow",
      title: "One row",
      text: "With `disableMultipleRowSelection`, a new row replaces the previous one. Use it to show details beside or below the table.",
    },
    {
      file: "Groups",
      title: "Groups",
      text: "A checkbox on a group selects its rows. If all rows of a group are selected, the group is selected too. To disable each direction, use `parents` and `descendants` in `rowSelectionPropagation`.",
    },
  ],
} satisfies DataTableDoc;
