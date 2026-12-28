import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "cells",
  title: "Your own cells",
  group: "Columns",
  order: 9,
  summary:
    "Draw a cell with your own components, or change its look with classes. The sort, the filter and the export still use the value of the column.",
  api: ["DataTable", "ActionsCell", "ActionsCellItem"],
  props: ["getCellClassName"],
  columnOptions: ["renderCell", "display", "cellClassName"],
  methods: ["getCellParams", "getCellValue", "updateRows"],
  types: ["CellParams", "CellClassName"],
  examples: [
    {
      file: "RenderCell",
      title: "A component in a cell",
      text: "`renderCell` gets the `row`, the `value` and the `formattedValue`, and returns any component. The search finds the formatted text, not the text that you draw. In a row of a group or a total, `row` is empty, so check `rowNode.type` first.",
    },
    {
      file: "FlexCell",
      title: "Fill the whole cell",
      text: 'By default, long content ends with three dots. If the table draws the text, a tooltip shows all of it. If you use `renderCell`, put `data-cell-text` on the element that holds the text, and the table shows the same tooltip. That element must hold only text and must cut it itself with `min-w-0 truncate`. With `display: "flex"`, your component is directly in the cell. To use the whole width, give it the class `flex-auto`.',
    },
    {
      file: "ClassNames",
      title: "Classes for a cell",
      text: "`cellClassName` adds classes to the cells of one column. It is a text or a function. `getCellClassName` on the table does the same for every column, here for the empty cells.",
    },
    {
      file: "Control",
      title: "A button in a cell",
      text: "Pass `tabIndex` of the params to the button. Then the Tab key stops only once in the table, and the arrow keys move between the cells. `updateRows` changes the row.",
    },
    {
      file: "Actions",
      title: "Several actions",
      text: "Put one `ActionsCellItem` per action into an `ActionsCell`, in a column with `type` `actions`. An item with `showInMenu` goes into a menu at the end of the cell. `href` makes an action a link.",
    },
  ],
} satisfies DataTableDoc;
