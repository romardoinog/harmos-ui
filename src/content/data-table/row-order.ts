import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "row-order",
  title: "Row order",
  group: "Rows",
  order: 4,
  summary:
    "A person can put the rows in their own order, for example the steps of a plan. A sort controls the order, so a person cannot drag a row while a column is sorted.",
  api: ["DataTable"],
  props: [
    "rowReordering",
    "onRowOrderChange",
    "isRowReorderable",
    "isValidRowReorder",
    "setTreeDataPath",
    "processRowUpdate",
  ],
  columnOptions: ["groupingValueSetter"],
  methods: ["setRowIndex", "setRowPosition", "getAllRowIds"],
  types: ["RowOrderChange", "RowReorderContext", "DropPosition"],
  examples: [
    {
      file: "Basic",
      title: "Drag a row",
      text: "`rowReordering` adds a handle to each row. Drag it with the mouse or a finger. On a keyboard, press Alt and an arrow key. Alt with Home or End moves the row to the start or the end of the page.",
    },
    {
      file: "SaveOrder",
      title: "Save the order",
      text: "`onRowOrderChange` runs after each move, with the row and its old and new index. Read the whole order with `getAllRowIds`. Then send it to your server.",
    },
    {
      file: "LockedRow",
      title: "Rows that stay",
      text: "`isRowReorderable` disables the handle of a row. `isValidRowReorder` checks each new position. Here, the first row stays first, because no other row can go above it.",
    },
    {
      file: "BetweenGroups",
      title: "Move a row to another group",
      text: "In a grouped table, a person can drag a row into another group. The table changes the grouped value and saves the row with `processRowUpdate`. Here, the keys do not move rows.",
    },
    {
      file: "MoveFromCode",
      title: "Move a row from the app",
      text: "`setRowIndex` moves a row to an index. The index starts at 0. The method also works without `rowReordering`. `setRowPosition` moves a row next to another row.",
    },
  ],
} satisfies DataTableDoc;
