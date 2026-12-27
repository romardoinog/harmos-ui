import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "typography",
  title: "Typography",
  group: "Data display",
  summary:
    "`Typography` shows a text in one of the sizes of the theme. Use it for headings, paragraphs and small notes. Then the same kind of text looks the same on every page.",
  api: ["Typography"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`variant` sets the size and the weight. The headings are smaller on a phone. `body1` is the default.",
    },
    {
      file: "Elements",
      title: "Look and element",
      text: "A heading renders the element of its variant, for example `h4`. With `render`, the text keeps its look and uses the element that fits the page.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`muted` is the soft text colour. Without `color`, the text uses the colour around it.",
    },
    {
      file: "LongText",
      title: "Cut and align",
      text: "`noWrap` cuts the text at the end of the line. `align` sets the side that the text aligns with.",
    },
    {
      file: "Article",
      title: "Article",
      text: "`gutterBottom` adds space below a text. For the start of an article, put `overline`, a heading and `body2` together.",
    },
  ],
} satisfies ComponentDoc;
