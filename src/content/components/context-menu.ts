import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "context-menu",
  title: "ContextMenu",
  aliases: ["Context menu"],
  group: "Navigation",
  summary:
    "A context menu opens at the pointer after a right click, or after a long touch on a phone. Many people never find it, so also put each action in another place. For a menu at a button, use `Menu`.",
  api: ["ContextMenu"],
  examples: [
    {
      file: "Area",
      title: "Area",
      text: "`trigger` is the area that the menu belongs to. The children are the items of `Menu`. For keyboard use, the area must hold a link or a button that can receive the focus.",
    },
    {
      file: "IconsAndSubMenu",
      title: "Icons and a second menu",
      text: '`SubMenu` opens a second menu beside its item. A `Divider` and `color="error"` separate a dangerous action from the other actions.',
    },
    {
      file: "Checkboxes",
      title: "Items with a check mark",
      text: "`MenuCheckboxItem` enables or disables an option. The menu stays open after the click.",
    },
    {
      file: "ListOfFiles",
      title: "Rows of a list",
      text: "Each row has a context menu and a button with the same actions. Thus a person who does not know the right click also finds the actions.",
    },
    {
      file: "SwitchedOff",
      title: "Switched off",
      text: "If you set `disabled`, a right click opens the menu of the browser again.",
    },
  ],
} satisfies ComponentDoc;
