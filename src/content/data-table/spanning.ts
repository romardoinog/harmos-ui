import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "spanning",
  title: "Spanning cells",
  group: "Rows",
  order: 7,
  summary:
    "One cell can cover several columns or several rows. Use it for a total, or to show a repeated value once. The cards on a narrow screen show each value separately.",
  api: ["DataTable"],
  props: ["rowSpanning"],
  columnOptions: ["colSpan", "rowSpanValueGetter"],
  examples: [
    {
      file: "ColSpan",
      title: "A cell over several columns",
      text: "`colSpan` is a number, or a function that returns one number per row. Here, the word `Total` covers three columns in the last row. A cell never covers a pinned column next to it.",
    },
    {
      file: "RowSpanning",
      title: "A cell over several rows",
      text: "`rowSpanning` joins adjacent cells of a column that have the same value. After a different sort, different cells join. An empty cell never joins.",
    },
    {
      file: "RowSpanValue",
      title: "Decide what joins",
      text: "`rowSpanValueGetter` returns the value to compare. Here, a price joins only inside the same order. To exclude a column, return null, as for the quantity.",
    },
    {
      file: "Timetable",
      title: "Both together",
      text: "A cell can cover columns and rows at the same time. The cells of two rows join only if they cover the same number of columns.",
    },
  ],
} satisfies DataTableDoc;
