import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "list-view",
  title: "List view and cards",
  group: "Rows",
  order: 6,
  summary:
    "The list view shows each row in one wide cell that you draw, without column titles. Cards show every column under each other. A table that is narrower than 672 pixels automatically shows cards.",
  api: ["DataTable"],
  props: ["listView", "listViewColumn", "layout", "rowHeight"],
  types: ["ListViewColumn"],
  examples: [
    {
      file: "Basic",
      title: "A list",
      text: "Set `listView`. Draw the row in the `renderCell` of `listViewColumn`. The cell is as high as a row, so set `rowHeight` too. The search and the checkboxes still work, and the search reads the `columns`.",
    },
    {
      file: "ViewSwitch",
      title: "Table or list",
      text: 'Change `listView` with a button. The table keeps its search, its sort and its selection. `layout="table"` keeps the columns on a narrow screen, where the table view would otherwise show cards.',
    },
    {
      file: "NarrowScreen",
      title: "A list on a phone",
      text: 'The box of this example is 390 pixels wide, as a phone is. In an app, pass `useMediaQuery("(max-width: 48rem)")` to `listView`. Set `rowHeight` from the same answer, because a row of the list is higher than a row of the table. A phone then shows your list instead of the cards, and a wide screen shows the columns.',
    },
    {
      file: "Cards",
      title: "Cards on every screen",
      text: '`layout="cards"` shows cards at every width. Each value has its column title beside it. Cards draw no row of column titles, so the Sort button above them sorts the rows.',
    },
    {
      file: "AlwaysTable",
      title: "Columns on every screen",
      text: '`layout="table"` never shows cards. On a phone, a person scrolls to the side. If people compare the values of a column, use this layout.',
    },
  ],
} satisfies DataTableDoc;
