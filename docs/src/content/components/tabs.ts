import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "tabs",
  title: "Tabs",
  group: "Navigation",
  summary:
    "Tabs show one of several views in the same place. Use them for views that a person opens in any order. For the steps of a task, use `Stepper`.",
  api: ["Tabs", "Tab", "TabPanel"],
  examples: [
    {
      file: "Views",
      title: "Tabs and panels",
      text: "Put each `Tab` into `tabs`. Put each `TabPanel` into the children. A tab and its panel have the same `value`. `disabled` disables a tab.",
    },
    {
      file: "Controlled",
      title: "Controlled value",
      text: "If another part of the app also changes the tab, for example a button in a panel, use `value` and `onChange`.",
    },
    {
      file: "WithIcons",
      title: "Icons",
      text: "`icon` shows before the text. `label` accepts any content, for example a text with a `Chip`.",
    },
    {
      file: "FullWidth",
      title: "Full width and colour",
      text: 'With `variant="fullWidth"`, the tabs share the width of the block. Use it for two or three short labels. `color` sets the colour of the open tab.',
    },
    {
      file: "Vertical",
      title: "Vertical",
      text: 'With `orientation="vertical"`, the tabs are in one column beside the panel. Use it, for example, on a page with settings.',
    },
    {
      file: "ManyTabs",
      title: "Many tabs",
      text: "If the tabs are wider than the block, the row scrolls sideways.",
    },
  ],
} satisfies ComponentDoc;
