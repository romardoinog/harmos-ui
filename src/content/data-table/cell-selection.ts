import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "cell-selection",
  title: "Cell selection",
  group: "Selection",
  order: 2,
  summary:
    "A person selects a block of cells, as in a spreadsheet, to copy it, fill it or calculate its sum. A click selects the cell and not its row. If a person also selects rows, add `checkboxSelection`.",
  api: ["DataTable"],
  props: [
    "cellSelection",
    "cellSelectionModel",
    "onCellSelectionModelChange",
    "cellSelectionFillHandle",
    "checkboxSelection",
  ],
  methods: [
    "selectCellRange",
    "getCellSelectionModel",
    "setCellSelectionModel",
    "getSelectedCellsAsArray",
    "isCellSelected",
  ],
  types: ["CellSelectionModel", "CellCoordinates"],
  examples: [
    {
      file: "Basic",
      title: "Select a block",
      text: "Drag the mouse over the cells, or hold Shift and press an arrow key. To add one cell, hold Ctrl or Cmd and click it. On a phone, tap a cell to select it.",
    },
    {
      file: "Sum",
      title: "Use the selected cells",
      text: "`onCellSelectionModelChange` gets a map from the id of a row to its selected fields. Here, the app calculates the sum of the numbers in the selected cells.",
    },
    {
      file: "FillHandle",
      title: "Fill the next cells",
      text: "`cellSelectionFillHandle` shows a small square at the last selected cell. Drag it to copy the values into the next cells. Press Ctrl and D to fill down, or Ctrl and R to fill to the right. Press Ctrl and Z to undo the fill. The fill changes only cells of an `editable` column.",
    },
    {
      file: "FromCode",
      title: "Select from the app",
      text: "`selectCellRange` selects every cell between two corners. To clear the selection, pass an empty `Map` to `setCellSelectionModel`.",
    },
  ],
} satisfies DataTableDoc;
