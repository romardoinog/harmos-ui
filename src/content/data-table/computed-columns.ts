import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "computed-columns",
  title: "Computed columns",
  group: "Editing",
  order: 7,
  summary:
    "One formula fills a whole column, and it reads the other cells of the same row. A person can add such a column. You do not need to change your code for it.",
  api: ["DataTable", "ComputedColumnsPanelTrigger"],
  examples: [
    {
      file: "FirstColumns",
      title: "Columns from a formula",
      text: 'Set the first columns in `initialState`. A formula can read another computed column, so the margin uses the profit. The button "Add computed column" in the toolbar opens a dropdown with the editor for a new column.',
    },
    {
      file: "Controlled",
      title: "Keep the columns in your state",
      text: "`computedColumns` and `onComputedColumnsChange` give the list to your app, for example to save it. If you add a column in the table, its column title shows below. The `Reset` button restores the first list.",
    },
    {
      file: "Locked",
      title: "Lock and style a column",
      text: "With `editable: false`, a person cannot change or delete the computed column. `computedColDef` returns more column options for it, here a `Chip` for each result.",
    },
    {
      file: "FromCode",
      title: "Add a column with your code",
      text: "`validateComputedColumn` lists the errors in a formula. `addComputedColumn` then adds the column. To see an error, type `=kilos / people`.",
    },
  ],
  props: [
    "computedColumns",
    "onComputedColumnsChange",
    "computedColDef",
    "disableComputedColumns",
    "formulaFunctions",
    "initialState",
  ],
  methods: [
    "getComputedColumns",
    "setComputedColumns",
    "addComputedColumn",
    "updateComputedColumn",
    "removeComputedColumn",
    "validateComputedColumn",
    "showComputedColumnEditor",
    "hideComputedColumnEditor",
  ],
  types: ["ComputedColumn", "ComputedColumnsModel", "ComputedColumnIssue"],
} satisfies DataTableDoc;
