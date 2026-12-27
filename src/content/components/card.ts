import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "card",
  title: "Card",
  group: "Surfaces",
  summary:
    "A card shows the content and the actions of one thing, for example an order or a book. For a plain block without parts, use `Paper`.",
  api: [
    "Card",
    "CardHeader",
    "CardContent",
    "CardActions",
    "CardMedia",
    "CardActionArea",
  ],
  examples: [
    {
      file: "Parts",
      title: "Header, content and actions",
      text: "Build a card from its parts. Omit each part that you do not need. The title is an `h2`. If the card is below another `h2`, pass `headingLevel={3}` to `CardHeader`.",
    },
    {
      file: "Picture",
      title: "Picture",
      text: "`CardMedia` fills the width of the card. Give it a height and an `alt` text.",
    },
    {
      file: "Clickable",
      title: "Whole card as a link",
      text: "`CardActionArea` makes a part of the card one button. If you pass a link to `render`, it is a link.",
    },
    {
      file: "HeaderMenu",
      title: "Avatar and menu",
      text: "`CardHeader` takes an `avatar` before the title and an `action` at the end. The action can be a `Menu`.",
    },
    {
      file: "Shadow",
      title: "Border or shadow",
      text: '`outlined` is the default. If you set `variant="elevation"`, the card has a shadow. `elevation` sets the strength of the shadow.',
    },
    {
      file: "SideBySide",
      title: "Picture beside the text",
      text: "A card is a column. The class `flex-row` puts the picture beside the content.",
    },
  ],
} satisfies ComponentDoc;
