import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "table-pagination",
  title: "TablePagination",
  aliases: ["Table pagination"],
  group: "Data display",
  summary:
    "`TablePagination` is the footer of a `Table` with many rows. It shows the page size, the shown rows and the page buttons. For the pages of a search result or a blog, use `Pagination`. `DataTable` has its own footer.",
  api: ["TablePagination"],
  examples: [
    {
      file: "WithTable",
      title: "With a table",
      text: "The app keeps the page and shows the rows of that page. The first page is 0. When the page size changes, set the page to 0 again.",
    },
    {
      file: "OwnTexts",
      title: "Your own texts",
      text: "`labelRowsPerPage`, `labelDisplayedRows`, `previousLabel` and `nextLabel` change the texts, for example for another language.",
    },
  ],
} satisfies ComponentDoc;
