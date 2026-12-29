import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "svg-icon",
  title: "SvgIcon",
  aliases: ["SVG icon"],
  group: "Data display",
  summary:
    "`SvgIcon` uses the path of your own icon to make a component with a size and a colour. Harmos UI has no icon set. For common icons, use a library, for example `lucide-react`.",
  api: ["SvgIcon"],
  examples: [
    {
      file: "OwnIcon",
      title: "Your own icon",
      text: "Draw the path in a box of 24 by 24. `titleAccess` names the icon for a screen reader. If a text next to the icon says the same, do not set `titleAccess`.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "`fontSize` sets the size. `inherit` uses the size of the text around the icon.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "Without `color`, the icon uses the colour of the text around it.",
    },
    {
      file: "InButton",
      title: "In a button",
      text: 'Inside another component, set `fontSize="inherit"`. The component then sets the size.',
    },
  ],
} satisfies ComponentDoc;
