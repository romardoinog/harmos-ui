import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "sorting",
  title: "Sorting",
  group: "Sort, filter and page",
  order: 1,
  summary:
    "A click on a column title sorts the rows. With `showToolbar`, the Sort button does the same from a menu, unless the table has a toolbar of your own. Cards have no column titles, so they also show the Sort button without a toolbar. If no visible column can be sorted, the button does not show. Use this page to set the first order, sort by several columns, or compare values in your own way.",
  api: ["DataTable"],
  props: [
    "sortModel",
    "onSortModelChange",
    "initialState",
    "sortingMode",
    "loadingRowCount",
    "sortingOrder",
    "multipleColumnsSortingMode",
    "disableMultipleColumnsSorting",
    "disableColumnSorting",
  ],
  columnOptions: [
    "sortable",
    "sortComparator",
    "getSortComparator",
    "sortingOrder",
    "hideSortIcons",
  ],
  methods: ["sortColumn", "setSortModel", "getSortModel", "getSortedRowIds"],
  types: ["SortModel", "SortItem", "SortDirection", "SortComparator"],
  examples: [
    {
      file: "Basic",
      title: "The first order",
      text: "`initialState` sets the first sort of the table. The `type` of a column sets how the table compares its values. If a column has `sortable: false`, a click on its column title does nothing.",
    },
    {
      file: "MultipleColumns",
      title: "Several columns",
      text: 'To sort by two columns, hold Shift, Ctrl or Cmd and click a second column title. A small number shows which column counts first. With `multipleColumnsSortingMode="always"`, as here, no key is necessary. If the table shows the Sort button, each column that you choose in its menu also joins the sort.',
    },
    {
      file: "SortingOrder",
      title: "What each click does",
      text: "`sortingOrder` lists the directions of the clicks, and `null` is the order of your rows. A column can have its own list. Here, the first click on Plays shows the largest number first.",
    },
    {
      file: "Comparator",
      title: "Your own comparison",
      text: "`sortComparator` gets two values and returns a number. A number below 0 puts the first value first. Here, S comes before M, L and XL. For the other direction, the table reverses the result.",
    },
    {
      file: "EmptyLast",
      title: "Empty cells at the end",
      text: "`getSortComparator` returns one comparison per direction, and the table uses its result without a change. Here, the runners without a time stay at the end in both directions.",
    },
    {
      file: "ServerSort",
      title: "Sort on a server",
      text: 'With `sortingMode="server"`, the table shows the rows in the order that you give. `onSortModelChange` tells you the choice of a person. If the server also filters and pages, use a data source.',
    },
  ],
} satisfies DataTableDoc;
