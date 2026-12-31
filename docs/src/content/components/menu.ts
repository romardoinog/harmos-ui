import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "menu",
  title: "Menu",
  group: "Navigation",
  summary:
    "A menu is a list of actions that opens at a button. To choose a value in a form, use `Select`. For free content at a button, use `Popover`.",
  api: ["Menu", "MenuItem", "MenuCheckboxItem", "SubMenu"],
  examples: [
    {
      file: "Actions",
      title: "Actions",
      text: "`trigger` is the button that opens the menu. A click on a `MenuItem` runs its `onClick` and closes the menu.",
    },
    {
      file: "Icons",
      title: "Icons and colour",
      text: '`icon` shows before the text. For an action that deletes something, use `color="error"`. Use a `Divider` to separate that action from the other actions.',
    },
    {
      file: "Checkboxes",
      title: "Items with a check mark",
      text: "`MenuCheckboxItem` enables or disables an option. The menu stays open, so a person can choose several items.",
    },
    {
      file: "Nested",
      title: "Menu in a menu",
      text: "`SubMenu` is an item that opens a second menu beside it.",
    },
    {
      file: "Placements",
      title: "Placement",
      text: "`placement` sets the side of the button and the end that the menu aligns with. If there is no space, the menu moves to the other side.",
    },
    {
      file: "OwnAnchor",
      title: "One menu for many rows",
      text: "Do not set `trigger`. Set `open` and `anchorEl` yourself. One menu then serves every row of a list.",
    },
  ],
} satisfies ComponentDoc;
