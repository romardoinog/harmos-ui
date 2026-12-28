import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "pagination",
  title: "Pagination",
  group: "Sort, filter and page",
  order: 5,
  summary:
    "The table shows its rows in pages of 25. You can change the size of a page, fit it to the height, or load each page from a server. After a press on Previous or Next, a table without a `height` scrolls the page to its top, if that top is above the view.",
  api: ["DataTable"],
  props: [
    "pageSizeOptions",
    "paginationModel",
    "onPaginationModelChange",
    "initialState",
    "pagination",
    "autoPageSize",
    "paginationMode",
    "rowCount",
    "onRowCountChange",
    "paginationMeta",
    "onPaginationMetaChange",
    "estimatedRowCount",
    "hideFooter",
    "hideFooterPagination",
    "hideFooterRowCount",
  ],
  methods: [
    "setPage",
    "setPageSize",
    "setPaginationModel",
    "getPaginationModel",
    "setRowCount",
    "getRowCount",
    "setPaginationMeta",
    "getPaginationMeta",
  ],
  types: ["PaginationModel", "PaginationMeta"],
  examples: [
    {
      file: "Sizes",
      title: "The size of a page",
      text: "`pageSizeOptions` lists the sizes that a person can select, and -1 shows every row. `initialState` sets the first size. That size must be one of the options. Without it, a table starts with 25, or with the first option if 25 is not in the list. If the number of rows is known and fits the smallest option, the footer shows only that number. The page controls return when the rows need a second page. On a table that is narrower than 480 pixels, the range is a button that opens the list of sizes.",
    },
    {
      file: "FitHeight",
      title: "Fit the height",
      text: "With `autoPageSize`, a page has as many rows as fit into the `height` of the table. If you move the slider, the size of the page changes too.",
    },
    {
      file: "OwnControls",
      title: "Your own buttons",
      text: "Keep the page in your own state with `paginationModel` and `onPaginationModelChange`. `hideFooter` removes the buttons of the table. The first page has the number 0.",
    },
    {
      file: "ServerPages",
      title: "Pages from a server",
      text: 'With `paginationMode="server"`, `rows` holds only the current page, and `rowCount` is the number of all rows. The table knows only the current page. Thus, sort and filter on the server too, or disable both.',
    },
    {
      file: "UnknownCount",
      title: "Unknown number of rows",
      text: "If the server does not know the number, set `rowCount` to -1. `paginationMeta` tells if another page follows. The footer shows `estimatedRowCount` as an estimate.",
    },
    {
      file: "NoPages",
      title: "Without pages",
      text: "`pagination={false}` puts every row into one list. Set a `height`, so the rows scroll under the column titles. The table draws only the rows in view, and its footer shows the number of all rows.",
    },
  ],
} satisfies DataTableDoc;
