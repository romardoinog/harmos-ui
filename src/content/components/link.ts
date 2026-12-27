import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "link",
  title: "Link",
  group: "Navigation",
  summary:
    "A link opens another page or another part of the page. Use it in a text. For a link that looks like a button, use `Button` with `href`.",
  api: ["Link"],
  examples: [
    {
      file: "InText",
      title: "In a text",
      text: 'A link takes the size of the text around it. In a long text, use `underline="always"`. Then a person can find the link without its colour.',
    },
    {
      file: "Underlines",
      title: "Underline",
      text: "`hover` is the default. Use `none` only in a place that already shows that the text is a link, for example a menu.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`color` takes every colour of the theme. `inherit` takes the colour of the text around the link.",
    },
    {
      file: "WithRouter",
      title: "Link of a router",
      text: "Pass the link of your router to `render`. Then the page changes without a reload.",
    },
    {
      file: "NewTab",
      title: "New tab",
      text: "`Link` takes every attribute of an `a` element. If a link opens a new tab, show this in its text or in its icon.",
    },
  ],
} satisfies ComponentDoc;
