import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "column-pinning",
  title: "Pinned columns",
  group: "Columns",
  order: 6,
  summary:
    "A pinned column stays in view at one edge while the other columns scroll to the side. If a table is wider than the screen, pin the column that names the row. The cards on a narrow screen show every column, so they pin nothing.",
  api: ["DataTable"],
  props: [
    "pinnedColumns",
    "onPinnedColumnsChange",
    "disableColumnPinning",
    "initialState",
  ],
  columnOptions: ["pinnable"],
  methods: [
    "pinColumn",
    "unpinColumn",
    "isColumnPinned",
    "getPinnedColumns",
    "setPinnedColumns",
  ],
  types: ["PinnedColumnsModel", "PinnedSide", "ColumnsInitialState"],
  examples: [
    {
      file: "BothEdges",
      title: "Pinned at both edges",
      text: "List the fields under `start` and `end` in `initialState`. If you scroll to the side, the product and the total stay in view. A person can pin and unpin each column in its menu.",
    },
    {
      file: "Controlled",
      title: "Pins from the app",
      text: "To control the pins from the app, pass `pinnedColumns`. Store each new model of `onPinnedColumnsChange`. If you do not, the pin actions in the menu have no effect.",
    },
    {
      file: "FixedPin",
      title: "A pin that a person cannot change",
      text: "`pinnable: false` removes the pin actions from the menu of one column. The app can still pin it, as here. `disableColumnPinning` removes them from every menu.",
    },
    {
      file: "WithCheckboxes",
      title: "Together with checkboxes",
      text: "If a column is pinned at the start, the column with the checkboxes also stays in view. It needs no entry in `pinnedColumns`.",
    },
  ],
} satisfies DataTableDoc;
