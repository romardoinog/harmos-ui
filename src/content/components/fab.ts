import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "fab",
  title: "Fab",
  aliases: ["Floating action button"],
  group: "Inputs",
  summary:
    "A floating action button is a round button above the page that starts the main action of a screen. Use one per screen. For several actions in one floating button, use `SpeedDial`.",
  api: ["Fab"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`circular` shows only an icon, so give it an `aria-label`. `extended` has space for a text beside the icon.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`primary` is the default. If another colour has no meaning in your app, do not use it.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "`large` is the default. The size of the icon changes with the size of the button.",
    },
    {
      file: "InCorner",
      title: "In a corner",
      text: "`Fab` does not set its own position. In a `relative` box, give it `absolute`, as in this example. For the corner of the screen, give it `fixed`.",
    },
  ],
} satisfies ComponentDoc;
