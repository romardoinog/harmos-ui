import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "breadcrumbs",
  title: "Breadcrumbs",
  group: "Navigation",
  summary:
    "Breadcrumbs show the path from the first page to the current page. Use them in an app with pages inside pages. For the steps of a task, use `Stepper`.",
  api: ["Breadcrumbs"],
  examples: [
    {
      file: "Path",
      title: "Path to a page",
      text: "The children are `Link`s, and the last child is the text of the current page.",
    },
    {
      file: "Separators",
      title: "Separator",
      text: "`separator` accepts a text or an icon. A screen reader does not read it.",
    },
    {
      file: "WithIcons",
      title: "Icons",
      text: "To make the first page easy to find, put an icon in its link.",
    },
    {
      file: "Shortened",
      title: "Long path",
      text: "If the path is long, put the pages in the middle into a `Menu`.",
    },
  ],
} satisfies ComponentDoc;
