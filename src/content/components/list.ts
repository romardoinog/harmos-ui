import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "list",
  title: "List",
  group: "Data display",
  summary:
    "A list shows items of the same kind below each other, for example messages, people or settings. For items with several columns, use `Table`.",
  api: [
    "List",
    "ListItem",
    "ListItemButton",
    "ListItemText",
    "ListItemIcon",
    "ListItemAvatar",
    "ListSubheader",
  ],
  examples: [
    {
      file: "Texts",
      title: "Text",
      text: "`ListItemText` has a first line and a quiet second line. `divider` adds a line below the item.",
    },
    {
      file: "Selected",
      title: "Buttons and selection",
      text: "`ListItemButton` makes the whole item a button. Set `disablePadding` on the item around it. Set `selected` on the button of the current item. A screen reader then also says that it is the current one.",
    },
    {
      file: "Links",
      title: "Links",
      text: "Pass the link to `render`. It can be an `a` element or the link of a router.",
    },
    {
      file: "People",
      title: "Avatars and an action",
      text: "`ListItemAvatar` holds the avatar. `secondaryAction` puts a button at the end of the item.",
    },
    {
      file: "Groups",
      title: "Groups",
      text: "`ListSubheader` is a title between the items. For a long list, `dense` decreases the height of the items.",
    },
    {
      file: "Settings",
      title: "Settings",
      text: "A `Switch` in `secondaryAction` enables or disables one setting. Give it an `aria-label`, because the text of the item is not its label.",
    },
  ],
} satisfies ComponentDoc;
