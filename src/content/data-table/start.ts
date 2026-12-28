import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "start",
  title: "First table",
  group: "Start",
  order: 1,
  summary:
    "The Harmos UI data table sorts, searches, filters, pages and selects without extra code. It is a separate package. On a narrow screen, each row is a card. For a plain table, use `Table`.",
  api: ["DataTable"],
  props: [
    "label",
    "rows",
    "columns",
    "showToolbar",
    "toolbarActions",
    "checkboxSelection",
    "loading",
    "localeText",
    "hideFooter",
  ],
  columnOptions: [
    "field",
    "headerName",
    "type",
    "width",
    "valueFormatter",
    "renderCell",
  ],
  examples: [
    {
      file: "Basic",
      title: "Rows and columns",
      text: "Give each column a `field`, each row an `id`, and the table a `label`. A click on a column title sorts the rows. Keep the columns and the rows outside the component.",
    },
    {
      file: "Toolbar",
      title: "Toolbar and selection",
      text: "`showToolbar` adds the search button and the buttons for columns, filters, sorting and export. `checkboxSelection` adds a checkbox to each row. The `Assign` button shows how many rows a person selected.",
    },
    {
      file: "CustomCells",
      title: "Your own cells",
      text: "`valueFormatter` changes the text, and the search finds that text. `renderCell` receives the `row` and the `value`, and returns any component. The sort still uses the value.",
    },
    {
      file: "ServerMode",
      title: "Rows from a server",
      text: 'Set `paginationMode`, `sortingMode` and `filterMode` to `"server"`. The table shows `rows` as they are, and each callback tells the app what a person chose. `rowCount` is the number of rows on the server.',
    },
    {
      file: "States",
      title: "Loading and empty",
      text: "`loading` shows that the table waits for the rows. An empty table shows a picture with a text below it, and a screen reader also reads the text. `localeText` changes this text and the other texts of the table.",
    },
  ],
} satisfies DataTableDoc;
