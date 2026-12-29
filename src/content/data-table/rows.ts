import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "rows",
  title: "Rows",
  group: "Rows",
  order: 1,
  summary:
    "Pass the data in `rows`, with a unique id for each row. To change a few rows of a large or a live table, call `updateRows`. Do not pass a new array.",
  api: ["DataTable", "useDataTableApiRef"],
  props: [
    "rows",
    "getRowId",
    "apiRef",
    "throttleRowsMs",
    "loading",
    "loadingVariant",
    "loadingVariantWithoutRows",
    "loadingRowCount",
  ],
  methods: [
    "updateRows",
    "setRows",
    "setLoading",
    "getRow",
    "getRowId",
    "getRowModels",
    "getAllRowIds",
    "getRowsCount",
    "getRowNode",
  ],
  types: ["RowId", "RowUpdate", "RowReplacement", "LoadingVariant", "RowNode"],
  examples: [
    {
      file: "Ids",
      title: "The id of a row",
      text: "The table reads the id from `row.id`. If your data has another key, return it from `getRowId`. The id is a text or a number, and no two rows share it. `getRowId` also reads the parts of rows that you pass to `updateRows`.",
    },
    {
      file: "UpdateRows",
      title: "Add, change and delete rows",
      text: "Create a ref with `useDataTableApiRef`. Pass the ref to `apiRef`. `updateRows` finds a row by its id and changes only the given fields. An unknown id adds a row, and `_action` deletes one.",
    },
    {
      file: "SetRows",
      title: "Replace every row",
      text: "`setRows` replaces all rows, and `setLoading` shows that the table waits for new rows. The table keeps these rows until the `rows` prop gets a new array.",
    },
    {
      file: "LivePrices",
      title: "Fast updates",
      text: "With `throttleRowsMs`, the table collects the updates and applies them once per interval. Here a price arrives every 50 milliseconds, and the table draws twice per second.",
    },
    {
      file: "Loading",
      title: "While rows load",
      text: "Set `loading` during a request. `loadingVariant` sets what a person sees on top of the old rows. A table without rows uses `loadingVariantWithoutRows`, which shows 10 grey rows by default. In a table without a `height`, set `loadingRowCount` to the number of rows that usually arrive, so the page does not move.",
    },
  ],
} satisfies DataTableDoc;
