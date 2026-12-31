import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "column-size",
  title: "Column width",
  group: "Columns",
  order: 3,
  summary:
    'A column has a fixed width, or a share of the free space. A person can drag the edge of a column title to change the width. The cards on a narrow screen use no widths, so the examples set `layout="table"`.',
  api: ["DataTable"],
  props: [
    "autosizeOnMount",
    "autosizeOptions",
    "onColumnWidthChange",
    "onColumnResize",
    "disableColumnResize",
    "disableAutosize",
    "initialState",
  ],
  columnOptions: ["width", "flex", "minWidth", "maxWidth", "resizable"],
  methods: ["setColumnWidth", "autosizeColumns"],
  types: ["AutosizeOptions", "ColumnsInitialState"],
  examples: [
    {
      file: "Width",
      title: "Fixed width",
      text: "`width` is in pixels. The columns without a `width` share the remaining space. If there is too little space, the table scrolls to the side.",
    },
    {
      file: "Flex",
      title: "Shares of the free space",
      text: "`flex` sets the share of a column. Here, the subject gets twice as much space as the sender. `flex` has priority over `width`, and `minWidth` keeps the column readable.",
    },
    {
      file: "Resize",
      title: "Resize a column",
      text: "Drag the edge of a column title, or press Alt, Shift and an arrow key on it. `minWidth` and `maxWidth` are the limits. With `resizable: false`, a column keeps its width. `onColumnWidthChange` gives the app the new width.",
    },
    {
      file: "AutosizeOnMount",
      title: "Fit the content at the start",
      text: "`autosizeOnMount` makes each column as wide as its content. `includeOutliers` also counts a cell that is much longer than the others. `expand` then divides the remaining space between the columns. A double-click on the edge of a column title fits one column to its content.",
    },
    {
      file: "FitButton",
      title: "Fit the content with a button",
      text: "Call `autosizeColumns` through `apiRef`. The method measures only the rows on the screen. It takes the same options as `autosizeOptions`. `columns` limits it to some fields.",
    },
    {
      file: "StoredWidths",
      title: "Start with stored widths",
      text: "Set the stored widths in `initialState`. They have priority over the `width` and the `flex` of the column. `exportState` returns the widths that a person set.",
    },
  ],
} satisfies DataTableDoc;
