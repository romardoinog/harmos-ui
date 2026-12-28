import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "menubar",
  title: "Menubar",
  group: "Navigation",
  summary:
    "A menubar is a row of menus, as at the top of a desktop program. Use it for an editor with many commands. For one list of actions, use `Menu`.",
  api: ["Menubar", "MenubarMenu"],
  examples: [
    {
      file: "Editor",
      title: "Menus of an editor",
      text: "Each `MenubarMenu` has a `label` and holds `MenuItem`s. The arrow keys move from one menu to the next one. With `orientation` `vertical`, the menus are in a column, and each one opens at the side.",
    },
    {
      file: "ViewOptions",
      title: "Options and submenus",
      text: "A menu accepts every part of `Menu`, for example `MenuCheckboxItem` and `SubMenu`.",
    },
    {
      file: "Disabled",
      title: "Disabled",
      text: "`disabled` disables one menu, or the full bar.",
    },
  ],
} satisfies ComponentDoc;
