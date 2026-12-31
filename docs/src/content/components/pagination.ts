import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "pagination",
  title: "Pagination",
  group: "Navigation",
  summary:
    "Pagination shows the numbers of the pages of a list. For the rows of a table, use `TablePagination`.",
  api: ["Pagination"],
  examples: [
    {
      file: "Pages",
      title: "Page and count",
      text: "`page` is the current page, and the first page is 1. `count` is the number of pages, and `onChange` receives the chosen page.",
    },
    {
      file: "BookList",
      title: "Pages of a list",
      text: "The app divides the list into pages. To get `count`, divide the number of items by the page size.",
    },
    {
      file: "Range",
      title: "Number of buttons",
      text: "`siblingCount` sets the pages beside the current one, and `boundaryCount` sets the pages at each end. Gaps replace the other pages.",
    },
    {
      file: "FirstAndLast",
      title: "First and last",
      text: "`showFirstButton` and `showLastButton` add buttons that go to the two ends of the list.",
    },
    {
      file: "Sizes",
      title: "Sizes and colours",
      text: "There are three sizes. `medium` is the default. `color` sets the colour of the current page.",
    },
    {
      file: "Disabled",
      title: "Disabled",
      text: "While the app loads a page, set `disabled`.",
    },
  ],
} satisfies ComponentDoc;
