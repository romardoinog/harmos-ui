import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "virtualization",
  title: "Large tables",
  group: "Rows",
  order: 8,
  summary:
    "The table puts only the rows and columns near the view into the page, so 100,000 rows stay fast. You do not have to enable this. Decide only what scrolls: the table itself, or the page around it.",
  api: ["DataTable"],
  props: [
    "height",
    "pagination",
    "onRowsScrollEnd",
    "scrollEndThreshold",
    "rowBufferPx",
    "columnBufferPx",
    "virtualizeColumnsWithAutoRowHeight",
    "disableVirtualization",
    "onResize",
  ],
  methods: ["scrollToIndexes", "scroll", "getScrollPosition", "getRenderRange"],
  types: ["RenderRange"],
  examples: [
    {
      file: "LongTable",
      title: "100,000 rows",
      text: "If you set a `height`, the rows scroll under the column titles. A table shows 25 rows per page. To show all rows in one list, set `pagination={false}`. Try the search and the sort.",
    },
    {
      file: "PageScroll",
      title: "Scroll with the page",
      text: "Without a `height`, the table is as high as its rows, and the page scrolls. The table still renders only the rows on the screen.",
    },
    {
      file: "LoadMore",
      title: "Load more at the end",
      text: "`onRowsScrollEnd` runs when a person comes near the last row. Load the next rows there. Then add them. `scrollEndThreshold` sets the distance to the end in pixels.",
    },
    {
      file: "GoToRow",
      title: "Go to a row",
      text: "`scrollToIndexes` scrolls until the row is in view. The index starts at 0 and counts the rows in their visible order, after the sort and the filter. If the table has no `height`, this method scrolls the page.",
    },
    {
      file: "Buffers",
      title: "Many columns and buffers",
      text: "`rowBufferPx` and `columnBufferPx` set how far outside the view the table renders, 150 pixels by default. A larger buffer shows less empty space during a fast scroll, but each scroll needs more work.",
    },
  ],
} satisfies DataTableDoc;
