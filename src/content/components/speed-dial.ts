import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "speed-dial",
  title: "SpeedDial",
  aliases: ["Speed dial"],
  group: "Navigation",
  summary:
    "A speed dial is a floating button that opens a few actions above it. Use it for three to five actions that a person needs often. For one action, use `Fab`.",
  api: ["SpeedDial", "SpeedDialAction"],
  examples: [
    {
      file: "Create",
      title: "Actions",
      text: "The button needs an `aria-label`, and each `SpeedDialAction` needs an `icon` and a `label`. A click on an action runs its `onClick` and closes the dial.",
    },
    {
      file: "OwnIcon",
      title: "Icon and colour",
      text: "`icon` replaces the plus sign. When the dial opens, the icon rotates. The class in `classes.icon` stops the rotation.",
    },
  ],
} satisfies ComponentDoc;
