import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "item",
  title: "Item",
  group: "Data display",
  summary:
    "An item is a row with a picture, a title, a text and actions, and it works alone or in an `ItemGroup`. For many short rows, for example a menu of settings, use `List`. For longer content with its own parts, use `Card`.",
  api: ["Item", "ItemGroup"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`text` has no frame and is the default. For a single item, use `outlined` or `filled`.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default. Use `small` in a narrow place.",
    },
    {
      file: "Pictures",
      title: "Icon, avatar and picture",
      text: "`icon` takes an icon. `image` takes an `Avatar` or an `img`, and it replaces the icon.",
    },
    {
      file: "Links",
      title: "Links",
      text: "If you pass a link to `render`, the whole item opens the link. If you set `actions`, the buttons in the item still work separately.",
    },
    {
      file: "HeaderAndFooter",
      title: "Header and footer",
      text: "`header` is above the row, and `footer` is below it. Use them for a date, a status or a progress bar.",
    },
    {
      file: "Members",
      title: "Group",
      text: "`ItemGroup` makes a list of its items. `divided` draws a line between them. If you do not set `divided`, there is a small gap.",
    },
  ],
} satisfies ComponentDoc;
