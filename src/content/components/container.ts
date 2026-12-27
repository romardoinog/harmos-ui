import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "container",
  title: "Container",
  group: "Layout",
  summary:
    "A container centres the content of a page and limits its width. Use one around each page. To put blocks side by side in it, use `Grid` or `Stack`.",
  api: ["Container"],
  examples: [
    {
      file: "Widths",
      title: "Widths",
      text: "`maxWidth` sets the largest width. The default is `lg`, and `none` sets no limit. The area of this example is narrower than `md`. Thus `md` fills it.",
    },
    {
      file: "Gutters",
      title: "Room at the sides",
      text: "A container keeps space at both sides. Thus text does not touch the edge of a phone screen. `disableGutters` removes this space.",
    },
    {
      file: "ArticlePage",
      title: "A page",
      text: "Pass the element of the page to `render`, for example `<main />` or `<article />`. A narrow container keeps the lines of a long text short.",
    },
  ],
} satisfies ComponentDoc;
