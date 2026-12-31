import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "chip",
  title: "Chip",
  group: "Data display",
  summary:
    "A chip is a short word for a state, a filter or a selected item. For an action, use `Button`. For a count on an icon, use `Badge`.",
  api: ["Chip"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`soft` is the default. For a prominent state, use `filled`. For a quiet state, use `outlined`.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`color` works with every variant. Keep one colour for one state in the whole app.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are four sizes: `xs`, `sm`, `md` and `lg`. `md` is the default. Use `sm` in a table or next to a title.",
    },
    {
      file: "Icons",
      title: "Icons and avatars",
      text: "`icon` takes an icon or a small `Avatar`. The chip sets the size of the icon.",
    },
    {
      file: "Filters",
      title: "Filters",
      text: "`onClick` makes the chip a button. In this example, the filled chip is the selected filter.",
    },
    {
      file: "Removable",
      title: "Remove an item",
      text: "`onDelete` adds a button that removes the chip. `deleteLabel` gives that button a name for a screen reader.",
    },
  ],
} satisfies ComponentDoc;
