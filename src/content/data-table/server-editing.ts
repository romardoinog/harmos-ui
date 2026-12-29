import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "server-editing",
  title: "Editing on a server",
  group: "Server data",
  order: 4,
  summary:
    "A data source can also save. Add `updateRow` to it, and the table sends each edit to your server. If the table has no data source, use `processRowUpdate`.",
  api: ["DataTable"],
  props: [
    "dataSource",
    "loadingRowCount",
    "onDataSourceError",
    "editMode",
    "isCellEditable",
    "onProcessRowUpdateError",
  ],
  columnOptions: [
    "editable",
    "valueParser",
    "valueSetter",
    "preProcessEditCellProps",
  ],
  methods: [
    "dataSource.fetchRows",
    "dataSource.editRow",
    "dataSource.clearCache",
    "saveCellValues",
  ],
  types: ["DataSource", "DataSourceError", "RowReplacement"],
  examples: [
    {
      file: "Cells",
      title: "Save a cell",
      text: "Double-click a cell. Change the value. Press Enter. `updateRow` gets the changed row and returns the saved row. The table shows the returned row, here with a new time.",
    },
    {
      file: "RefusedSave",
      title: "A save that fails",
      text: 'If `updateRow` throws an error, the cell stays open with the typed value. `onDataSourceError` gets the error with the type `"updateRow"`. To see this, enter 20 nights.',
    },
    {
      file: "WholeRow",
      title: "Save a whole row",
      text: 'With `editMode="row"`, a double-click opens every editable cell of the row. The Enter key saves all changes in one request.',
    },
    {
      file: "FromCode",
      title: "Save from a button",
      text: "`saveCellValues` changes a row without the edit mode and saves it through `updateRow`. If the save fails, it rejects, so the button can offer a new try.",
    },
  ],
} satisfies DataTableDoc;
