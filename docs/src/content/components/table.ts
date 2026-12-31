import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "table",
  title: "Table",
  group: "Data display",
  summary:
    "A table shows rows and columns that a person compares. You write each row and cell yourself. For search, sorting and pages without your own code, use `DataTable`.",
  api: [
    "Table",
    "TableContainer",
    "TableHead",
    "TableBody",
    "TableFooter",
    "TableRow",
    "TableCell",
    "TableSortLabel",
  ],
  examples: [
    {
      file: "Basic",
      title: "Rows and columns",
      text: "Put the table in a `TableContainer`, so that a wide table scrolls inside its frame. Align numbers to the right.",
    },
    {
      file: "Totals",
      title: "Small, with a total",
      text: '`size="small"` makes the rows less high. `TableFooter` holds the last row, for example a total.',
    },
    {
      file: "Sorting",
      title: "Sorting",
      text: "`TableSortLabel` shows the arrow and calls `onClick`. The app sorts the rows. Set `aria-sort` on the cell, so a screen reader says the order.",
    },
    {
      file: "Selection",
      title: "Selection",
      text: "`selected` marks a row. A `Checkbox` in the first cell chooses the row, and the one in the header row chooses all rows.",
    },
    {
      file: "StickyHeader",
      title: "Sticky header",
      text: "With `stickyHeader`, the header row stays in view while the rows scroll. The `TableContainer` needs a height.",
    },
  ],
} satisfies ComponentDoc;
