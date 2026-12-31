import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "icon-button",
  title: "IconButton",
  aliases: ["Icon button"],
  group: "Inputs",
  summary:
    "An icon button shows only an icon. If people know the icon well and the space is small, use this button, for example in a toolbar. If the action needs a text, use `Button`.",
  api: ["IconButton"],
  examples: [
    {
      file: "Colours",
      title: "Colours",
      text: "`secondary` is the default. It has the colour of the text. Give each button an `aria-label`, because an icon has no text.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are four sizes: `xs`, `sm`, `md` and `lg`. `md` is the default. The size of the icon changes with the size of the button. For another size, give the icon a class such as `size-5`.",
    },
    {
      file: "WithTooltip",
      title: "With a tooltip",
      text: "A `Tooltip` shows the name of the button on hover and on focus. Its `title` also names the button for a screen reader. Thus the button needs no `aria-label` in this example.",
    },
    {
      file: "Edge",
      title: "At an edge",
      text: "`edge` moves the button to the start or the end of its row. Then the icon aligns with the text of the block.",
    },
    {
      file: "Favourite",
      title: "On and off",
      text: "If you set `aria-pressed`, a screen reader tells the person if the button is on. Also change the icon or the colour, so that everyone sees the state.",
    },
  ],
} satisfies ComponentDoc;
