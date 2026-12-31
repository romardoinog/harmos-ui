import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "column-order",
  title: "Column order",
  group: "Columns",
  order: 5,
  summary:
    "A person can move a column to another position. The app can set the order at the start, change it later and store it.",
  api: ["DataTable"],
  props: [
    "onColumnOrderChange",
    "disableColumnReorder",
    "keepColumnPositionIfDraggedOutside",
    "initialState",
  ],
  columnOptions: ["disableReorder"],
  methods: ["setColumnIndex", "getColumnIndex", "getAllColumns"],
  types: ["ColumnOrderChange", "ColumnsInitialState"],
  examples: [
    {
      file: "Drag",
      title: "Move a column",
      text: "Drag a column title to another position. On a touch screen, first touch and hold it. With the keyboard, press Alt and an arrow key on a column title or a cell. To disable column moves, set `disableColumnReorder`.",
    },
    {
      file: "FixedColumn",
      title: "A column that does not move",
      text: "With `disableReorder`, a person cannot drag that column. The other columns can still move past it. To keep a column at the edge, pin it.",
    },
    {
      file: "StartOrder",
      title: "Order at the start",
      text: "List the fields in `orderedFields` of `initialState`. A column that is not in the list goes to the end, so an old stored list still works.",
    },
    {
      file: "StoreOrder",
      title: "Store the order",
      text: "`onColumnOrderChange` runs after each move. Read the whole order with `getAllColumns`. Then store the list. Move a column below to see the new list.",
    },
    {
      file: "MoveByApp",
      title: "Move a column from the app",
      text: "`setColumnIndex` puts a column at an index. The index starts at 0 and also counts the hidden columns. To count only the shown columns, pass `true` as the third value.",
    },
  ],
} satisfies DataTableDoc;
